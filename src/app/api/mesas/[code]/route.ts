import { handle } from "@/lib/http";
import { viewMesa } from "@/lib/mesa";

export async function GET(_req: Request, ctx: RouteContext<"/api/mesas/[code]">) {
  return handle(async () => {
    const { code } = await ctx.params;
    return viewMesa(code);
  });
}
