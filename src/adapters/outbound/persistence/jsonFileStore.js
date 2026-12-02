"use strict";
// Lectura y escritura atómica de archivos JSON en una carpeta. Es el detalle de infraestructura detrás de los repositorios.
const fs = require("fs");
const path = require("path");

function createJsonFileStore(dir) {
  fs.mkdirSync(dir, { recursive: true });
  return {
    read(name, fallback) {
      try { return JSON.parse(fs.readFileSync(path.join(dir, name), "utf8")); } catch { return fallback; }
    },
    write(name, data) {
      const file = path.join(dir, name), tmp = file + ".tmp";
      fs.writeFileSync(tmp, JSON.stringify(data, null, 1), { mode: 0o600 });
      fs.renameSync(tmp, file);
    },
  };
}
module.exports = { createJsonFileStore };
