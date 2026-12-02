"use strict";
// Implementa QuizAttemptStore en memoria. Los intentos caducan a las 2 horas.
function createInMemoryQuizAttemptStore() {
  const attempts = new Map();
  setInterval(() => { const lim = Date.now() - 2 * 60 * 60 * 1000; for (const [k, a] of attempts) if (new Date(a.createdAt).getTime() < lim) attempts.delete(k); }, 30 * 60 * 1000).unref();
  return {
    put: (a) => attempts.set(a.id, a),
    find: (id) => attempts.get(id) || null,
    dropActive(userId, classNumber) { for (const [k, a] of attempts) if (a.belongsTo(userId, classNumber)) attempts.delete(k); },
  };
}
module.exports = { createInMemoryQuizAttemptStore };
