"use strict";
const { AppError } = require("../domain/errors");
const U = require("../domain/user");
const { passwordProblem } = require("../domain/passwordPolicy");
const { authenticated } = require("./policies");

function createAuthService({ users, hasher, sessions, loginLimiter, registrationLimiter, ids, clock, config }) {
  return {
    /** Resuelve la sesión de un token. Devuelve el usuario activo o null. */
    authenticate(token) {
      const s = token && sessions.resolve(token);
      const u = s && users.findById(s.userId);
      return u && u.active ? u : null;
    },

    publicConfig: () => ({ registration: config.allowSelfRegister }),
    me: (actor) => (actor ? U.toPublic(actor) : null),

    login({ username, password, ip }) {
      const name = U.normalizeUsername(username);
      if (!name || typeof password !== "string" || !password || password.length > 128) throw new AppError("validation", "Escribe tu usuario y contraseña");
      if (loginLimiter.isLocked(ip, name)) throw new AppError("rate_limited", "Demasiados intentos. Espera 15 minutos e inténtalo de nuevo.");
      const u = users.findByUsername(name);
      const ok = hasher.verify(password, u);
      if (!ok || !u.active) {
        loginLimiter.recordFailure(ip, name);
        throw new AppError("invalid_credentials", u && !u.active && ok ? "Tu cuenta está desactivada. Contacta a administración." : "Usuario o contraseña incorrectos");
      }
      loginLimiter.clear(ip, name);
      return { token: sessions.create(u.id), user: U.toPublic(u) };
    },

    register({ name, username, password, ethics, ip }) {
      if (!config.allowSelfRegister) throw new AppError("forbidden", "El registro está cerrado. Pide a administración que cree tu cuenta.");
      if (!registrationLimiter.allowed(ip)) throw new AppError("rate_limited", "Demasiados registros desde esta red. Inténtalo más tarde.");
      const cleanName = U.normalizeName(name), uname = U.normalizeUsername(username);
      const problem = U.nameProblem(cleanName) || U.usernameProblem(uname) || passwordProblem(password) || (ethics !== true ? "Debes aceptar el compromiso de uso ético" : null);
      if (problem) throw new AppError("validation", problem);
      if (users.findByUsername(uname)) throw new AppError("conflict", "Ese usuario ya existe. Elige otro.");
      registrationLimiter.record(ip);
      const u = { id: ids.userId(), username: uname, name: cleanName, role: "estudiante", active: true, mustChange: false, createdAt: clock.nowIso(), ...hasher.hash(password) };
      users.add(u);
      return { token: sessions.create(u.id), user: U.toPublic(u) };
    },

    logout: (token) => sessions.destroy(token),

    changePassword(actor, { current, next }) {
      authenticated(actor, { allowMustChange: true });
      if (typeof current !== "string" || !hasher.verify(current, actor)) throw new AppError("validation", "La contraseña actual no es correcta");
      const problem = passwordProblem(next);
      if (problem) throw new AppError("validation", problem);
      if (next === current) throw new AppError("validation", "La nueva contraseña debe ser distinta de la actual");
      Object.assign(actor, hasher.hash(next), { mustChange: false });
      users.save(actor);
      sessions.destroyAllFor(actor.id); // invalida las demás sesiones
      return { token: sessions.create(actor.id), user: U.toPublic(actor) };
    },
  };
}
module.exports = { createAuthService };
