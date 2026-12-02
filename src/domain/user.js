"use strict";
// Reglas puras sobre usuarios. Sin dependencias de infraestructura.
const ROLES = ["estudiante", "docente", "administrativo"];
const USERNAME = /^[a-z0-9._-]{3,32}$/;

const isRole = (r) => ROLES.includes(r);
const normalizeUsername = (v) => (typeof v === "string" ? v.trim().toLowerCase() : "");
const normalizeName = (v) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "");

function usernameProblem(username) {
  return USERNAME.test(username) ? null : "El usuario debe tener 3 a 32 caracteres: minúsculas, números, punto, guion o guion bajo";
}
function nameProblem(name) {
  return name.length >= 2 && name.length <= 80 ? null : "Escribe el nombre completo (2 a 80 caracteres)";
}

// Vista pública: nunca incluye sal ni hash.
const toPublic = (u) => ({ id: u.id, username: u.username, name: u.name, role: u.role, active: u.active, mustChange: !!u.mustChange, createdAt: u.createdAt });

module.exports = { ROLES, isRole, normalizeUsername, normalizeName, usernameProblem, nameProblem, toPublic };
