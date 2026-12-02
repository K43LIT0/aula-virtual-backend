"use strict";
// Reloj y generador de identificadores del sistema (puertos Clock e IdGenerator).
const crypto = require("crypto");

const createSystemClock = () => ({ nowIso: () => new Date().toISOString() });

const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sin O/0/I/1 para evitar confusiones
function createRandomIdGenerator() {
  return {
    userId: () => crypto.randomUUID(),
    attemptId: () => crypto.randomBytes(12).toString("hex"),
    certificateCode() {
      let c = "";
      for (let i = 0; i < 10; i++) c += ALPHA[crypto.randomInt(ALPHA.length)];
      return `AV-${c.slice(0, 5)}-${c.slice(5)}`;
    },
  };
}
module.exports = { createSystemClock, createRandomIdGenerator };
