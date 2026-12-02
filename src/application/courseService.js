"use strict";
const { authenticated } = require("./policies");
const { AppError } = require("../domain/errors");
const grading = require("../domain/grading");

function createCourseService({ catalog, videos, config, progress }) {
  return {
    /** Curso para estudiantes: sin las respuestas correctas (k) ni su explicación (e); con la ruta del video si existe. */
    get(actor) {
      authenticated(actor);
      const course = catalog.get();
      return {
        modules: course.modules,
        classes: course.classes.map((c) => ({ ...c, video: videos.has(c.n) ? `/media/${c.n}` : null, quiz: c.quiz.map(({ q, o }) => ({ q, o })) })),
      };
    },

    /** Programa público para el landing: solo títulos, sin guías ni quizzes. */
    syllabus() {
      const course = catalog.get();
      return {
        pass: config.passGrade,
        registration: config.allowSelfRegister,
        modules: course.modules,
        classes: course.classes.map(({ n, titulo, modulo }) => ({ n, titulo, modulo })),
      };
    },

    /** Ruta del archivo de video para un usuario con sesión, o null. */
    videoFor(actor, n) {
      authenticated(actor);
      if (!/^\d{1,2}$/.test(String(n))) return null;
      // Secuencia: el estudiante solo recibe el video de una clase ya abierta. Docentes y administración ven todo (vista previa).
      if (actor.role === "estudiante" && !grading.isUnlocked(progress.get(actor.id), catalog.get(), Number(n))) throw new AppError("forbidden", "Aprueba el desafío de la clase anterior para abrir esta clase");
      return videos.pathFor(Number(n));
    },
  };
}
module.exports = { createCourseService };
