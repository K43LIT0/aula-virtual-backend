"use strict";
const { AppError } = require("../domain/errors");
const grading = require("../domain/grading");
const { isValidCode } = require("../domain/certificate");
const { requireRole } = require("./policies");

function createCertificateService({ certificates, progress, users, catalog, ids, clock, config, verifyLimiter }) {
  const finalOf = (userId) => grading.finalGrade(progress.get(userId), catalog.get(), config.passGrade);

  return {
    /** Estado de la certificación del estudiante. `record` solo se devuelve si sigue vigente respecto a su nota actual. */
    status(actor) {
      requireRole(actor, "estudiante");
      const final = finalOf(actor.id), rec = certificates.get(actor.id);
      return { final, record: rec && final.finished && rec.type === final.type && rec.nota === final.nota ? rec : null };
    },

    /** Emite (o actualiza) el documento. Conserva el código si la persona mejora su nota. */
    issue(actor) {
      requireRole(actor, "estudiante");
      const final = finalOf(actor.id);
      if (!final.finished) throw new AppError("conflict", `Aún faltan ${final.total - final.answered} clases por evaluar`);
      const cur = certificates.get(actor.id);
      if (cur && cur.type === final.type && cur.nota === final.nota) return { final, record: cur };
      const record = { code: cur ? cur.code : ids.certificateCode(), type: final.type, nota: final.nota, issuedAt: clock.nowIso() };
      certificates.save(actor.id, record);
      return { final, record };
    },

    /** Verificación pública por código. No exige sesión. Los códigos que no existen cuentan contra un límite por IP. */
    verify(rawCode, ip = "") {
      if (!verifyLimiter.allowed(ip)) throw new AppError("rate_limited", "Demasiadas consultas de códigos que no existen. Espera unos minutos e inténtalo de nuevo.");
      const code = String(rawCode).toUpperCase();
      const hit = isValidCode(code) ? certificates.findByCode(code) : null;
      const u = hit && users.findById(hit.userId);
      if (!u) { verifyLimiter.record(ip); throw new AppError("not_found", "Código no encontrado"); }
      return { valid: true, name: u.name, type: hit.record.type, nota: hit.record.nota, min: config.passGrade, issuedAt: hit.record.issuedAt, course: "Pentesting Ético" };
    },
  };
}
module.exports = { createCertificateService };
