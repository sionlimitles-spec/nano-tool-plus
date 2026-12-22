import { NextResponse } from "next/server";
import { TempMailError } from "./provider";

export function jsonError(error: unknown, fallback = "Terjadi kesalahan.") {
  if (error instanceof TempMailError) {
    const headers: Record<string, string> = { "cache-control": "no-store" };
    if (error.retryAfter) headers["retry-after"] = String(error.retryAfter);
    return NextResponse.json(
      { error: error.message, provider: error.provider },
      { status: error.status >= 400 && error.status < 600 ? error.status : 502, headers },
    );
  }

  const message = error instanceof Error ? error.message : fallback;
  console.error("[tempmail]", message);
  return NextResponse.json({ error: fallback }, { status: 500, headers: { "cache-control": "no-store" } });
}

export function bearerToken(request: Request): string | null {
  const header = request.headers.get("authorization") ?? "";
  if (!header.toLowerCase().startsWith("bearer ")) return null;
  const token = header.slice(7).trim();
  return token || null;
}
