import { handle, rateLimit, readJson } from "@/lib/http";
import { openMesa } from "@/lib/mesa";

export async function POST(req: Request) {
  return handle(async () => {
    rateLimit(req, "open", 20, 60_000);
    const body = await readJson(req);
    return openMesa({ restaurant: body.restaurant, label: body.label, tipBps: body.tipBps, items: body.items });
  });
}
