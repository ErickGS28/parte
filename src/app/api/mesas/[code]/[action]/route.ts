import { handle, rateLimit, readJson } from "@/lib/http";
import { cancelShare, checkHost, claimItem, joinMesa, payShare, viewMesa } from "@/lib/mesa";
import { HttpError } from "@/lib/store";

export async function POST(req: Request, ctx: RouteContext<"/api/mesas/[code]/[action]">) {
  return handle(async () => {
    const { code, action } = await ctx.params;
    const body = await readJson(req);
    switch (action) {
      case "join":
        rateLimit(req, "join", 30, 60_000);
        return joinMesa(code, body.name);
      case "claim":
        return claimItem(code, body);
      case "pay":
        rateLimit(req, "pay", 12, 60_000);
        return payShare(code, body);
      case "cancel":
        return cancelShare(code, body);
      case "host":
        await checkHost(code, body.hostToken);
        return viewMesa(code);
      default:
        throw new HttpError(404, "Acción no encontrada.");
    }
  });
}
