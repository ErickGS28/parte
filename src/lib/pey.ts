import "server-only";
import { randomBytes } from "node:crypto";

// Cliente del API de Pey. Solo servidor: la API key nunca llega al navegador.
const BASE = "https://api.pey.mx";

/** Modo simulado para desarrollar sin credenciales válidas. Nunca en producción. */
export const PEY_MOCK = process.env.PEY_MOCK === "1" && process.env.NODE_ENV !== "production";

function headers() {
  const key = process.env.PEY_API_KEY;
  if (!key) throw new Error("Falta PEY_API_KEY");
  return { Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { ...init, headers: headers(), cache: "no-store" });
  const text = await res.text();
  if (!res.ok) throw new PeyError(res.status, text);
  return JSON.parse(text) as T;
}

export class PeyError extends Error {
  constructor(
    public status: number,
    public body: string,
  ) {
    super(`Pey ${status}: ${body.slice(0, 200)}`);
  }
}

type Meta = Record<string, string | number | boolean | null>;

export async function createQr(input: {
  amount: number;
  concept: string;
  expiration: number;
  numRef: string;
  metadata?: Meta;
}): Promise<{ id: string; qrString: string }> {
  const body = { ...input, concept: input.concept.slice(0, 40) };
  if (PEY_MOCK) {
    const id = randomBytes(5).toString("hex").toUpperCase();
    return { id, qrString: JSON.stringify({ TYP: 1, v: "01", ic: 0, IDC: id, MOCK: true }) };
  }
  return call("/codi/qr", { method: "POST", body: JSON.stringify(body) });
}

export async function createPush(input: {
  amount: number;
  phoneNumber: string;
  concept: string;
  expiration: number;
  numRef: string;
  metadata?: Meta;
}): Promise<{ transactionId: string; codiId: string }> {
  const body = { ...input, concept: input.concept.slice(0, 40) };
  if (PEY_MOCK) {
    return { transactionId: `MOCK${randomBytes(8).toString("hex")}`, codiId: randomBytes(10).toString("hex") };
  }
  return call("/codi/pn", { method: "POST", body: JSON.stringify(body) });
}

export type PeyTx = { transactionId: string; amount: number };

/** Transacciones de un QR. El formato exacto de la respuesta se lee de forma tolerante. */
export async function listQrTransactions(codiQrId: string): Promise<PeyTx[]> {
  if (PEY_MOCK) return [];
  const data = await call<unknown>(`/transaction/codi/qr/${encodeURIComponent(codiQrId)}`);
  return normalizeTxs(data);
}

function normalizeTxs(data: unknown): PeyTx[] {
  const d = data as Record<string, unknown>;
  const list = Array.isArray(data)
    ? data
    : ((d?.transactions ?? d?.items ?? d?.data ?? (d?.transactionId || d?.id ? [d] : [])) as unknown[]);
  if (!Array.isArray(list)) return [];
  return list
    .map((t) => t as Record<string, unknown>)
    .map((t) => ({
      transactionId: String(t.transactionId ?? t.id ?? ""),
      amount: Number(t.amount ?? 0),
    }))
    .filter((t) => t.transactionId && t.amount > 0);
}
