"use client";

import { useState } from "react";
import { Loader2, Send } from "lucide-react";
import { toast } from "@/components/toast";

type State = "idle" | "sending" | "sent";

export function FeedbackForm() {
  const [state, setState] = useState<State>("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending") return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const payload = {
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      message: String(data.get("message") ?? ""),
    };

    if (payload.message.trim().length < 8) {
      setError("Tulis minimal 8 karakter.");
      return;
    }

    setState("sending");
    setError(null);

    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { ok?: boolean; error?: string };

      if (!response.ok) {
        setError(result.error ?? "Gagal mengirim. Coba lagi.");
        setState("idle");
        return;
      }

      form.reset();
      setState("sent");
      toast("Terima kasih, pesanmu terkirim.");
    } catch {
      setError("Jaringan bermasalah. Coba lagi.");
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <div className="rounded-2xl border border-hairline bg-card p-5">
        <p className="text-[13.5px] font-medium text-white">Pesan terkirim</p>
        <p className="mt-1 text-[12.5px] text-white/45">
          Masukanmu membantu menentukan tool berikutnya.
        </p>
        <button
          type="button"
          onClick={() => setState("idle")}
          className="mt-4 rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-2 text-[12px] font-medium text-white/80 transition hover:bg-white/[0.09]"
        >
          Kirim lagi
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="rounded-2xl border border-hairline bg-card p-4 sm:p-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-[11.5px] font-medium text-white/45">Nama (opsional)</span>
          <input
            name="name"
            maxLength={120}
            autoComplete="name"
            className="w-full rounded-xl border border-hairline bg-[#101013] px-3 py-2.5 text-[13px] text-white placeholder:text-white/25 focus:border-white/25 focus:outline-none"
            placeholder="Nama kamu"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[11.5px] font-medium text-white/45">Email (opsional)</span>
          <input
            name="email"
            type="email"
            maxLength={320}
            autoComplete="email"
            className="w-full rounded-xl border border-hairline bg-[#101013] px-3 py-2.5 text-[13px] text-white placeholder:text-white/25 focus:border-white/25 focus:outline-none"
            placeholder="nama@email.com"
          />
        </label>
      </div>

      <label className="mt-3 block">
        <span className="mb-1.5 block text-[11.5px] font-medium text-white/45">Pesan</span>
        <textarea
          name="message"
          required
          minLength={8}
          maxLength={4000}
          rows={4}
          className="w-full resize-y rounded-xl border border-hairline bg-[#101013] px-3 py-2.5 text-[13px] leading-relaxed text-white placeholder:text-white/25 focus:border-white/25 focus:outline-none"
          placeholder="Masukan, laporan bug, atau usulan tool"
        />
      </label>

      {error && <p className="mt-2 text-[12px] text-red-300/80">{error}</p>}

      <div className="mt-3.5 flex items-center justify-between gap-3">
        <p className="text-[11px] text-white/30">Langsung masuk ke kotak masukan. Tanpa langganan.</p>
        <button
          type="submit"
          disabled={state === "sending"}
          className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-[12.5px] font-semibold text-[#0a0a0c] transition hover:bg-white/90 disabled:opacity-60"
        >
          {state === "sending" ? (
            <>
              <Loader2 size={14} strokeWidth={2.25} className="animate-spin" />
              Mengirim
            </>
          ) : (
            <>
              <Send size={14} strokeWidth={2.25} />
              Kirim
            </>
          )}
        </button>
      </div>
    </form>
  );
}
