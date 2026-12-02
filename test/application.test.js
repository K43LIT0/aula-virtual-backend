"use strict";
// Pruebas de los casos de uso con adaptadores falsos en memoria: no tocan disco ni HTTP.
const test = require("node:test");
const assert = require("node:assert/strict");
const { createApplication } = require("../src/application");
const { createVerifyLimiter } = require("../src/adapters/outbound/security/attemptLimiters");

function fakes(overrides = {}) {
  const users = [];
  let n = 0;
  const course = { modules: { 1: "M1" }, classes: [{ n: 1, titulo: "C1", modulo: 1, pasos: [{}], quiz: [{ q: "?", o: ["a", "b"], k: 0, e: "porque" }] }] };
  return {
    config: { passGrade: 13, allowSelfRegister: true, adminPassword: "" },
    users: { all: () => users, findById: (id) => users.find((u) => u.id === id) || null, findByUsername: (x) => users.find((u) => u.username === x) || null, add: (u) => users.push(u), save() {}, remove(id) { users.splice(users.findIndex((u) => u.id === id), 1); } },
    progress: { get: () => ({ c: {} }), save() {}, remove() {} },
    certificates: { get: () => null, findByCode: () => null, save() {}, remove() {} },
    hasher: { hash: (p) => ({ salt: "s", hash: "h:" + p }), verify: (p, c) => !!c && c.hash === "h:" + p, generateTemporary: () => "Temporal123" },
    sessions: { create: (id) => "tok-" + id, resolve: (t) => (t ? { userId: t.slice(4) } : null), destroy() {}, destroyAllFor() {} },
    loginLimiter: { isLocked: () => false, recordFailure() {}, clear() {} },
    registrationLimiter: { allowed: () => true, record() {} },
    verifyLimiter: { allowed: () => true, record() {} },
    catalog: { get: () => course, findClass: (x) => course.classes.find((c) => String(c.n) === String(x)) || null },
    videos: { has: () => false, pathFor: () => null },
    attempts: { put() {}, find: () => null, dropActive() {} },
    ids: { userId: () => "u" + ++n, attemptId: () => "a" + n, certificateCode: () => "AV-AAAAA-BBBBB" },
    clock: { nowIso: () => "2026-01-01T00:00:00.000Z" },
    ...overrides,
  };
}

test("registrarse crea siempre un estudiante, aunque pidan otro rol", () => {
  const app = createApplication(fakes());
  const { user } = app.auth.register({ name: "Ana Pérez", username: "Ana", password: "Clave12345", ethics: true, role: "administrativo", ip: "1" });
  assert.equal(user.role, "estudiante");
  assert.equal(user.username, "ana");
  assert.equal(user.passwordHash, undefined, "la vista pública nunca expone credenciales");
});

test("sin aceptar el compromiso ético no hay registro", () => {
  const app = createApplication(fakes());
  assert.throws(() => app.auth.register({ name: "Ana Pérez", username: "ana", password: "Clave12345", ethics: false, ip: "1" }), { code: "validation" });
});

test("un docente no puede listar usuarios ni rendir quizzes", () => {
  const app = createApplication(fakes());
  const docente = { id: "d", role: "docente", active: true, mustChange: false };
  assert.throws(() => app.users.list(docente), { code: "forbidden" });
  assert.throws(() => app.quiz.start(docente, 1), { code: "forbidden" });
});

test("un estudiante no rinde el quiz ni recibe el video de una clase cerrada", () => {
  const course = { modules: { 1: "M" }, classes: [1, 2].map((n) => ({ n, titulo: "C" + n, modulo: 1, pasos: [{}], quiz: [{ q: "?", o: ["a", "b"], k: 0, e: "x" }] })) };
  const app = createApplication(fakes({ catalog: { get: () => course, findClass: (x) => course.classes.find((c) => String(c.n) === String(x)) || null }, videos: { has: () => true, pathFor: () => "v.mp4" } }));
  const est = { id: "e", role: "estudiante", active: true, mustChange: false };
  assert.doesNotThrow(() => app.quiz.start(est, 1));
  assert.throws(() => app.quiz.start(est, 2), { code: "forbidden" });
  assert.throws(() => app.course.videoFor(est, 2), { code: "forbidden" });
  assert.equal(app.course.videoFor(est, 1), "v.mp4");
  const docente = { id: "d", role: "docente", active: true, mustChange: false };
  assert.equal(app.course.videoFor(docente, 2), "v.mp4", "la vista previa del docente no se bloquea");
});

test("quien debe cambiar su contraseña no accede a nada más", () => {
  const app = createApplication(fakes());
  const pendiente = { id: "p", role: "estudiante", active: true, mustChange: true };
  assert.throws(() => app.course.get(pendiente), { code: "password_change_required" });
});

test("el curso para estudiantes no incluye las respuestas correctas", () => {
  const app = createApplication(fakes());
  const q = app.course.get({ id: "e", role: "estudiante", active: true, mustChange: false }).classes[0].quiz[0];
  assert.deepEqual(Object.keys(q).sort(), ["o", "q"]);
});

test("no se puede quitar al último administrativo activo", () => {
  const f = fakes();
  const app = createApplication(f);
  const password = app.users.seedAdmin();
  assert.equal(password, "Temporal123");
  const admin = f.users.all()[0];
  const otro = { id: "x", role: "administrativo", active: true, mustChange: false };
  assert.throws(() => app.users.update(otro, admin.id, { active: false }), { code: "validation" });
  assert.equal(app.users.seedAdmin(), null, "el segundo arranque no vuelve a sembrar");
});

test("faltar un adaptador falla al arrancar, no en la primera petición", () => {
  const f = fakes();
  delete f.hasher;
  assert.throws(() => createApplication(f), /hasher/);
});

test("verificar un código real no cuenta contra el límite, y los que no existen sí", () => {
  const rec = { code: "AV-ABCDE-FGHJK", type: "certificado", nota: 15, issuedAt: "2026-01-01T00:00:00.000Z" };
  const f = fakes({
    verifyLimiter: createVerifyLimiter({ max: 2 }),
    certificates: { get: () => null, findByCode: (c) => (c === rec.code ? { userId: "u1", record: rec } : null), save() {}, remove() {} },
  });
  f.users.add({ id: "u1", name: "Ana Pérez", username: "ana", role: "estudiante", active: true });
  const app = createApplication(f);
  for (let i = 0; i < 5; i++) assert.equal(app.certificates.verify("av-abcde-fghjk", "1.1.1.1").name, "Ana Pérez");
  assert.throws(() => app.certificates.verify("AV-AAAAA-AAAAA", "1.1.1.1"), { code: "not_found" });
  assert.throws(() => app.certificates.verify("nada", "1.1.1.1"), { code: "not_found" });
  assert.throws(() => app.certificates.verify("AV-AAAAA-AAAAA", "1.1.1.1"), { code: "rate_limited" }, "al tercer intento fallido se bloquea");
  assert.throws(() => app.certificates.verify(rec.code, "1.1.1.1"), { code: "rate_limited" }, "bloqueada la IP, tampoco consulta los reales");
  assert.equal(app.certificates.verify(rec.code, "2.2.2.2").valid, true, "otra IP no se ve afectada");
});
