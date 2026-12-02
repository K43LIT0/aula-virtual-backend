"use strict";
// Carga backend/.env en process.env sin dependencias. Las variables ya definidas en el entorno tienen prioridad.
const fs = require("fs");
const path = require("path");

function loadEnv(file = path.join(__dirname, "..", "..", ".env")) {
  try {
    for (const raw of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
      const line = raw.trim();
      if (!line || line.startsWith("#")) continue;
      const i = line.indexOf("=");
      if (i < 1) continue;
      const key = line.slice(0, i).trim();
      let val = line.slice(i + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) val = val.slice(1, -1);
      else val = val.replace(/\s+#.*$/, ""); // comentario al final de la línea
      if (val !== "" && (process.env[key] === undefined || process.env[key] === "")) process.env[key] = val;
    }
  } catch { /* sin .env: se usan los valores por defecto */ }
}
module.exports = { loadEnv };
