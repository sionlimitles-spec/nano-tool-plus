import { NextResponse } from "next/server";
import { assertPublicUrl, isProxyable } from "@/lib/downloader/net";
import { DownloadError } from "@/lib/downloader/types";

export const dynamic = "force-dynamic";

const MAX_BYTES = 240 * 1024 * 1024;

function safeName(raw: string | null, fallback: string): string {
  const base = (raw ?? "").replace(/[\\/:*?"<>|\r\n]/g, " ").trim();
  const cleaned = base.replace(/\s+/g, "-").slice(0, 80);
  return cleaned || fallback;
}

/**
 * Proxy unduhan khusus CDN media yang dikenal. Tujuannya dua: memberi nama
 * berkas yang rapi dan menghindari blokir referer di sebagian CDN. Host di luar
 * daftar ditolak supaya route ini tidak berubah menjadi proxy terbuka.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const target = params.get("u");
  const name = params.get("n");

  if (!target) {
    return NextResponse.json({ error: "Parameter u wajib diisi." }, { status: 400 });
  }
  if (!isProxyable(target)) {
    return NextResponse.json(
      { error: "Host berkas ini tidak diizinkan lewat proxy. Buka tautannya langsung." },
      { status: 403 },
    );
  }

  let parsed: URL;
  try {
    parsed = assertPublicUrl(target);
  } catch (error) {
    const status = error instanceof DownloadError ? error.status : 400;
    return NextResponse.json({ error: "Tautan berkas tidak valid." }, { status });
  }

  const range = request.headers.get("range");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25_000);

  try {
    const upstream = await fetch(parsed.toString(), {
      headers: {
        "user-agent":
          "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36",
        accept: "*/*",
        ...(range ? { range } : {}),
      },
      signal: controller.signal,
      redirect: "follow",
      cache: "no-store",
    });

    if (!upstream.ok && upstream.status !== 206) {
      return NextResponse.json(
        { error: `CDN menjawab HTTP ${upstream.status}.` },
        { status: 502 },
      );
    }

    const length = Number(upstream.headers.get("content-length") ?? "0");
    if (length > MAX_BYTES) {
      return NextResponse.json({ error: "Berkas terlalu besar untuk diteruskan." }, { status: 413 });
    }

    const contentType = upstream.headers.get("content-type") ?? "application/octet-stream";
    if (/^(text\/html|application\/json)/i.test(contentType)) {
      return NextResponse.json({ error: "Tautan tidak menunjuk berkas media." }, { status: 415 });
    }

    const fallbackName = (() => {
      try {
        return decodeURIComponent(parsed.pathname.split("/").filter(Boolean).pop() ?? "media");
      } catch {
        return "media";
      }
    })();

    const headers = new Headers({
      "content-type": contentType,
      "content-disposition": `attachment; filename="${safeName(name, fallbackName)}"`,
      "cache-control": "private, max-age=600",
      "x-content-type-options": "nosniff",
    });

    for (const header of ["content-length", "content-range", "accept-ranges", "etag", "last-modified"]) {
      const value = upstream.headers.get(header);
      if (value) headers.set(header, value);
    }

    return new Response(upstream.body, { status: upstream.status, headers });
  } catch {
    return NextResponse.json({ error: "Berkas tidak bisa diambil tepat waktu." }, { status: 504 });
  } finally {
    clearTimeout(timer);
  }
}
