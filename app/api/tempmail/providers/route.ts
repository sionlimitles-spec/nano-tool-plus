import { NextResponse } from "next/server";
import { PROVIDER_LIST, providerStatus } from "@/lib/tempmail/provider";

export const dynamic = "force-dynamic";

/**
 * Ketersediaan penyedia diambil paralel dengan timeout pendek, supaya halaman
 * bisa memilih sumber yang benar-benar hidup saat itu (domain Mail.tm kadang
 * kosong, dan itu bukan kesalahan pengguna).
 */
export async function GET() {
  const providers = await Promise.all(PROVIDER_LIST.map((item) => providerStatus(item.id)));

  return NextResponse.json(
    { providers },
    { headers: { "cache-control": "public, max-age=60, s-maxage=120" } },
  );
}
