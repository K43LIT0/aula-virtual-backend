"use strict";
// Implementa ProgressRepository sobre progress.json (userId -> progreso).
function createJsonProgressRepository(store, file = "progress.json") {
  let all = store.read(file, {});
  if (all.c) all = {}; // formato antiguo (un solo alumno): se descarta
  const persist = () => store.write(file, all);
  return {
    get: (userId) => all[userId] || { c: {} },
    save(userId, progress) { all[userId] = progress; persist(); },
    remove(userId) { delete all[userId]; persist(); },
  };
}
module.exports = { createJsonProgressRepository };
