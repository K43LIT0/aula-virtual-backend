"use strict";
// Controladores HTTP: traducen petición -> caso de uso -> respuesta. No contienen reglas de negocio.
const express = require("express");
const { AppError } = require("../../../domain/errors");
const { tokenOf, setSessionCookie, clearSessionCookie, sameOriginOnly } = require("./httpSupport");

function createApiRouter(app, { sessionTtlMs }) {
  const api = express.Router();
  const cookie = (req, res, token) => setSessionCookie(res, token, { ttlMs: sessionTtlMs, secure: req.secure });

  api.use((req, res, next) => { res.set("Cache-Control", "no-store"); next(); });
  api.use(sameOriginOnly);
  api.use((req, _res, next) => { req.token = tokenOf(req); req.actor = app.auth.authenticate(req.token); next(); });

  /* --- público --- */
  api.get("/syllabus", (_req, res) => res.json(app.course.syllabus()));
  api.get("/auth/config", (_req, res) => res.json(app.auth.publicConfig()));
  api.get("/auth/me", (req, res) => res.json(app.auth.me(req.actor))); // sin sesión responde 200 con null
  api.get("/verify/:code", (req, res) => {
    try { res.json(app.certificates.verify(req.params.code, req.ip)); }
    catch (e) { if (e instanceof AppError && e.code === "not_found") return res.status(404).json({ valid: false, error: e.message }); throw e; }
  });

  /* --- autenticación --- */
  api.post("/auth/login", (req, res) => {
    const { token, user } = app.auth.login({ ...req.body, ip: req.ip });
    cookie(req, res, token); res.json(user);
  });
  api.post("/auth/register", (req, res) => {
    const { token, user } = app.auth.register({ ...req.body, ip: req.ip });
    cookie(req, res, token); res.status(201).json(user);
  });
  api.post("/auth/logout", (req, res) => { app.auth.logout(req.token); clearSessionCookie(res); res.json({ ok: true }); });
  api.post("/auth/change-password", (req, res) => {
    const { token, user } = app.auth.changePassword(req.actor, req.body || {});
    cookie(req, res, token); res.json(user);
  });

  /* --- curso, progreso y quiz (estudiantes) --- */
  api.get("/course", (req, res) => res.json(app.course.get(req.actor)));
  api.get("/progress", (req, res) => res.json(app.progress.get(req.actor)));
  api.put("/progress", (req, res) => { app.progress.save(req.actor, req.body); res.json({ ok: true }); });
  api.delete("/progress", (req, res) => { app.progress.reset(req.actor); res.json({ ok: true }); });
  api.post("/quiz/:n/start", (req, res) => res.json(app.quiz.start(req.actor, req.params.n)));
  api.post("/quiz/:n/answer", (req, res) => res.json(app.quiz.answer(req.actor, req.params.n, req.body || {})));
  api.post("/quiz/:n/finish", (req, res) => res.json(app.quiz.finish(req.actor, req.params.n, req.body || {})));

  /* --- certificación --- */
  api.get("/certificate", (req, res) => res.json(app.certificates.status(req.actor)));
  api.post("/certificate", (req, res) => res.status(201).json(app.certificates.issue(req.actor)));

  /* --- seguimiento (docente y administrativo) --- */
  api.get("/students", (req, res) => res.json(app.students.list(req.actor)));
  api.get("/students/:id", (req, res) => res.json(app.students.detail(req.actor, req.params.id)));

  /* --- usuarios (administrativo) --- */
  api.get("/users", (req, res) => res.json(app.users.list(req.actor)));
  api.post("/users", (req, res) => res.status(201).json(app.users.create(req.actor, req.body)));
  api.patch("/users/:id", (req, res) => res.json(app.users.update(req.actor, req.params.id, req.body)));
  api.post("/users/:id/reset-password", (req, res) => res.json(app.users.resetPassword(req.actor, req.params.id)));
  api.delete("/users/:id", (req, res) => { app.users.remove(req.actor, req.params.id); res.json({ ok: true }); });

  api.use((_req, res) => res.status(404).json({ error: "No encontrado", code: "not_found" }));
  return api;
}
module.exports = { createApiRouter };
