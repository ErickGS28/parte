import { Webhook } from "standardwebhooks";
import { applyPayment } from "@/lib/mesa";

// Webhook de Pey (Standard Webhooks). Se verifica la firma con el cuerpo crudo.
export async function POST(req: Request) {
  const secret = process.env.PEY_WEBHOOK_SECRET;
  if (!secret) {
    console.error("[webhook] falta PEY_WEBHOOK_SECRET");
    return new Response("not configured", { status: 500 });
  }

  const raw = await req.text();
  const headers = {
    "webhook-id": req.headers.get("webhook-id") ?? "",
    "webhook-timestamp": req.headers.get("webhook-timestamp") ?? "",
    "webhook-signature": req.headers.get("webhook-signature") ?? "",
  };

  let event: Record<string, unknown>;
  try {
    event = new Webhook(secret).verify(raw, headers) as Record<string, unknown>;
  } catch {
    return new Response("invalid signature", { status: 401 });
  }

  const type = String(event.type ?? "");
  if (type === "codi.qr.payment_received" || type === "codi.pn.payment_received") {
    const result = await applyPayment({
      webhookId: headers["webhook-id"],
      codiQrId: event.codiQrId ? String(event.codiQrId) : undefined,
      codiId: event.codiId ? String(event.codiId) : undefined,
      transactionId: String(event.transactionId ?? ""),
      amount: Number(event.amount ?? 0),
    });
    // Solo identificadores en los logs, nunca datos bancarios.
    console.info(`[webhook] ${type} tx=${String(event.transactionId)} -> ${result}`);
  }

  return new Response("ok", { status: 200 });
}
