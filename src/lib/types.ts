export type Item = {
  id: string;
  name: string;
  qty: number;
  /** Precio total de la línea en centavos (qty × unitario). */
  priceCents: number;
  /** Comensales que marcaron este platillo, en orden de llegada. */
  claimedBy: string[];
};

export type Line = { itemId: string; cents: number };

export type Charge = {
  kind: "qr" | "push";
  numRef: string;
  amountCents: number;
  lines: Line[];
  subtotalCents: number;
  tipCents: number;
  codiQrId?: string;
  qrString?: string;
  transactionId?: string;
  codiId?: string;
  createdAt: number;
  expiresAt: number;
  lastCheckAt?: number;
};

export type DinerStatus = "choosing" | "awaiting" | "paid";

export type Diner = {
  id: string;
  name: string;
  token: string;
  status: DinerStatus;
  /** Partes fijadas al generar el cobro. Se conservan si paga. */
  lines: Line[];
  subtotalCents: number;
  tipCents: number;
  amountCents: number;
  charge?: Charge;
  paidAt?: number;
  paidCents?: number;
  transactionIds: string[];
  joinedAt: number;
};

export type Mesa = {
  code: string;
  hostToken: string;
  restaurant: string;
  label: string;
  tipBps: number;
  items: Item[];
  diners: Diner[];
  status: "open" | "paid";
  createdAt: number;
  paidAt?: number;
  webhookIds: string[];
};

/* Vista pública: sin tokens ni datos sensibles. */
export type PublicDiner = Omit<Diner, "token" | "charge" | "transactionIds"> & {
  charge?: Pick<Charge, "kind" | "amountCents" | "qrString" | "expiresAt" | "createdAt">;
};

export type PublicMesa = Omit<Mesa, "hostToken" | "diners" | "webhookIds"> & {
  diners: PublicDiner[];
  totals: {
    itemsCents: number;
    paidCents: number;
    paidItemsCents: number;
    unclaimedCents: number;
    progress: number;
  };
  mock: boolean;
};
