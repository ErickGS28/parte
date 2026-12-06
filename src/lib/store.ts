import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Mesa } from "./types";

/**
 * Almacenamiento simple: memoria del proceso + archivo JSON en .data/.
 * Suficiente para desarrollo y para un servidor de un solo proceso.
 * Para Vercel (varias instancias) hay que cambiarlo por una base de datos.
 */
const FILE = path.join(process.cwd(), ".data", "mesas.json");

type State = { mesas: Map<string, Mesa>; loaded: boolean; queue: Promise<unknown> };
const g = globalThis as unknown as { __parteStore?: State };
const state: State = (g.__parteStore ??= { mesas: new Map(), loaded: false, queue: Promise.resolve() });

async function load() {
  if (state.loaded) return;
  try {
    const raw = await readFile(FILE, "utf8");
    for (const m of JSON.parse(raw) as Mesa[]) state.mesas.set(m.code, m);
  } catch {
    // Primer arranque: no hay archivo.
  }
  state.loaded = true;
}

async function persist() {
  await mkdir(path.dirname(FILE), { recursive: true });
  await writeFile(FILE, JSON.stringify([...state.mesas.values()]), "utf8");
}

/** Serializa todas las operaciones para evitar carreras entre webhook y usuarios. */
function serial<T>(fn: () => Promise<T>): Promise<T> {
  const run = state.queue.then(fn, fn);
  state.queue = run.catch(() => undefined);
  return run;
}

export async function getMesa(code: string): Promise<Mesa | undefined> {
  await load();
  const m = state.mesas.get(code.toUpperCase());
  return m ? structuredClone(m) : undefined;
}

export async function createMesa(mesa: Mesa): Promise<void> {
  return serial(async () => {
    await load();
    state.mesas.set(mesa.code, mesa);
    await persist();
  });
}

/** Lee, modifica y guarda una mesa de forma atómica. */
export async function updateMesa<T>(code: string, fn: (m: Mesa) => T | Promise<T>): Promise<T> {
  return serial(async () => {
    await load();
    const m = state.mesas.get(code.toUpperCase());
    if (!m) throw new HttpError(404, "Esta mesa no existe.");
    const copy = structuredClone(m);
    const result = await fn(copy);
    state.mesas.set(copy.code, copy);
    await persist();
    return result;
  });
}

export async function findMesaByCharge(ref: { codiQrId?: string; transactionId?: string; codiId?: string }) {
  await load();
  for (const m of state.mesas.values()) {
    for (const d of m.diners) {
      const c = d.charge;
      if (!c) continue;
      if (
        (ref.codiQrId && c.codiQrId === ref.codiQrId) ||
        (ref.transactionId && c.transactionId === ref.transactionId) ||
        (ref.codiId && c.codiId === ref.codiId)
      ) {
        return { code: m.code, dinerId: d.id };
      }
    }
  }
  return undefined;
}

export async function codeExists(code: string) {
  await load();
  return state.mesas.has(code);
}

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
