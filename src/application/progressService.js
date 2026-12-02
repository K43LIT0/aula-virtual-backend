"use strict";
const { AppError } = require("../domain/errors");
const grading = require("../domain/grading");
const { authenticated, requireRole } = require("./policies");

function createProgressService({ progress, catalog }) {
  return {
    /** Estudiantes reciben su progreso; los demás roles no guardan, así que reciben uno vacío. */
    get(actor) {
      authenticated(actor);
      return actor.role === "estudiante" ? progress.get(actor.id) : { c: {} };
    },

    save(actor, body) {
      requireRole(actor, "estudiante");
      const clean = grading.sanitizeProgress(body, catalog.get(), progress.get(actor.id));
      if (!clean) throw new AppError("validation", "Progreso inválido");
      progress.save(actor.id, clean);
    },

    reset(actor) {
      requireRole(actor, "estudiante");
      progress.save(actor.id, grading.resetKeepingGrades(progress.get(actor.id)));
    },
  };
}
module.exports = { createProgressService };
