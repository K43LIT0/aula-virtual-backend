"use strict";
const { AppError } = require("./errors");

const TOTAL = 10, MAX_WRONG = 3;

/* Un intento de quiz. Solo cuenta la primera respuesta a cada pregunta; termina con 10 respuestas o 3 errores. */
class QuizAttempt {
  constructor({ id, userId, classNumber, createdAt }) {
    this.id = id; this.userId = userId; this.classNumber = classNumber; this.createdAt = createdAt;
    this.answers = new Map(); // índice de pregunta -> { choice, correct }
    this.done = false;
  }
  belongsTo(userId, classNumber) { return this.userId === userId && this.classNumber === classNumber; }
  wrongCount() { return [...this.answers.values()].filter((a) => !a.correct).length; }
  isOver() { return this.answers.size >= TOTAL || this.wrongCount() >= MAX_WRONG; }

  answer(question, index, choice) {
    if (this.done) throw new AppError("validation", "El intento ya terminó");
    if (!Number.isInteger(index) || !question) throw new AppError("validation", "Pregunta inválida");
    if (!Number.isInteger(choice) || choice < -1 || choice >= question.o.length) throw new AppError("validation", "Respuesta inválida");
    if (!this.answers.has(index) && this.isOver()) throw new AppError("validation", "El intento ya terminó");
    if (!this.answers.has(index)) this.answers.set(index, { choice, correct: choice === question.k });
    const r = this.answers.get(index);
    return { correct: r.correct, k: question.k, e: question.e || "" };
  }

  /* Devuelve el puntaje (0 a 100). */
  finish() {
    if (this.done) throw new AppError("validation", "El intento ya terminó");
    if (!this.isOver()) throw new AppError("validation", "Aún quedan preguntas por responder");
    this.done = true;
    return [...this.answers.values()].filter((a) => a.correct).length * 10;
  }
}
module.exports = { QuizAttempt, TOTAL, MAX_WRONG };
