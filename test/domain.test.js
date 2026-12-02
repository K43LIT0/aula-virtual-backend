"use strict";
// Pruebas del dominio: reglas puras, sin servidor, archivos ni red.  Ejecutar: npm test
const test = require("node:test");
const assert = require("node:assert/strict");
const grading = require("../src/domain/grading");
const { QuizAttempt } = require("../src/domain/quizAttempt");
const { passwordProblem } = require("../src/domain/passwordPolicy");

const course = { classes: [1, 2].map((n) => ({ n, pasos: [{}, {}] })) };

test("la nota final solo existe con todos los quizzes rendidos", () => {
  const partial = grading.finalGrade({ c: { 1: { quiz: 100 } } }, course, 13);
  assert.equal(partial.finished, false);
  assert.equal(partial.nota, null);
  assert.equal(partial.type, null);
});

test("13 o más es certificado y menos es constancia", () => {
  const pass = grading.finalGrade({ c: { 1: { quiz: 65 }, 2: { quiz: 65 } } }, course, 13); // 65% = 13.0
  const fail = grading.finalGrade({ c: { 1: { quiz: 60 }, 2: { quiz: 60 } } }, course, 13); // 60% = 12.0
  assert.deepEqual([pass.nota, pass.type], [13, "certificado"]);
  assert.deepEqual([fail.nota, fail.type], [12, "constancia"]);
});

test("el cliente no puede fijar quiz ni xp al guardar progreso", () => {
  const stored = { c: { 1: { video: false, pasos: [], quiz: 40, xp: 100 } } };
  const out = grading.sanitizeProgress({ c: { 1: { video: true, pasos: [0, 9], quiz: 100, xp: 99999 } }, last: 1 }, course, stored);
  assert.equal(out.c[1].quiz, 40);
  assert.equal(out.c[1].xp, 100);
  assert.deepEqual(out.c[1].pasos, [0]); // el paso 9 no existe
});

test("reiniciar conserva las notas pero borra video y pasos", () => {
  const out = grading.resetKeepingGrades({ c: { 1: { video: true, pasos: [0], quiz: 80, xp: 5 }, 2: { video: true, pasos: [1], quiz: null } } });
  assert.deepEqual(Object.keys(out.c), ["1"]);
  assert.deepEqual(out.c[1], { video: false, pasos: [], quiz: 80, xp: 5 });
});

test("un intento de quiz cuenta solo la primera respuesta y termina con 3 errores", () => {
  const q = { o: ["a", "b", "c", "d"], k: 1 };
  const a = new QuizAttempt({ id: "x", userId: "u", classNumber: 1, createdAt: "" });
  assert.equal(a.answer(q, 0, 0).correct, false);
  assert.equal(a.answer(q, 0, 1).correct, false, "la segunda respuesta a la misma pregunta no cambia nada");
  a.answer(q, 1, 0); a.answer(q, 2, 0);
  assert.equal(a.isOver(), true);
  assert.equal(a.finish(), 0);
  assert.throws(() => a.finish(), /ya terminó/);
});

test("no se puede terminar un intento a medias", () => {
  const a = new QuizAttempt({ id: "x", userId: "u", classNumber: 1, createdAt: "" });
  assert.throws(() => a.finish(), /Aún quedan/);
});

test("política de contraseñas", () => {
  assert.ok(passwordProblem("corta1"));
  assert.ok(passwordProblem("sinnumeros"));
  assert.equal(passwordProblem("Clave12345"), null);
});

test("una clase solo se abre al aprobar la anterior (60 %)", () => {
  const c3 = { classes: [1, 2, 3].map((n) => ({ n, pasos: [{}] })) };
  assert.equal(grading.isUnlocked({ c: {} }, c3, 1), true);
  assert.equal(grading.isUnlocked({ c: {} }, c3, 2), false);
  assert.equal(grading.isUnlocked({ c: { 1: { quiz: 55 } } }, c3, 2), false, "55 % no aprueba");
  assert.equal(grading.isUnlocked({ c: { 1: { quiz: 60 } } }, c3, 2), true);
  assert.equal(grading.isUnlocked({ c: { 1: { quiz: 60 } } }, c3, 3), false, "no se salta la clase 2");
  assert.equal(grading.currentClass({ c: { 1: { quiz: 90 } } }, c3), 2);
});

test("guardar progreso ignora lo que el cliente mande de una clase cerrada", () => {
  const c3 = { classes: [1, 2, 3].map((n) => ({ n, pasos: [{}] })) };
  const stored = { c: { 1: { video: true, pasos: [0], quiz: 80, xp: 10 } } };
  const out = grading.sanitizeProgress({ c: { 2: { video: true, pasos: [0] }, 3: { video: true, pasos: [0] } }, last: 3 }, c3, stored);
  assert.equal(out.c[2].video, true, "la clase 2 está abierta");
  assert.equal(out.c[3], undefined, "la clase 3 sigue cerrada");
  assert.equal(out.last, 2, "la última clase no pasa de la actual");
});
