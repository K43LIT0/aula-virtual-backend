"use strict";
const path = require("path");
const { loadEnv } = require("./loadEnv");

const int = (name, def) => { const n = Number(process.env[name]); return Number.isFinite(n) && n > 0 ? n : def; };

function loadConfig() {
  loadEnv();
  const backendDir = path.resolve(__dirname, "..", "..");
  return {
    port: int("PORT", 3000),
    host: process.env.HOST || "127.0.0.1",
    frontendDir: path.resolve(process.env.FRONTEND_DIR || path.join(backendDir, "..", "frontend", "dist")),
    dataDir: path.resolve(process.env.DATA_DIR || path.join(backendDir, "data")),
    courseFile: path.join(backendDir, "data", "course.json"),
    videosDir: path.resolve(process.env.VIDEOS_DIR || path.join(backendDir, "..", "..")),
    passGrade: Math.min(int("PASS_GRADE", 13), 20),
    allowSelfRegister: process.env.ALLOW_SELF_REGISTER !== "0",
    sessionHours: int("SESSION_HOURS", 8),
    adminPassword: process.env.ADMIN_PASSWORD || "",
  };
}
module.exports = { loadConfig };
