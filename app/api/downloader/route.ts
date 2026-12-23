import { NextResponse } from "next/server";
import { capabilities, resolveDownload } from "@/lib/downloader/resolve";
import { isPlatformId } from "@/lib/downloader/platforms";
import { DownloadError } from "@/lib/downloader/types";
import { allowRequest } from "@/lib/downloader/limit";

export const dynamic = "force-dynamic";

/** Kemampuan server: level tiap platform dan apakah Cobalt operator aktif. */
export async function GET() {
  return NextResponse.json(capabilities(), {
    headers: { "cache-control": "public, max-age=120, s-maxage=300" },
  });
}

type Body = { url?: string; platform?: string; debug?: boolean };

export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Body harus JSON.", code: "invalid_url" }, { status: 400 });
  }

  const ip =
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "anon";

  const gate = allowRequest(ip);
  if (!gate.allowed) {
    return NextResponse.json(
      {
        error: `Terlalu banyak permintaan. Coba lagi dalam ${gate.retryAfter} detik.`,
        code: "rate_limited",
      },
      { status: 429, headers: { "retry-after": String(gate.retryAfter), "cache-control": "no-store" } },
    );
  }

  const rawPlatform = body.platform ?? null;
  const platform = isPlatformId(rawPlatform) ? rawPlatform : null;

  try {
    const result = await resolveDownload({
      url: body.url ?? "",
      platform,
      debug: body.debug === true,
    });
    return NextResponse.json({ result }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    if (error instanceof DownloadError) {
      return NextResponse.json(
        { error: error.message, code: error.code, hint: error.hint, platform },
        { status: error.status, headers: { "cache-control": "no-store" } },
      );
    }
    return NextResponse.json(
      { error: "Terjadi kesalahan di server saat membaca tautan.", code: "internal" },
      { status: 500 },
    );
  }
}
