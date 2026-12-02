"use strict";
const { AppError } = require("../domain/errors");
const U = require("../domain/user");
const { requireRole } = require("./policies");

function createUserService({ users, progress, certificates, hasher, sessions, ids, clock, config }) {
  const admin = (actor) => requireRole(actor, "administrativo");
  const activeAdmins = () => users.all().filter((u) => u.role === "administrativo" && u.active);
  const mustFind = (id) => {
    const u = typeof id === "string" ? users.findById(id) : null;
    if (!u) throw new AppError("not_found", "Usuario no encontrado");
    return u;
  };
  const make = ({ username, name, role, password, mustChange }) => ({
    id: ids.userId(), username, name, role, active: true, mustChange, createdAt: clock.nowIso(), ...hasher.hash(password),
  });

  return {
    list(actor) { admin(actor); return users.all().map(U.toPublic); },

    create(actor, input) {
      admin(actor);
      const username = U.normalizeUsername(input && input.username), name = U.normalizeName(input && input.name), role = input && input.role;
      const problem = U.usernameProblem(username) || U.nameProblem(name) || (U.isRole(role) ? null : "Rol inválido");
      if (problem) throw new AppError("validation", problem);
      if (users.findByUsername(username)) throw new AppError("conflict", "Ese usuario ya existe");
      const tempPassword = hasher.generateTemporary();
      const u = make({ username, name, role, password: tempPassword, mustChange: true });
      users.add(u);
      return { user: U.toPublic(u), tempPassword };
    },

    update(actor, id, patch) {
      admin(actor);
      const u = mustFind(id);
      const { name, role, active } = patch || {};
      const next = { name: u.name, role: u.role, active: u.active };
      if (name !== undefined) { next.name = U.normalizeName(name); if (next.name.length < 2 || next.name.length > 80) throw new AppError("validation", "Nombre inválido"); }
      if (role !== undefined) { if (!U.isRole(role)) throw new AppError("validation", "Rol inválido"); next.role = role; }
      if (active !== undefined) { if (typeof active !== "boolean") throw new AppError("validation", "Estado inválido"); next.active = active; }
      const losesAdmin = u.role === "administrativo" && u.active && (next.role !== "administrativo" || !next.active);
      if (losesAdmin && u.id === actor.id) throw new AppError("validation", "No puedes quitarte tu propio acceso de administración");
      if (losesAdmin && activeAdmins().length <= 1) throw new AppError("validation", "Debe quedar al menos un administrativo activo");
      const accessChanged = next.role !== u.role || next.active !== u.active;
      Object.assign(u, next);
      users.save(u);
      if (accessChanged) sessions.destroyAllFor(u.id); // cambiar el rol o desactivar cierra su sesión
      return U.toPublic(u);
    },

    resetPassword(actor, id) {
      admin(actor);
      const u = mustFind(id);
      const tempPassword = hasher.generateTemporary();
      Object.assign(u, hasher.hash(tempPassword), { mustChange: true });
      users.save(u);
      sessions.destroyAllFor(u.id);
      return { tempPassword };
    },

    remove(actor, id) {
      admin(actor);
      const u = mustFind(id);
      if (u.id === actor.id) throw new AppError("validation", "No puedes eliminar tu propia cuenta");
      if (u.role === "administrativo" && u.active && activeAdmins().length <= 1) throw new AppError("validation", "Debe quedar al menos un administrativo activo");
      sessions.destroyAllFor(u.id);
      progress.remove(u.id);
      certificates.remove(u.id);
      users.remove(u.id);
    },

    /** Primer arranque: crea el administrador. Devuelve su contraseña temporal, o null si ya había usuarios. */
    seedAdmin() {
      if (users.all().length) return null;
      const password = config.adminPassword || hasher.generateTemporary();
      users.add(make({ username: "admin", name: "Administrador", role: "administrativo", password, mustChange: true }));
      return password;
    },
  };
}
module.exports = { createUserService };
