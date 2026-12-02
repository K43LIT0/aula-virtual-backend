"use strict";
// Raíz de composición: único lugar que conoce adaptadores concretos y los conecta con los casos de uso.
const { createApplication } = require("../application");
const { createJsonFileStore } = require("../adapters/outbound/persistence/jsonFileStore");
const { createJsonUserRepository } = require("../adapters/outbound/persistence/jsonUserRepository");
const { createJsonProgressRepository } = require("../adapters/outbound/persistence/jsonProgressRepository");
const { createJsonCertificateRepository } = require("../adapters/outbound/persistence/jsonCertificateRepository");
const { createScryptPasswordHasher } = require("../adapters/outbound/security/scryptPasswordHasher");
const { createInMemorySessionStore } = require("../adapters/outbound/security/inMemorySessionStore");
const { createLoginLimiter, createRegistrationLimiter, createVerifyLimiter } = require("../adapters/outbound/security/attemptLimiters");
const { createJsonCourseCatalog } = require("../adapters/outbound/content/jsonCourseCatalog");
const { createFsVideoLocator } = require("../adapters/outbound/content/fsVideoLocator");
const { createInMemoryQuizAttemptStore } = require("../adapters/outbound/quiz/inMemoryQuizAttemptStore");
const { createSystemClock, createRandomIdGenerator } = require("../adapters/outbound/system/systemAdapters");
const { createHttpApp } = require("../adapters/inbound/http/createHttpApp");

function buildContainer(config) {
  const store = createJsonFileStore(config.dataDir);
  const sessionTtlMs = config.sessionHours * 60 * 60 * 1000;
  const videos = createFsVideoLocator(config.videosDir);

  const application = createApplication({
    config,
    users: createJsonUserRepository(store),
    progress: createJsonProgressRepository(store),
    certificates: createJsonCertificateRepository(store),
    hasher: createScryptPasswordHasher(),
    sessions: createInMemorySessionStore({ ttlMs: sessionTtlMs }),
    loginLimiter: createLoginLimiter(),
    registrationLimiter: createRegistrationLimiter(),
    verifyLimiter: createVerifyLimiter(),
    catalog: createJsonCourseCatalog(config.courseFile),
    videos,
    attempts: createInMemoryQuizAttemptStore(),
    ids: createRandomIdGenerator(),
    clock: createSystemClock(),
  });

  const httpApp = createHttpApp({ application, frontendDir: config.frontendDir, sessionTtlMs });
  return { application, httpApp, videos };
}
module.exports = { buildContainer };
