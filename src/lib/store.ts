import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { Pool } from "@neondatabase/serverless";
import type { Mesa } from "./types";

/**
 * Almacenamiento de mesas.
 * - Con DATABASE_URL: Postgres (Neon). Funciona en Vercel con varias instancias.
 * - Sin DATABASE_URL: memoria + archivo .data/mesas.json, solo para desarrollo local.
 */

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

type ChargeRef = { codiQrId?: string; transactionId?: string; codiId?: string };
type Found = { code: string; dinerId: string } | undefined;

interface Backend {
  get(code: string): Promise<Mesa | undefined>;
  create(mesa: Mesa): Promise<void>;
  update<T>(code: string, fn: (m: Mesa) => T | Promise<T>): Promise<T>;
  findByCharge(ref: ChargeRef): Promise<Found>;
  exists(code: string): Promise<boolean>;
}

const notFound = () => new HttpError(404, "Esta mesa no existe.");

/* ───── Postgres (Neon) ───── */

function postgres(url: string): Backend {
  const pool = new Pool({ connectionString: url });
  let ready: Promise<unknown> | undefined;
  const init = () =>
    (ready ??= pool
      .query(
        `CREATE TABLE IF NOT EXISTS mesas (
           code text PRIMARY KEY,
           data jsonb NOT NULL,
           updated_at timestamptz NOT NULL DEFAULT now()
         )`,
      )
      .catch((e) => {
        ready = undefined;
        throw e;
      }));

  return {
    async get(code) {
      await init();
      const r = await pool.query("SELECT data FROM mesas WHERE code = $1", [code.toUpperCase()]);
      return r.rows[0]?.data as Mesa | undefined;
    },
    async create(mesa) {
      await init();
      await pool.query("INSERT INTO mesas (code, data) VALUES ($1, $2)", [mesa.code, JSON.stringify(mesa)]);
    },
    async update(code, fn) {
      await init();
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        // El bloqueo de fila serializa webhook y acciones de usuarios sobre la misma mesa.
        const r = await client.query("SELECT data FROM mesas WHERE code = $1 FOR UPDATE", [code.toUpperCase()]);
        if (!r.rows[0]) throw notFound();
        const copy = r.rows[0].data as Mesa;
        const result = await fn(copy);
        await client.query("UPDATE mesas SET data = $2, updated_at = now() WHERE code = $1", [copy.code, JSON.stringify(copy)]);
        await client.query("COMMIT");
        return result;
      } catch (e) {
        await client.query("ROLLBACK").catch(() => undefined);
        throw e;
      } finally {
        client.release();
      }
    },
    async findByCharge(ref) {
      await init();
      const r = await pool.query(
        `SELECT m.code, d->>'id' AS diner_id
           FROM mesas m, jsonb_array_elements(m.data->'diners') d
          WHERE ($1::text IS NOT NULL AND d->'charge'->>'codiQrId' = $1)
             OR ($2::text IS NOT NULL AND d->'charge'->>'transactionId' = $2)
             OR ($3::text IS NOT NULL AND d->'charge'->>'codiId' = $3)
          LIMIT 1`,
        [ref.codiQrId ?? null, ref.transactionId ?? null, ref.codiId ?? null],
      );
      const row = r.rows[0];
      return row ? { code: row.code as string, dinerId: row.diner_id as string } : undefined;
    },
    async exists(code) {
      await init();
      const r = await pool.query("SELECT 1 FROM mesas WHERE code = $1", [code.toUpperCase()]);
      return r.rows.length > 0;
    },
  };
}

/* ───── Archivo local (desarrollo) ───── */

function local(): Backend {
  const FILE = path.join(process.cwd(), ".data", "mesas.json");
  type State = { mesas: Map<string, Mesa>; loaded: boolean; queue: Promise<unknown> };
  const g = globalThis as unknown as { __parteStore?: State };
  const state: State = (g.__parteStore ??= { mesas: new Map(), loaded: false, queue: Promise.resolve() });

  async function load() {
    if (state.loaded) return;
    try {
      for (const m of JSON.parse(await readFile(FILE, "utf8")) as Mesa[]) state.mesas.set(m.code, m);
    } catch {
      // Primer arranque: no hay archivo.
    }
    state.loaded = true;
  }
  async function persist() {
    await mkdir(path.dirname(FILE), { recursive: true });
    await writeFile(FILE, JSON.stringify([...state.mesas.values()]), "utf8");
  }
  /** Serializa las operaciones para evitar carreras entre webhook y usuarios. */
  function serial<T>(fn: () => Promise<T>): Promise<T> {
    const run = state.queue.then(fn, fn);
    state.queue = run.catch(() => undefined);
    return run;
  }

  return {
    async get(code) {
      await load();
      const m = state.mesas.get(code.toUpperCase());
      return m ? structuredClone(m) : undefined;
    },
    create: (mesa) =>
      serial(async () => {
        await load();
        state.mesas.set(mesa.code, mesa);
        await persist();
      }),
    update: (code, fn) =>
      serial(async () => {
        await load();
        const m = state.mesas.get(code.toUpperCase());
        if (!m) throw notFound();
        const copy = structuredClone(m);
        const result = await fn(copy);
        state.mesas.set(copy.code, copy);
        await persist();
        return result;
      }),
    async findByCharge(ref) {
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
    },
    async exists(code) {
      await load();
      return state.mesas.has(code.toUpperCase());
    },
  };
}

const g = globalThis as unknown as { __parteBackend?: Backend };
const backend = () => (g.__parteBackend ??= process.env.DATABASE_URL ? postgres(process.env.DATABASE_URL) : local());

export const getMesa = (code: string) => backend().get(code);
export const createMesa = (mesa: Mesa) => backend().create(mesa);
/** Lee, modifica y guarda una mesa de forma atómica. */
export const updateMesa = <T>(code: string, fn: (m: Mesa) => T | Promise<T>) => backend().update(code, fn);
export const findMesaByCharge = (ref: ChargeRef) => backend().findByCharge(ref);
export const codeExists = (code: string) => backend().exists(code);
