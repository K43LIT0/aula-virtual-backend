"use strict";
const { AppError } = require("../domain/errors");
const grading = require("../domain/grading");
const U = require("../domain/user");
const { requireRole } = require("./policies");

function createStudentService({ users, progress, catalog, config }) {
  const staff = (actor) => requireRole(actor, "docente", "administrativo");

  return {
    list(actor) {
      staff(actor);
      const course = catalog.get();
      return users.all().filter((u) => u.role === "estudiante").map((u) => {
        const p = progress.get(u.id);
        return { ...U.toPublic(u), summary: grading.summarize(p, course), final: grading.finalGrade(p, course, config.passGrade) };
      });
    },

    detail(actor, id) {
      staff(actor);
      const u = typeof id === "string" ? users.findById(id) : null;
      if (!u || u.role !== "estudiante") throw new AppError("not_found", "Estudiante no encontrado");
      const course = catalog.get(), p = progress.get(u.id);
      return {
        user: U.toPublic(u),
        summary: grading.summarize(p, course),
        final: grading.finalGrade(p, course, config.passGrade),
        classes: course.classes.map((c) => {
          const s = p.c[c.n] || {};
          return { n: c.n, titulo: c.titulo, modulo: c.modulo, video: !!s.video, pasos: (s.pasos || []).length, totalPasos: c.pasos.length, quiz: s.quiz ?? null, pct: grading.classPct(s, c) };
        }),
      };
    },
  };
}
module.exports = { createStudentService };
