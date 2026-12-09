import "server-only";
import { randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { createPush, createQr, listQrTransactions, PEY_MOCK } from "./pey";
import { isFullyPaid, shareFor, totals } from "./split";
import { codeExists, createMesa, findMesaByCharge, getMesa, HttpError, updateMesa } from "./store";
import type { Diner, Mesa, PublicMesa } from "./types";

const QR_TTL_S = 3600; // 1 hora: alcanza para una comida
const PUSH_TTL_S = 600;
const MAX_DINERS = 16;
const MAX_ITEMS = 60;
const MAX_UNITS = 120;
const POLL_EVERY_MS = 6000;

const id = () => randomBytes(9).toString("base64url");
const token = () => randomBytes(24).toString("base64url");

function safeEq(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function cleanText(v: unknown, max: number): string {
  return String(v ?? "")
    .replace(/[<>\u0000-\u001f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

async function newCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (;;) {
    const code = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join("");
    if (!(await codeExists(code))) return code;
  }
}

/* ───── Crear mesa ───── */

export async function openMesa(input: {
  restaurant: unknown;
  label: unknown;
  tipBps: unknown;
  items: unknown;
}): Promise<{ code: string; hostToken: string }> {
  const rawItems = Array.isArray(input.items) ? input.items : [];
  // Cada unidad se vuelve su propio platillo para poder cobrarla a una persona distinta.
  // El importe de la línea se reparte en centavos exactos entre sus unidades.
  const items = rawItems.slice(0, MAX_ITEMS).flatMap((i: Record<string, unknown>) => {
    const qty = Math.max(1, Math.min(99, Math.round(Number(i.qty) || 1)));
    const total = Math.round(Number(i.priceCents));
    const name = cleanText(i.name, 40);
    if (!name || !Number.isInteger(total) || total <= 0 || total > 10_000_000) {
      throw new HttpError(400, "Revisa los nombres y precios de los platillos.");
    }
    if (qty > total) throw new HttpError(400, `El importe de "${name}" es menor a un centavo por pieza.`);
    const base = Math.floor(total / qty);
    const extra = total - base * qty;
    return Array.from({ length: qty }, (_, k) => ({
      id: id(),
      name: qty > 1 ? `${name.slice(0, 32)} (${k + 1}/${qty})` : name,
      qty: 1,
      priceCents: base + (k < extra ? 1 : 0),
      claimedBy: [] as string[],
    }));
  });
  if (!items.length) throw new HttpError(400, "Agrega al menos un platillo.");
  if (items.length > MAX_UNITS) throw new HttpError(400, "La cuenta tiene demasiadas piezas (máximo 120).");  const tipBps = Number(input.tipBps);
  if (![0, 1000, 1500, 2000].includes(tipBps)) throw new HttpError(400, "Propina no válida.");

  const mesa: Mesa = {
    code: await newCode(),
    hostToken: token(),
    restaurant: cleanText(input.restaurant, 40) || "Restaurante",
    label: cleanText(input.label, 20) || "Mesa",
    tipBps,
    items,
    diners: [],
    status: "open",
    createdAt: Date.now(),
    webhookIds: [],
  };
  await createMesa(mesa);
  return { code: mesa.code, hostToken: mesa.hostToken };
}

/* ───── Vista pública ───── */

export function toPublic(m: Mesa): PublicMesa {
  return {
    code: m.code,
    restaurant: m.restaurant,
    label: m.label,
    tipBps: m.tipBps,
    items: m.items,
    status: m.status,
    createdAt: m.createdAt,
    paidAt: m.paidAt,
    diners: m.diners.map((d) => {
      const live = d.status === "choosing" ? shareFor(m, d.id) : null;
      return {
        id: d.id,
        name: d.name,
        status: d.status,
        lines: live ? live.lines : d.lines,
        subtotalCents: live ? live.subtotal : d.subtotalCents,
        tipCents: live ? live.tip : d.tipCents,
        amountCents: live ? live.total : d.amountCents,
        paidAt: d.paidAt,
        paidCents: d.paidCents,
        joinedAt: d.joinedAt,
        charge:
          d.status === "awaiting" && d.charge
            ? {
                kind: d.charge.kind,
                amountCents: d.charge.amountCents,
                qrString: d.charge.qrString,
                expiresAt: d.charge.expiresAt,
                createdAt: d.charge.createdAt,
              }
            : undefined,
      };
    }),
    totals: totals(m),
    mock: PEY_MOCK,
  };
}

export async function viewMesa(code: string): Promise<PublicMesa> {
  await reconcileFromPey(code).catch(() => undefined);
  const m = await getMesa(code);
  if (!m) throw new HttpError(404, "Esta mesa no existe.");
  return toPublic(m);
}

export async function checkHost(code: string, hostToken: unknown) {
  const m = await getMesa(code);
  if (!m) throw new HttpError(404, "Esta mesa no existe.");
  if (typeof hostToken !== "string" || !safeEq(hostToken, m.hostToken)) throw new HttpError(403, "No autorizado.");
}

/* ───── Comensales ───── */

function auth(m: Mesa, dinerId: unknown, dinerToken: unknown): Diner {
  const d = m.diners.find((x) => x.id === dinerId);
  if (!d || typeof dinerToken !== "string" || !safeEq(dinerToken, d.token)) {
    throw new HttpError(403, "Vuelve a entrar a la mesa.");
  }
  return d;
}

export async function joinMesa(code: string, rawName: unknown) {
  const name = cleanText(rawName, 20);
  if (!name) throw new HttpError(400, "Escribe tu nombre.");
  return updateMesa(code, (m) => {
    if (m.status === "paid") throw new HttpError(409, "Esta mesa ya está pagada.");
    if (m.diners.length >= MAX_DINERS) throw new HttpError(409, "La mesa está llena.");
    const d: Diner = {
      id: id(),
      name,
      token: token(),
      status: "choosing",
      lines: [],
      subtotalCents: 0,
      tipCents: 0,
      amountCents: 0,
      transactionIds: [],
      joinedAt: Date.now(),
    };
    m.diners.push(d);
    return { dinerId: d.id, dinerToken: d.token, mesa: toPublic(m) };
  });
}

export async function claimItem(code: string, body: Record<string, unknown>) {
  return updateMesa(code, (m) => {
    const d = auth(m, body.dinerId, body.dinerToken);
    if (d.status !== "choosing") throw new HttpError(409, "Tu parte ya está fijada.");
    const item = m.items.find((i) => i.id === body.itemId);
    if (!item) throw new HttpError(404, "Ese platillo no existe.");
    const has = item.claimedBy.includes(d.id);
    if (body.claimed && !has) item.claimedBy.push(d.id);
    if (!body.claimed && has) item.claimedBy = item.claimedBy.filter((x) => x !== d.id);
    return toPublic(m);
  });
}

/* ───── Cobro CoDi ───── */

let refCounter = randomInt(1000, 9000);
const nextRef = () => String((refCounter = (refCounter % 9_999_999) + 1));

export async function payShare(code: string, body: Record<string, unknown>) {
  const method = body.method === "push" ? "push" : "qr";
  const phone = String(body.phone ?? "").replace(/\D/g, "");
  if (method === "push" && phone.length !== 10) throw new HttpError(400, "Escribe tu celular a 10 dígitos.");

  // 1) Fija la parte del comensal.
  const locked = await updateMesa(code, (m) => {
    const d = auth(m, body.dinerId, body.dinerToken);
    if (d.status === "paid") throw new HttpError(409, "Ya pagaste tu parte.");
    if (d.status === "awaiting" && d.charge && d.charge.kind === method && d.charge.expiresAt > Date.now() + 60_000) {
      return { reuse: true as const, m, d };
    }
    const s = d.status === "awaiting" ? { lines: d.lines, subtotal: d.subtotalCents, tip: d.tipCents, total: d.amountCents } : shareFor(m, d.id);
    if (s.total <= 0) throw new HttpError(400, "Primero marca lo que pediste.");
    d.status = "awaiting";
    d.lines = s.lines;
    d.subtotalCents = s.subtotal;
    d.tipCents = s.tip;
    d.amountCents = s.total;
    return { reuse: false as const, m, d };
  });
  if (locked.reuse) return toPublic(locked.m);

  const { m, d } = locked;
  const concept = `${m.label} ${d.name}`.slice(0, 40);
  const numRef = nextRef();
  const metadata = { mesa: m.code, diner: d.id };

  // 2) Crea el cobro en Pey fuera del candado. Si falla, se libera la parte.
  try {
    const amount = d.amountCents / 100;
    const now = Date.now();
    if (method === "qr") {
      const qr = await createQr({ amount, concept, expiration: QR_TTL_S, numRef, metadata });
      return await updateMesa(code, (mm) => {
        const dd = mm.diners.find((x) => x.id === d.id)!;
        dd.charge = {
          kind: "qr",
          numRef,
          amountCents: dd.amountCents,
          lines: dd.lines,
          subtotalCents: dd.subtotalCents,
          tipCents: dd.tipCents,
          codiQrId: qr.id,
          qrString: qr.qrString,
          createdAt: now,
          expiresAt: now + QR_TTL_S * 1000,
        };
        return toPublic(mm);
      });
    }
    const pn = await createPush({ amount, phoneNumber: phone, concept, expiration: PUSH_TTL_S, numRef, metadata });
    return await updateMesa(code, (mm) => {
      const dd = mm.diners.find((x) => x.id === d.id)!;
      dd.charge = {
        kind: "push",
        numRef,
        amountCents: dd.amountCents,
        lines: dd.lines,
        subtotalCents: dd.subtotalCents,
        tipCents: dd.tipCents,
        transactionId: pn.transactionId,
        codiId: pn.codiId,
        createdAt: now,
        expiresAt: now + PUSH_TTL_S * 1000,
      };
      return toPublic(mm);
    });
  } catch (err) {
    await updateMesa(code, (mm) => {
      const dd = mm.diners.find((x) => x.id === d.id);
      if (dd && dd.status === "awaiting" && !dd.charge) dd.status = "choosing";
    });
    console.error("[pey] no se pudo crear el cobro", err instanceof Error ? err.message : err);
    throw new HttpError(502, "No pudimos generar tu cobro CoDi. Intenta de nuevo en un momento.");
  }
}

export async function cancelShare(code: string, body: Record<string, unknown>) {
  return updateMesa(code, (m) => {
    const d = auth(m, body.dinerId, body.dinerToken);
    if (d.status === "paid") throw new HttpError(409, "Ya pagaste tu parte.");
    d.status = "choosing";
    d.charge = undefined;
    return toPublic(m);
  });
}

/* ───── Confirmación de pagos ───── */

type PaymentRef = { codiQrId?: string; transactionId: string; codiId?: string; amount: number; webhookId?: string };

/** Aplica un pago confirmado por Pey. Idempotente por webhook-id y transactionId. */
export async function applyPayment(ref: PaymentRef): Promise<"applied" | "duplicate" | "unknown"> {
  const found = await findMesaByCharge(ref);
  if (!found) return "unknown";
  return updateMesa(found.code, (m) => {
    if (ref.webhookId) {
      if (m.webhookIds.includes(ref.webhookId)) return "duplicate";
      m.webhookIds.push(ref.webhookId);
    }
    const d = m.diners.find((x) => x.id === found.dinerId)!;
    if (d.transactionIds.includes(ref.transactionId)) return "duplicate";
    d.transactionIds.push(ref.transactionId);

    const cents = Math.round(ref.amount * 100);
    if (d.status === "paid") {
      // Segundo pago al mismo QR: se registra, el restaurante decide si devuelve.
      d.paidCents = (d.paidCents ?? 0) + cents;
      console.warn(`[pago] pago adicional en mesa ${m.code}, comensal ${d.id}`);
      return "applied";
    }
    const c = d.charge;
    if (c) {
      d.lines = c.lines;
      d.subtotalCents = c.subtotalCents;
      d.tipCents = c.tipCents;
      d.amountCents = c.amountCents;
    }
    if (cents < d.amountCents) {
      console.warn(`[pago] monto menor al esperado en mesa ${m.code}: ${cents} < ${d.amountCents}`);
    }
    d.status = "paid";
    d.paidAt = Date.now();
    d.paidCents = cents;
    d.charge = c ? { ...c, qrString: undefined } : undefined;
    if (isFullyPaid(m)) {
      m.status = "paid";
      m.paidAt = Date.now();
    }
    return "applied";
  });
}

/** Respaldo del webhook: consulta a Pey los QR pendientes, como máximo cada 6 s. */
async function reconcileFromPey(code: string) {
  if (PEY_MOCK) return;
  const m = await getMesa(code);
  if (!m) return;
  const now = Date.now();
  const due = m.diners.filter(
    (d) => d.status === "awaiting" && d.charge?.kind === "qr" && d.charge.codiQrId && now - (d.charge.lastCheckAt ?? 0) > POLL_EVERY_MS,
  );
  if (!due.length) return;
  await updateMesa(code, (mm) => {
    for (const d of mm.diners) if (due.some((x) => x.id === d.id) && d.charge) d.charge.lastCheckAt = now;
  });
  for (const d of due) {
    const txs = await listQrTransactions(d.charge!.codiQrId!);
    for (const t of txs) await applyPayment({ codiQrId: d.charge!.codiQrId, transactionId: t.transactionId, amount: t.amount });
  }
}
