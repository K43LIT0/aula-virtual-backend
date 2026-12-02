"use strict";
// Implementan LoginLimiter y RegistrationLimiter en memoria.

/* Bloqueo de 15 minutos tras 5 fallos por usuario+IP, o 30 fallos por IP. */
function createLoginLimiter({ windowMs = 15 * 60 * 1000, maxPerUser = 5, maxPerIp = 30 } = {}) {
  const fails = new Map(); // clave -> { n, first }
  const entry = (k) => { const f = fails.get(k); if (f && f.first + windowMs < Date.now()) { fails.delete(k); return null; } return f || null; };
  return {
    isLocked(ip, username) {
      const u = entry(`u|${ip}|${username}`), i = entry(`i|${ip}`);
      return !!((u && u.n >= maxPerUser) || (i && i.n >= maxPerIp));
    },
    recordFailure(ip, username) {
      for (const k of [`u|${ip}|${username}`, `i|${ip}`]) {
        const f = entry(k) || { n: 0, first: Date.now() };
        f.n++; fails.set(k, f);
      }
    },
    clear(ip, username) { fails.delete(`u|${ip}|${username}`); },
  };
}

/* Máximo de eventos por IP dentro de una ventana de tiempo (ventana deslizante). */
function createWindowLimiter({ windowMs, max }) {
  const hits = new Map(); // ip -> [timestamps]
  const recent = (ip) => { const l = (hits.get(ip) || []).filter((t) => t > Date.now() - windowMs); if (l.length) hits.set(ip, l); else hits.delete(ip); return l; };
  return {
    allowed: (ip) => recent(ip).length < max,
    record(ip) { const l = recent(ip); l.push(Date.now()); hits.set(ip, l); },
  };
}

/* Máximo de registros por IP en una hora. */
const createRegistrationLimiter = ({ windowMs = 60 * 60 * 1000, max = 5 } = {}) => createWindowLimiter({ windowMs, max });

/* Máximo de códigos de verificación que no existen, por IP, en 10 minutos. Consultar códigos válidos no cuenta. */
const createVerifyLimiter = ({ windowMs = 10 * 60 * 1000, max = 20 } = {}) => createWindowLimiter({ windowMs, max });

module.exports = { createLoginLimiter, createRegistrationLimiter, createVerifyLimiter };
