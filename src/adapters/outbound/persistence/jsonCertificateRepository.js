"use strict";
// Implementa CertificateRepository sobre certificates.json (userId -> { code, type, nota, issuedAt }).
function createJsonCertificateRepository(store, file = "certificates.json") {
  const recs = store.read(file, {});
  const persist = () => store.write(file, recs);
  return {
    get: (userId) => recs[userId] || null,
    findByCode(code) {
      const hit = Object.entries(recs).find(([, r]) => r.code === code);
      return hit ? { userId: hit[0], record: hit[1] } : null;
    },
    save(userId, record) { recs[userId] = record; persist(); },
    remove(userId) { if (recs[userId]) { delete recs[userId]; persist(); } },
  };
}
module.exports = { createJsonCertificateRepository };
