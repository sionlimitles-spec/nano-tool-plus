import { NextResponse } from "next/server";
import { isProvider, listDomains } from "@/lib/tempmail/provider";
import { jsonError } from "@/lib/tempmail/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const provider = new URL(request.url).searchParams.get("provider") ?? "mailtm";

  if (!isProvider(provider)) {
    return NextResponse.json({ error: "Provider tidak dikenal." }, { status: 400 });
  }

  try {
    const domains = await listDomains(provider);
    return NextResponse.json(
      { provider, domains },
      { headers: { "cache-control": "public, max-age=300, s-maxage=300" } },
    );
  } catch (error) {
    return jsonError(error, "Gagal mengambil daftar domain.");
  }
}
