"use strict";
// Punto de entrada: carga la configuración, compone la aplicación y abre el puerto.
const { loadConfig } = require("./src/config");
const { buildContainer } = require("./src/composition/container");

const config = loadConfig();
const { application, httpApp, videos } = buildContainer(config);
const firstPassword = application.users.seedAdmin(); // primer arranque: crea al administrador

httpApp.listen(config.port, config.host, () => {
  console.log(`Aula Virtual en http://${config.host === "127.0.0.1" ? "localhost" : config.host}:${config.port}`);
  console.log(`Videos encontrados: ${videos.count()}/20 (${videos.root})`);
  if (firstPassword) {
    console.log("\n=== PRIMER ARRANQUE ===");
    console.log("Administrador creado -> usuario: admin");
    console.log(`Contraseña temporal: ${firstPassword}`);
    console.log("Se pedirá cambiarla al primer ingreso. Solo se muestra esta vez.\n");
  }
});
