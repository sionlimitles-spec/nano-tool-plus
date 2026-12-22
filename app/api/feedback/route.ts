import { NextResponse } from "next/server";
import { Resend } from "resend";
import { getDb } from "@/lib/db";
import { feedback } from "@/lib/schema";

export const dynamic = "force-dynamic";

type Body = { name?: string; email?: string; message?: string; page?: string };

const LIMIT_PER_WINDOW = 3;
const WINDOW_MS = 10 * 60 * 1000;

/**
 * Throttle sederhana per instance Worker. Bukan pengganti rate limit Cloudflare,
 * tapi cukup menahan kiriman beruntun dari satu IP.
 */
const hits = new Map<string, number[]>();

function allow(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= LIMIT_PER_WINDOW) {
    hits.set(ip, recent);
    return false;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 500) {
    for (const [key, value] of hits) {
      if (value.every((time) => now - time > WINDOW_MS)) hits.delete(key);
    }
  }
  return true;
}

export async function POST(request: Request) {
  const ip =
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "lokal";

  if (!allow(ip)) {
    return NextResponse.json(
      { error: "Terlalu banyak kiriman. Coba lagi beberapa menit lagi." },
      { status: 429 },
    );
  }

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Body harus JSON." }, { status: 400 });
  }

  const message = (body.message ?? "").trim();
  const email = (body.email ?? "").trim();
  const name = (body.name ?? "").trim();

  if (message.length < 8) {
    return NextResponse.json({ error: "Pesan minimal 8 karakter." }, { status: 400 });
  }
  if (message.length > 4000) {
    return NextResponse.json({ error: "Pesan maksimal 4000 karakter." }, { status: 400 });
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return NextResponse.json({ error: "Format email tidak valid." }, { status: 400 });
  }

  let stored = false;
  if (process.env.DATABASE_URL) {
    try {
      await getDb().insert(feedback).values({
        name: name || null,
        email: email || null,
        message,
        page: (body.page ?? "info").slice(0, 64),
      });
      stored = true;
    } catch (error) {
      console.error("[feedback] insert gagal:", error instanceof Error ? error.message : error);
    }
  }

  let emailed = false;
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.FEEDBACK_TO_EMAIL;
  if (apiKey && to) {
    try {
      const resend = new Resend(apiKey);
      const from = process.env.RESEND_FROM || "Nano Tool+ <onboarding@resend.dev>";
      const { error } = await resend.emails.send({
        from,
        to,
        replyTo: email || undefined,
        subject: `Feedback Nano Tool+${name ? ` dari ${name}` : ""}`,
        text: [
          `Halaman : ${body.page ?? "info"}`,
          `Nama    : ${name || "-"}`,
          `Email   : ${email || "-"}`,
          "",
          message,
        ].join("\n"),
      });
      if (error) console.error("[feedback] resend:", error.message);
      else emailed = true;
    } catch (error) {
      console.error("[feedback] resend gagal:", error instanceof Error ? error.message : error);
    }
  }

  if (!stored && !emailed) {
    return NextResponse.json(
      { error: "Feedback belum bisa dikirim karena layanan belum dikonfigurasi." },
      { status: 503 },
    );
  }

  return NextResponse.json({ ok: true, stored, emailed });
}
