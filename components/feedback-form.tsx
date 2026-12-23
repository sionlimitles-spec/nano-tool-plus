"use client";

import { useState } from "react";
import { Loader2, Send } from "lucide-react";
import { toast } from "@/components/toast";
import { play } from "@/lib/sound";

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

    play("click");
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
      play("success");
      toast("Terima kasih, pesanmu terkirim.");
    } catch {
      setError("Jaringan bermasalah. Coba lagi.");
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <div className="result-in rounded-2xl border border-hairline bg-card p-5">
        <p className="text-[13.5px] font-medium text-fg">Pesan terkirim</p>
        <p className="mt-1 text-[12.5px] text-fg/50">Masukanmu membantu menentukan tool berikutnya.</p>
        <button
          type="button"
          onClick={() => setState("idle")}
          className="press mt-4 rounded-full border border-hairline-2 bg-fg/[0.05] px-3.5 py-2 text-[12px] font-medium text-fg/80 hover:bg-fg/[0.09]"
        >
          Kirim lagi
        </button>
      </div>
    );
  }

  const field =
    "w-full rounded-xl border border-hairline bg-field px-3 py-2.5 text-[13px] text-fg placeholder:text-fg/30 transition-colors focus:border-fg/25 focus:outline-none";

  return (
    <form onSubmit={onSubmit} className="rounded-2xl border border-hairline bg-card p-4 sm:p-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-[11.5px] font-medium text-fg/50">Nama (opsional)</span>
          <input name="name" maxLength={120} autoComplete="name" className={field} placeholder="Nama kamu" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[11.5px] font-medium text-fg/50">Email (opsional)</span>
          <input
            name="email"
            type="email"
            maxLength={320}
            autoComplete="email"
            className={field}
            placeholder="nama@email.com"
          />
        </label>
      </div>

      <label className="mt-3 block">
        <span className="mb-1.5 block text-[11.5px] font-medium text-fg/50">Pesan</span>
        <textarea
          name="message"
          required
          minLength={8}
          maxLength={4000}
          rows={4}
          className={`${field} resize-y leading-relaxed`}
          placeholder="Masukan, laporan bug, atau usulan tool"
        />
      </label>

      {error && <p className="mt-2 text-[12px] text-danger">{error}</p>}

      <div className="mt-3.5 flex items-center justify-between gap-3">
        <p className="text-[11px] text-fg/35">Langsung masuk ke kotak masukan. Tanpa langganan.</p>
        <button
          type="submit"
          disabled={state === "sending"}
          className="press inline-flex items-center gap-1.5 rounded-full bg-fg px-4 py-2.5 text-[12.5px] font-semibold text-ink hover:bg-fg/90 disabled:opacity-60"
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
