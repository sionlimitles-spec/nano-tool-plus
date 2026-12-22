import { NextResponse } from "next/server";
import { createToken, isProvider } from "@/lib/tempmail/provider";
import { jsonError } from "@/lib/tempmail/http";

export const dynamic = "force-dynamic";

type Body = { provider?: string; address?: string; password?: string };

/** Dipakai saat token 401: login ulang dengan alamat + password yang tersimpan. */
export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Body harus JSON." }, { status: 400 });
  }

  const provider = body.provider ?? "mailtm";
  const address = (body.address ?? "").trim();
  const password = body.password ?? "";

  if (!isProvider(provider)) {
    return NextResponse.json({ error: "Provider tidak dikenal." }, { status: 400 });
  }
  if (!address || !password) {
    return NextResponse.json({ error: "Alamat dan password wajib diisi." }, { status: 400 });
  }

  try {
    const token = await createToken(provider, address, password);
    return NextResponse.json({ token }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    return jsonError(error, "Gagal memperbarui sesi email.");
  }
}
