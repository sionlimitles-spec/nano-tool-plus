import { NextResponse } from "next/server";
import { deleteMessage, getMessage, isProvider } from "@/lib/tempmail/provider";
import { bearerToken, jsonError } from "@/lib/tempmail/http";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Params) {
  const { id } = await params;
  const provider = new URL(request.url).searchParams.get("provider") ?? "mailtm";
  const token = bearerToken(request);

  if (!isProvider(provider)) {
    return NextResponse.json({ error: "Provider tidak dikenal." }, { status: 400 });
  }
  if (!token) {
    return NextResponse.json({ error: "Token email tidak ada." }, { status: 401 });
  }

  try {
    const message = await getMessage(provider, token, id);
    return NextResponse.json({ message }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    return jsonError(error, "Gagal membuka pesan.");
  }
}

export async function DELETE(request: Request, { params }: Params) {
  const { id } = await params;
  const provider = new URL(request.url).searchParams.get("provider") ?? "mailtm";
  const token = bearerToken(request);

  if (!isProvider(provider)) {
    return NextResponse.json({ error: "Provider tidak dikenal." }, { status: 400 });
  }
  if (!token) {
    return NextResponse.json({ error: "Token email tidak ada." }, { status: 401 });
  }

  try {
    await deleteMessage(provider, token, id);
    return NextResponse.json({ deleted: true }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    return jsonError(error, "Gagal menghapus pesan.");
  }
}
