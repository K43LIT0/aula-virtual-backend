"use strict";
/* Puertos (interfaces) que la capa de aplicación necesita. Los adaptadores de salida los implementan.
   JavaScript no tiene interfaces: aquí se documentan y `assertPort` falla al arrancar si falta un método. */

/**
 * @typedef {Object} UserRepository
 * @property {() => object[]} all
 * @property {(id: string) => object|null} findById
 * @property {(username: string) => object|null} findByUsername
 * @property {(user: object) => void} add
 * @property {(user: object) => void} save          persiste los cambios de un usuario ya existente
 * @property {(id: string) => void} remove
 *
 * @typedef {Object} ProgressRepository
 * @property {(userId: string) => {c: object, last?: number}} get
 * @property {(userId: string, progress: object) => void} save
 * @property {(userId: string) => void} remove
 *
 * @typedef {Object} CertificateRepository
 * @property {(userId: string) => object|null} get
 * @property {(code: string) => {userId: string, record: object}|null} findByCode
 * @property {(userId: string, record: object) => void} save
 * @property {(userId: string) => void} remove
 *
 * @typedef {Object} PasswordHasher
 * @property {(password: string) => {salt: string, hash: string}} hash
 * @property {(password: string, credentials: object|null) => boolean} verify   mismo costo exista o no el usuario
 * @property {() => string} generateTemporary
 *
 * @typedef {Object} SessionStore
 * @property {(userId: string) => string} create        devuelve el token
 * @property {(token: string) => {userId: string}|null} resolve
 * @property {(token: string) => void} destroy
 * @property {(userId: string) => void} destroyAllFor
 *
 * @typedef {Object} LoginLimiter
 * @property {(ip: string, username: string) => boolean} isLocked
 * @property {(ip: string, username: string) => void} recordFailure
 * @property {(ip: string, username: string) => void} clear
 *
 * @typedef {Object} RegistrationLimiter
 * @property {(ip: string) => boolean} allowed
 * @property {(ip: string) => void} record
 *
 * @typedef {Object} CourseCatalog
 * @property {() => object} get                          curso completo (con respuestas del quiz)
 * @property {(n: number|string) => object|null} findClass
 *
 * @typedef {Object} VideoLocator
 * @property {(n: number) => boolean} has
 * @property {(n: number) => string|null} pathFor
 *
 * @typedef {Object} QuizAttemptStore
 * @property {(attempt: object) => void} put
 * @property {(id: string) => object|null} find
 * @property {(userId: string, classNumber: number) => void} dropActive
 *
 * @typedef {Object} IdGenerator
 * @property {() => string} userId
 * @property {() => string} attemptId
 * @property {() => string} certificateCode
 *
 * @typedef {Object} Clock
 * @property {() => string} nowIso
 */

const REQUIRED = {
  users: ["all", "findById", "findByUsername", "add", "save", "remove"],
  progress: ["get", "save", "remove"],
  certificates: ["get", "findByCode", "save", "remove"],
  hasher: ["hash", "verify", "generateTemporary"],
  sessions: ["create", "resolve", "destroy", "destroyAllFor"],
  loginLimiter: ["isLocked", "recordFailure", "clear"],
  registrationLimiter: ["allowed", "record"],
  verifyLimiter: ["allowed", "record"],
  catalog: ["get", "findClass"],
  videos: ["has", "pathFor"],
  attempts: ["put", "find", "dropActive"],
  ids: ["userId", "attemptId", "certificateCode"],
  clock: ["nowIso"],
};

function assertPorts(deps) {
  for (const [name, methods] of Object.entries(REQUIRED)) {
    const impl = deps[name];
    if (!impl) throw new Error(`Falta el adaptador para el puerto "${name}"`);
    for (const m of methods) if (typeof impl[m] !== "function") throw new Error(`El adaptador "${name}" no implementa ${m}()`);
  }
}

module.exports = { assertPorts, REQUIRED };
