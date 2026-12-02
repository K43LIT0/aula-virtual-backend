"use strict";
// Implementa VideoLocator: busca en el disco los videos "...Clase-NN.mp4" y los asocia al número de clase.
const fs = require("fs");
const path = require("path");

function scan(root, depth = 0, out = {}) {
  if (depth > 3) return out;
  let entries = [];
  try { entries = fs.readdirSync(root, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    if (e.name === "node_modules" || e.name === "aula-virtual" || e.name.startsWith(".")) continue;
    const full = path.join(root, e.name);
    if (e.isDirectory()) scan(full, depth + 1, out);
    else {
      const m = /clase[-_ ]?(\d{1,2})\.mp4$/i.exec(e.name);
      if (m && !out[+m[1]]) out[+m[1]] = full;
    }
  }
  return out;
}

function createFsVideoLocator(root) {
  const found = scan(root);
  return { has: (n) => !!found[n], pathFor: (n) => found[n] || null, count: () => Object.keys(found).length, root };
}
module.exports = { createFsVideoLocator };
