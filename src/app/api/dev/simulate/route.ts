import { handle, readJson } from "@/lib/http";
import { applyPayment } from "@/lib/mesa";
import { PEY_MOCK } from "@/lib/pey";
import { getMesa, HttpError } from "@/lib/store";

// Solo en modo simulado (PEY_MOCK=1, fuera de producción). Imita el webhook de Pey.
export async function POST(req: Request) {
  return handle(async () => {
    if (!PEY_MOCK) throw new HttpError(404, "No disponible.");
    const body = await readJson(req);
    const m = await getMesa(String(body.code ?? ""));
    const d = m?.diners.find((x) => x.id === body.dinerId);
    if (!d?.charge) throw new HttpError(404, "No hay cobro pendiente.");
    return applyPayment({
      codiQrId: d.charge.codiQrId,
      codiId: d.charge.codiId,
      transactionId: d.charge.transactionId ?? `SIM${Date.now()}`,
      amount: d.charge.amountCents / 100,
    });
  });
}
