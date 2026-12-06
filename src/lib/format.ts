const mxn = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });

export const money = (cents: number) => mxn.format(cents / 100);

/** Convierte "145.5", "$1,234.00" o "145" a centavos. Devuelve NaN si no es válido. */
export function parseMoney(input: string): number {
  const clean = input.replace(/[$,\s]/g, "");
  if (!/^\d+(\.\d{0,2})?$/.test(clean)) return NaN;
  return Math.round(Number(clean) * 100);
}

export const centsToInput = (cents: number) => (cents / 100).toFixed(2);

export const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
