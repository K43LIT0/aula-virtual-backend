"use strict";
// Piezas HTTP reutilizables: cookies de sesión, cabeceras de seguridad, verificación de Origin y traducción de errores.
const { AppError } = require("../../../domain/errors");

const STATUS = {
  validation: 400, invalid_credentials: 401, unauthenticated: 401,
  password_change_required: 403, forbidden: 403, not_found: 404, conflict: 409, rate_limited: 429,
};

function parseCookies(header) {
  const out = {};
  for (const part of (header || "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim()] = part.slice(i + 1).trim();
  }
  return out;
}
const tokenOf = (req) => parseCookies(req.headers.cookie).sid;
function setSessionCookie(res, token, { ttlMs, secure }) {
  res.append("Set-Cookie", `sid=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${Math.floor(ttlMs / 1000)}${secure ? "; Secure" : ""}`);
}
const clearSessionCookie = (res) => res.append("Set-Cookie", "sid=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0");

function securityHeaders(_req, res, next) {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "same-origin",
    "Content-Security-Policy": "default-src 'self'; img-src 'self' data:; media-src 'self'; script-src 'self'; style-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  });
  next();
}

// En peticiones que modifican datos, el Origin debe ser este mismo host (defensa extra contra CSRF).
function sameOriginOnly(req, res, next) {
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    const o = req.get("origin");
    if (o) {
      let ok = false;
      try { ok = new URL(o).host === req.get("host"); } catch { /* origen inválido */ }
      if (!ok) return res.status(403).json({ error: "Origen no permitido", code: "forbidden" });
    }
  }
  next();
}

function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) return res.status(STATUS[err.code] || 400).json({ error: err.message, code: err.code });
  const status = err.status && err.status < 500 ? err.status : 500; // JSON mal formado, cuerpo muy grande...
  res.status(status).json({ error: status === 500 ? "Error interno" : "Solicitud inválida" });
}

module.exports = { tokenOf, setSessionCookie, clearSessionCookie, securityHeaders, sameOriginOnly, errorHandler };
