// Copia assets/logo-source.svg a public/logo.svg y src/app/icon.svg sin el fondo blanco.
// Uso: node scripts/build-logo.mjs
import { readFileSync, writeFileSync } from "node:fs";

const src = readFileSync(new URL("../assets/logo-source.svg", import.meta.url), "utf8");
const w = Number(src.match(/<svg[^>]*\swidth="([\d.]+)"/)[1]);
const h = Number(src.match(/<svg[^>]*\sheight="([\d.]+)"/)[1]);

// El trazado automático (VTracer) incluye un rectángulo de fondo que cubre todo el lienzo:
// es el primer path y empieza en M0,0. Se quita para que el logo sea transparente.
const paths = [...src.matchAll(/<path\b[^>]*\/>/g)].map((m) => m[0]).filter((p) => !/d="M0,0C/.test(p));

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Parte">
${paths.join("\n")}
</svg>
`;

writeFileSync(new URL("../public/logo.svg", import.meta.url), svg);
writeFileSync(new URL("../src/app/icon.svg", import.meta.url), svg);
console.log(`logo listo: ${paths.length} trazos, ${w}x${h}`);
