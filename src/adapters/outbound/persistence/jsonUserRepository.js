"use strict";
// Implementa el puerto UserRepository sobre users.json.
function createJsonUserRepository(store, file = "users.json") {
  let users = store.read(file, []);
  const persist = () => store.write(file, users);
  return {
    all: () => users,
    findById: (id) => users.find((u) => u.id === id) || null,
    findByUsername: (name) => users.find((u) => u.username === name) || null,
    add(user) { users.push(user); persist(); },
    save(_user) { persist(); }, // los usuarios viven en memoria por referencia; se persiste el conjunto
    remove(id) { users = users.filter((u) => u.id !== id); persist(); },
  };
}
module.exports = { createJsonUserRepository };
