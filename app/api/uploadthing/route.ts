import { createRouteHandler } from "uploadthing/server";
import { uploadRouter } from "@/lib/uploadthing";

export const dynamic = "force-dynamic";

/**
 * Handler dibuat per request karena Cloudflare hanya mengekspos secret lewat
 * `process.env` saat request berjalan, bukan saat modul diinisialisasi.
 */
function handler(request: Request) {
  if (!process.env.UPLOADTHING_TOKEN) {
    return Response.json({ error: "UPLOADTHING_TOKEN belum diset." }, { status: 503 });
  }

  return createRouteHandler({
    router: uploadRouter,
    config: { token: process.env.UPLOADTHING_TOKEN },
  })(request);
}

export const GET = handler;
export const POST = handler;
