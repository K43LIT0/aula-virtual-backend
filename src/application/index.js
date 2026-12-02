"use strict";
// Ensambla los casos de uso a partir de los puertos. No conoce Express, archivos ni criptografía concreta.
const { assertPorts } = require("./ports");
const { createAuthService } = require("./authService");
const { createUserService } = require("./userService");
const { createCourseService } = require("./courseService");
const { createProgressService } = require("./progressService");
const { createQuizService } = require("./quizService");
const { createCertificateService } = require("./certificateService");
const { createStudentService } = require("./studentService");

function createApplication(deps) {
  assertPorts(deps);
  return {
    auth: createAuthService(deps),
    users: createUserService(deps),
    course: createCourseService(deps),
    progress: createProgressService(deps),
    quiz: createQuizService(deps),
    certificates: createCertificateService(deps),
    students: createStudentService(deps),
  };
}
module.exports = { createApplication };
