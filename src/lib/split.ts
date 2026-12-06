import type { Line, Mesa } from "./types";

/** Reparte `total` centavos entre `n` partes; el sobrante va a las primeras. */
export function splitCents(total: number, n: number): number[] {
  if (n <= 0) return [];
  const base = Math.floor(total / n);
  const rem = total - base * n;
  return Array.from({ length: n }, (_, i) => base + (i < rem ? 1 : 0));
}

/** Propina en centavos; bps = puntos base (1000 = 10%). */
export function tipCents(subtotal: number, bps: number): number {
  return Math.round((subtotal * bps) / 10000);
}

/**
 * Parte actual de un comensal. Las partes ya fijadas por otros (cobro generado
 * o pagado) no cambian; lo que queda de cada platillo se reparte entre quienes
 * lo marcaron y todavía no fijan su parte.
 */
export function shareFor(mesa: Mesa, dinerId: string): { lines: Line[]; subtotal: number; tip: number; total: number } {
  const me = mesa.diners.find((d) => d.id === dinerId);
  if (me && me.status !== "choosing") {
    return { lines: me.lines, subtotal: me.subtotalCents, tip: me.tipCents, total: me.amountCents };
  }
  const locked = new Map(mesa.diners.filter((d) => d.status !== "choosing").map((d) => [d.id, d]));
  const lines: Line[] = [];
  for (const item of mesa.items) {
    if (!item.claimedBy.includes(dinerId)) continue;
    let lockedCents = 0;
    for (const id of item.claimedBy) {
      const l = locked.get(id)?.lines.find((x) => x.itemId === item.id);
      if (l) lockedCents += l.cents;
    }
    const open = item.claimedBy.filter((id) => !locked.has(id));
    const parts = splitCents(Math.max(0, item.priceCents - lockedCents), open.length);
    const cents = parts[open.indexOf(dinerId)] ?? 0;
    if (cents > 0) lines.push({ itemId: item.id, cents });
  }
  const subtotal = lines.reduce((s, l) => s + l.cents, 0);
  const tip = tipCents(subtotal, mesa.tipBps);
  return { lines, subtotal, tip, total: subtotal + tip };
}

export function totals(mesa: Mesa) {
  const itemsCents = mesa.items.reduce((s, i) => s + i.priceCents, 0);
  const paid = mesa.diners.filter((d) => d.status === "paid");
  const paidCents = paid.reduce((s, d) => s + (d.paidCents ?? d.amountCents), 0);
  const paidItemsCents = paid.reduce((s, d) => s + d.subtotalCents, 0);
  const unclaimedCents = mesa.items.filter((i) => i.claimedBy.length === 0).reduce((s, i) => s + i.priceCents, 0);
  const progress = itemsCents > 0 ? Math.min(1, paidItemsCents / itemsCents) : 0;
  return { itemsCents, paidCents, paidItemsCents, unclaimedCents, progress };
}

export function isFullyPaid(mesa: Mesa): boolean {
  const t = totals(mesa);
  return t.itemsCents > 0 && t.paidItemsCents >= t.itemsCents;
}
