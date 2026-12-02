"use strict";
// Error de aplicación: lleva un código estable. El adaptador HTTP decide qué estado le corresponde.
class AppError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "AppError";
    this.code = code;
  }
}
module.exports = { AppError };
