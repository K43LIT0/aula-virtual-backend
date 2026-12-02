"use strict";
// Devuelve el problema de la contraseña, o null si es válida.
function passwordProblem(pw) {
  if (typeof pw !== "string") return "Contraseña inválida";
  if (pw.length < 8) return "La contraseña debe tener al menos 8 caracteres";
  if (pw.length > 128) return "La contraseña es demasiado larga";
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return "Usa letras y números en la contraseña";
  return null;
}
module.exports = { passwordProblem };
