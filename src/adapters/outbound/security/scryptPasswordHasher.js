"use strict";
// Implementa PasswordHasher con scrypt y una sal por usuario.
const crypto = require("crypto");

function createScryptPasswordHasher() {
  const hash = (pw) => {
    const salt = crypto.randomBytes(16);
    return { salt: salt.toString("hex"), hash: crypto.scryptSync(pw, salt, 64).toString("hex") };
  };
  const dummy = hash("dummy-password"); // para igualar el costo cuando el usuario no existe
  return {
    hash,
    verify(pw, credentials) {
      const r = credentials || dummy;
      const h = crypto.scryptSync(pw, Buffer.from(r.salt, "hex"), 64);
      const ok = crypto.timingSafeEqual(h, Buffer.from(r.hash, "hex"));
      return !!credentials && ok;
    },
    generateTemporary() {
      const a = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
      let p = "";
      for (let i = 0; i < 12; i++) p += a[crypto.randomInt(a.length)];
      return p + crypto.randomInt(10); // garantiza al menos un dígito
    },
  };
}
module.exports = { createScryptPasswordHasher };
