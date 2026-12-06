import "server-only";

export type ScannedTicket = {
  restaurant: string | null;
  items: { name: string; qty: number; priceCents: number }[];
  totalCents: number | null;
};

const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

const PROMPT = `Eres un lector de tickets de restaurante en México.
Extrae cada platillo o bebida consumida con su cantidad y el IMPORTE TOTAL de esa línea (cantidad × precio unitario), en pesos MXN.
Reglas:
- No incluyas subtotal, IVA, propina, total, descuentos ni formas de pago como platillos.
- Si una línea tiene cantidad mayor a 1, devuelve una sola línea con su cantidad y su importe total.
- Usa nombres cortos y claros en español, con mayúscula inicial (máximo 40 caracteres).
- "restaurant" es el nombre del negocio si aparece; si no, null.
- "total" es el total a pagar impreso en el ticket, sin propina; si no aparece, null.
- Si la imagen no es un ticket, devuelve items vacío.`;

const SCHEMA = {
  type: "OBJECT",
  properties: {
    restaurant: { type: "STRING", nullable: true },
    total: { type: "NUMBER", nullable: true },
    items: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          name: { type: "STRING" },
          qty: { type: "INTEGER" },
          lineTotal: { type: "NUMBER" },
        },
        required: ["name", "qty", "lineTotal"],
      },
    },
  },
  required: ["items"],
};

export async function scanTicket(image: Buffer, mimeType: string): Promise<ScannedTicket> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("Falta GEMINI_API_KEY");

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [{ text: PROMPT }, { inlineData: { mimeType, data: image.toString("base64") } }],
        },
      ],
      generationConfig: { temperature: 0, responseMimeType: "application/json", responseSchema: SCHEMA },
    }),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 300)}`);

  const data = await res.json();
  const text: string = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
  const parsed = JSON.parse(text || "{}") as {
    restaurant?: string | null;
    total?: number | null;
    items?: { name: string; qty: number; lineTotal: number }[];
  };

  const items = (parsed.items ?? [])
    .map((i) => ({
      name: String(i.name ?? "").trim().slice(0, 40),
      qty: Math.max(1, Math.min(99, Math.round(Number(i.qty) || 1))),
      priceCents: Math.round(Number(i.lineTotal) * 100),
    }))
    .filter((i) => i.name && Number.isFinite(i.priceCents) && i.priceCents > 0)
    .slice(0, 60);

  return {
    restaurant: parsed.restaurant ? String(parsed.restaurant).trim().slice(0, 40) : null,
    items,
    totalCents: parsed.total ? Math.round(Number(parsed.total) * 100) : null,
  };
}
