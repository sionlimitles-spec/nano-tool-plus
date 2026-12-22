import { NextResponse } from "next/server";
import { isProvider, listMessages } from "@/lib/tempmail/provider";
import { bearerToken, jsonError } from "@/lib/tempmail/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const provider = url.searchParams.get("provider") ?? "mailtm";
  const token = bearerToken(request);

  if (!isProvider(provider)) {
    return NextResponse.json({ error: "Provider tidak dikenal." }, { status: 400 });
  }
  if (!token) {
    return NextResponse.json({ error: "Token email tidak ada. Muat ulang kotak masuk." }, { status: 401 });
  }

  try {
    const messages = await listMessages(provider, token);
    return NextResponse.json(
      { messages, fetchedAt: new Date().toISOString() },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    return jsonError(error, "Gagal mengambil kotak masuk.");
  }
}
