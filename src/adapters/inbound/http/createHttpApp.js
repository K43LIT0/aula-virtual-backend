"use strict";
// Adaptador de entrada HTTP: arma la app de Express con la API, los videos y el frontend compilado.
const express = require("express");
const fs = require("fs");
const path = require("path");
const { securityHeaders, errorHandler, tokenOf } = require("./httpSupport");
const { createApiRouter } = require("./routes");

function createHttpApp({ application, frontendDir, sessionTtlMs }) {
  const server = express();
  server.disable("x-powered-by");
  server.use(securityHeaders);
  server.use(express.json({ limit: "100kb" }));

  server.use("/api", createApiRouter(application, { sessionTtlMs }));

  // Videos: exigen sesión. sendFile soporta Range, necesario para adelantar.
  server.get("/media/:n", (req, res) => {
    let file;
    try { file = application.course.videoFor(application.auth.authenticate(tokenOf(req)), req.params.n); }
    catch (e) {
      if (e && e.code === "forbidden") return res.status(403).json({ error: e.message, code: "forbidden" });
      return res.status(401).json({ error: "Inicia sesión para continuar" });
    }
    if (!file) return res.status(404).json({ error: "Video no disponible" });
    res.set("Cache-Control", "private, max-age=3600");
    res.sendFile(file);
  });

  // Frontend (React compilado con Vite). Cualquier otra ruta devuelve index.html para que decida el router del cliente.
  const index = path.join(frontendDir, "index.html");
  if (fs.existsSync(index)) {
    server.use(express.static(frontendDir, { index: false }));
    // Un archivo que no existe (ruta con extensión, p. ej. un /assets/ viejo) responde 404 en vez de devolver la página.
    server.get(/^\/(?!api\/|media\/).*/, (req, res) => (path.extname(req.path) ? res.status(404).type("text/plain").send("No encontrado") : res.sendFile(index)));
  } else {
    server.get(/^\/(?!api\/|media\/).*/, (_req, res) =>
      res.status(503).type("text/plain").send("El frontend aún no está compilado.\nEjecuta:  cd frontend && npm install && npm run build"));
  }

  server.use(errorHandler);
  return server;
}
module.exports = { createHttpApp };
