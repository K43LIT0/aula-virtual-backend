"use strict";
// Implementa SessionStore en memoria. Reiniciar el servidor cierra todas las sesiones.
const crypto = require("crypto");

function createInMemorySessionStore({ ttlMs }) {
  const sessions = new Map(); // sha256(token) -> { userId, expires }
  const sha = (t) => crypto.createHash("sha256").update(t).digest("hex");
  setInterval(() => { const n = Date.now(); for (const [k, v] of sessions) if (v.expires < n) sessions.delete(k); }, 10 * 60 * 1000).unref();
  return {
    ttlMs,
    create(userId) {
      const token = crypto.randomBytes(32).toString("hex");
      sessions.set(sha(token), { userId, expires: Date.now() + ttlMs });
      return token;
    },
    resolve(token) {
      if (!token) return null;
      const s = sessions.get(sha(token));
      if (!s) return null;
      if (s.expires < Date.now()) { sessions.delete(sha(token)); return null; }
      return { userId: s.userId };
    },
    destroy(token) { if (token) sessions.delete(sha(token)); },
    destroyAllFor(userId) { for (const [k, v] of sessions) if (v.userId === userId) sessions.delete(k); },
  };
}
module.exports = { createInMemorySessionStore };
