"use strict";
// Reglas de avance y nota. Funciones puras: reciben el curso y el progreso, no leen nada.

/* Avance de una clase: video 20 + pasos 40 + quiz 40. */
function classPct(s, cls) {
  if (!s) return 0;
  let p = s.video ? 20 : 0;
  p += Math.round(40 * ((s.pasos || []).length / cls.pasos.length));
  if (s.quiz != null) p += Math.round(40 * Math.min(1, s.quiz / 100));
  return p;
}

function summarize(progress, course) {
  let tot = 0, xp = 0, completed = 0;
  for (const cls of course.classes) {
    const s = progress.c[cls.n];
    tot += classPct(s, cls);
    if (s) xp += (s.xp || 0) + (s.video ? 50 : 0) + (s.pasos || []).length * 20;
    if (s && s.quiz != null && s.quiz >= 60) completed++;
  }
  return { pct: Math.round(tot / course.classes.length), completed, total: course.classes.length, xp };
}

/* Nota final sobre 20: promedio de los quizzes de todas las clases (mejor resultado de cada una).
   Se evalúa solo cuando las clases tienen quiz rendido. */
function finalGrade(progress, course, passGrade) {
  const total = course.classes.length;
  const scores = course.classes.map((c) => progress.c[c.n] && progress.c[c.n].quiz).filter((x) => x != null);
  const finished = scores.length === total;
  const average = scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length / 5) * 10) / 10 : 0;
  const nota = finished ? average : null;
  return { answered: scores.length, total, finished, average, nota, min: passGrade, type: finished ? (nota >= passGrade ? "certificado" : "constancia") : null };
}

/* Secuencia del curso: una clase se abre cuando todas las anteriores tienen el quiz aprobado (60 %). */
const approved = (s) => !!s && s.quiz != null && s.quiz >= 60;

/** Número de la primera clase sin aprobar: la clase en la que va la persona (la última si ya aprobó todas). */
function currentClass(progress, course) {
  for (const cls of course.classes) if (!approved(progress.c[cls.n])) return cls.n;
  return course.classes[course.classes.length - 1].n;
}

/** ¿Puede esta persona trabajar la clase n? La clase actual siempre se abre: es la primera sin aprobar. */
function isUnlocked(progress, course, n) {
  const idx = course.classes.findIndex((c) => c.n === Number(n));
  if (idx < 0) return false;
  return course.classes.slice(0, idx).every((c) => approved(progress.c[c.n]));
}

/* El cliente solo puede guardar video, pasos y última clase. Quiz y XP salen de lo que el servidor calificó.
   En una clase todavía cerrada se conserva lo que ya había guardado y se ignora lo que mande el cliente. */
function sanitizeProgress(body, course, stored) {
  if (!body || typeof body !== "object" || typeof body.c !== "object" || body.c === null) return null;
  const base = stored || { c: {} };
  const out = { c: {}, last: Number.isInteger(body.last) ? Math.min(Math.max(body.last, 1), course.classes.length) : 1 };
  for (const cls of course.classes) {
    const prev = base.c[cls.n] || {};
    const open = isUnlocked(base, course, cls.n);
    const s = open ? body.c[cls.n] : base.c[cls.n];
    if ((!s || typeof s !== "object") && prev.quiz == null) continue;
    out.c[cls.n] = {
      video: !!s && s.video === true,
      pasos: s && Array.isArray(s.pasos) ? [...new Set(s.pasos.filter((i) => Number.isInteger(i) && i >= 0 && i < cls.pasos.length))] : [],
      quiz: prev.quiz ?? null,
      xp: prev.xp || 0,
    };
  }
  out.last = Math.min(out.last, currentClass(base, course));
  return out;
}

/* Reiniciar borra video y pasos, pero conserva las notas ya calificadas. */
function resetKeepingGrades(progress) {
  const keep = { c: {}, last: 1 };
  for (const [n, s] of Object.entries(progress.c)) if (s.quiz != null) keep.c[n] = { video: false, pasos: [], quiz: s.quiz, xp: s.xp || 0 };
  return keep;
}

module.exports = { classPct, summarize, finalGrade, sanitizeProgress, resetKeepingGrades, isUnlocked, currentClass };
