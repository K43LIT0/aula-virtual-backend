"use strict";
const { AppError } = require("../domain/errors");
const { QuizAttempt } = require("../domain/quizAttempt");
const grading = require("../domain/grading");
const { requireRole } = require("./policies");

function createQuizService({ attempts, progress, catalog, ids, clock }) {
  const classOf = (n) => {
    const cls = catalog.findClass(n);
    if (!cls) throw new AppError("not_found", "Clase no encontrada");
    return cls;
  };
  // Secuencia: no se rinde el desafío de una clase hasta aprobar la anterior.
  const mustBeOpen = (actor, cls) => {
    if (!grading.isUnlocked(progress.get(actor.id), catalog.get(), cls.n)) throw new AppError("forbidden", "Aprueba el desafío de la clase anterior para abrir esta clase");
  };
  const attemptOf = (actor, cls, id) => {
    const a = typeof id === "string" ? attempts.find(id) : null;
    if (!a || !a.belongsTo(actor.id, cls.n)) throw new AppError("not_found", "Intento no encontrado. Empieza el desafío de nuevo.");
    return a;
  };

  return {
    start(actor, n) {
      requireRole(actor, "estudiante");
      const cls = classOf(n);
      mustBeOpen(actor, cls);
      attempts.dropActive(actor.id, cls.n); // un intento activo por clase
      const a = new QuizAttempt({ id: ids.attemptId(), userId: actor.id, classNumber: cls.n, createdAt: clock.nowIso() });
      attempts.put(a);
      return { attempt: a.id };
    },

    answer(actor, n, { attempt, i, j }) {
      requireRole(actor, "estudiante");
      const cls = classOf(n);
      mustBeOpen(actor, cls);
      return attemptOf(actor, cls, attempt).answer(cls.quiz[i], i, j);
    },

    finish(actor, n, { attempt, xp }) {
      requireRole(actor, "estudiante");
      const cls = classOf(n);
      mustBeOpen(actor, cls);
      const score = attemptOf(actor, cls, attempt).finish();
      const p = progress.get(actor.id);
      const cur = p.c[cls.n] || { video: false, pasos: [], quiz: null, xp: 0 };
      cur.quiz = cur.quiz == null ? score : Math.max(cur.quiz, score);
      cur.xp = Math.max(cur.xp || 0, Math.min(Math.max(Math.round(Number(xp)) || 0, 0), 6000));
      p.c[cls.n] = cur;
      progress.save(actor.id, p);
      return { score, best: cur.quiz, xp: cur.xp };
    },
  };
}
module.exports = { createQuizService };
