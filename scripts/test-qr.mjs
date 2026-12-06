// Crea un QR de prueba de $0.01 MXN. Uso: node --env-file=.env.local scripts/test-qr.mjs
const res = await fetch("https://api.pey.mx/codi/qr", {
  method: "POST",
  headers: { Authorization: `Bearer ${process.env.PEY_API_KEY}`, "Content-Type": "application/json" },
  body: JSON.stringify({ amount: 0.01, concept: "Prueba Parte", expiration: 3600, numRef: "1" }),
});
console.log(res.status, await res.text());
