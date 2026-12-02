"use strict";
// Implementa CourseCatalog leyendo data/course.json una sola vez.
const fs = require("fs");

function createJsonCourseCatalog(file) {
  const course = JSON.parse(fs.readFileSync(file, "utf8"));
  return {
    get: () => course,
    findClass: (n) => course.classes.find((c) => String(c.n) === String(n)) || null,
  };
}
module.exports = { createJsonCourseCatalog };
