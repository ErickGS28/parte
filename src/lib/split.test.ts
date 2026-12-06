import { describe, expect, it } from "vitest";
import { isFullyPaid, shareFor, splitCents, tipCents, totals } from "./split";
import type { Diner, Mesa } from "./types";

function diner(id: string, extra: Partial<Diner> = {}): Diner {
  return {
    id,
    name: id,
    token: "t",
    status: "choosing",
    lines: [],
    subtotalCents: 0,
    tipCents: 0,
    amountCents: 0,
    transactionIds: [],
    joinedAt: 0,
    ...extra,
  };
}

function mesa(partial: Partial<Mesa>): Mesa {
  return {
    code: "ABC123",
    hostToken: "h",
    restaurant: "R",
    label: "Mesa 1",
    tipBps: 0,
    items: [],
    diners: [],
    status: "open",
    createdAt: 0,
    webhookIds: [],
    ...partial,
  };
}

describe("splitCents", () => {
  it("reparte sin perder centavos", () => {
    expect(splitCents(1000, 3)).toEqual([334, 333, 333]);
    expect(splitCents(1, 2)).toEqual([1, 0]);
    expect(splitCents(500, 0)).toEqual([]);
  });
});

describe("tipCents", () => {
  it("redondea al centavo", () => {
    expect(tipCents(14500, 1000)).toBe(1450);
    expect(tipCents(3333, 1500)).toBe(500);
  });
});

describe("shareFor", () => {
  const items = [
    { id: "a", name: "Enchiladas", qty: 1, priceCents: 14500, claimedBy: ["ana"] },
    { id: "g", name: "Guacamole", qty: 1, priceCents: 9001, claimedBy: ["ana", "carla"] },
  ];

  it("suma lo propio y lo compartido, con propina", () => {
    const m = mesa({ items, tipBps: 1000, diners: [diner("ana"), diner("carla")] });
    const s = shareFor(m, "ana");
    expect(s.subtotal).toBe(14500 + 4501);
    expect(s.tip).toBe(1900);
    expect(shareFor(m, "carla").subtotal).toBe(4500);
  });

  it("respeta la parte fijada de otro comensal", () => {
    // Ana fijó la mitad del guacamole cuando Carla aún no lo marcaba... y Luis se une después.
    const ana = diner("ana", { status: "paid", lines: [{ itemId: "g", cents: 4501 }], subtotalCents: 4501 });
    const m = mesa({
      items: [{ id: "g", name: "Guacamole", qty: 1, priceCents: 9001, claimedBy: ["ana", "carla", "luis"] }],
      diners: [ana, diner("carla"), diner("luis")],
    });
    expect(shareFor(m, "carla").subtotal + shareFor(m, "luis").subtotal).toBe(4500);
  });

  it("la mesa queda pagada cuando se cubren todos los platillos", () => {
    const m = mesa({
      items: [{ id: "a", name: "x", qty: 1, priceCents: 1000, claimedBy: ["ana"] }],
      diners: [diner("ana", { status: "paid", subtotalCents: 1000, amountCents: 1100, lines: [{ itemId: "a", cents: 1000 }] })],
    });
    expect(isFullyPaid(m)).toBe(true);
    expect(totals(m).paidCents).toBe(1100);
  });
});
