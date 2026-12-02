"use strict";
// Políticas de acceso. Los casos de uso las invocan: la autorización vive en la aplicación, no en la interfaz ni en HTTP.
const { AppError } = require("../domain/errors");

function authenticated(actor, { allowMustChange = false } = {}) {
  if (!actor) throw new AppError("unauthenticated", "Inicia sesión para continuar");
  if (actor.mustChange && !allowMustChange) throw new AppError("password_change_required", "Debes cambiar tu contraseña");
  return actor;
}

function requireRole(actor, ...roles) {
  authenticated(actor);
  if (!roles.includes(actor.role)) throw new AppError("forbidden", "No tienes permiso para esta acción");
  return actor;
}

module.exports = { authenticated, requireRole };
