import { NextResponse } from "next/server";
import { createMailbox, isProvider, randomLocalPart } from "@/lib/tempmail/provider";
import { jsonError } from "@/lib/tempmail/http";

export const dynamic = "force-dynamic";

type Body = {
  provider?: string;
  domain?: string;
  localPart?: string;
};

const LOCAL_PART = /^[a-z0-9](?:[a-z0-9._-]{1,30})[a-z0-9]$/;

export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Body harus JSON." }, { status: 400 });
  }

  const provider = body.provider ?? "mailtm";
  if (!isProvider(provider)) {
    return NextResponse.json({ error: "Provider tidak dikenal." }, { status: 400 });
  }

  const supplied = (body.localPart ?? "").trim().toLowerCase();
  if (supplied && !LOCAL_PART.test(supplied)) {
    return NextResponse.json(
      { error: "Nama email hanya boleh huruf kecil, angka, titik, minus, dan garis bawah (3-32 karakter)." },
      { status: 400 },
    );
  }

  // Guerrilla membatasi panjang; pakai bentuk yang sama untuk semua provider.
  const localPart = supplied || `${randomLocalPart()}${Math.floor(Math.random() * 90 + 10)}`;

  try {
    const mailbox = await createMailbox(provider, {
      localPart,
      domain: (body.domain ?? "").trim().toLowerCase() || undefined,
    });

    return NextResponse.json(
      {
        inbox: {
          address: mailbox.address,
          password: mailbox.password,
          provider,
          token: mailbox.token,
          domain: mailbox.domain,
          createdAt: new Date().toISOString(),
        },
      },
      { status: 201, headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    return jsonError(error, "Gagal membuat alamat email baru.");
  }
}
