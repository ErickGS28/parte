import { scanTicket } from "@/lib/gemini";
import { handle, rateLimit } from "@/lib/http";
import { HttpError } from "@/lib/store";

const MAX_BYTES = 8 * 1024 * 1024;

export async function POST(req: Request) {
  return handle(async () => {
    rateLimit(req, "scan", 12, 60_000);
    const form = await req.formData().catch(() => null);
    const file = form?.get("image");
    if (!(file instanceof File)) throw new HttpError(400, "Sube una foto del ticket.");
    if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type)) throw new HttpError(400, "La foto debe ser JPG, PNG o WEBP.");
    if (file.size > MAX_BYTES) throw new HttpError(413, "La foto pesa demasiado (máximo 8 MB).");
    try {
      return await scanTicket(Buffer.from(await file.arrayBuffer()), file.type);
    } catch (err) {
      console.error("[gemini]", err instanceof Error ? err.message : err);
      throw new HttpError(502, "No pudimos leer el ticket. Intenta con otra foto o captúralo a mano.");
    }
  });
}
