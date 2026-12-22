"use client";

import { LogIn, UserRound } from "lucide-react";

const enabled = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

/**
 * Blok akun. Clerk bersifat opsional: kalau kunci belum diisi, blok ini hanya
 * menjelaskan bahwa sinkronisasi lintas perangkat belum aktif.
 */
export function AccountPanel() {
  if (!enabled) {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-hairline bg-white/[0.015] px-4 py-3.5">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-hairline bg-white/[0.03] text-white/40">
          <UserRound size={15} strokeWidth={1.7} />
        </span>
        <div>
          <p className="text-[12.5px] font-medium text-white/75">Akun belum diaktifkan</p>
          <p className="text-[11.5px] leading-relaxed text-white/35">
            Temp Mail tetap bisa dipakai tanpa akun. Login hanya dibutuhkan untuk menyimpan inbox
            lintas perangkat nanti.
          </p>
        </div>
      </div>
    );
  }

  return <ClerkAccount />;
}

// Dipisah supaya hook Clerk hanya dipanggil ketika provider benar-benar ada.
import { SignInButton, UserButton, useUser } from "@clerk/nextjs";

function ClerkAccount() {
  const { isLoaded, isSignedIn } = useUser();

  if (!isLoaded) {
    return <div className="h-[68px] animate-pulse rounded-2xl border border-hairline bg-card/60" />;
  }

  if (isSignedIn) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-hairline bg-card px-4 py-3.5">
        <div>
          <p className="text-[12.5px] font-medium text-white/85">Kamu sudah masuk</p>
          <p className="text-[11.5px] text-white/35">Sinkronisasi lintas perangkat siap dipakai.</p>
        </div>
        <UserButton />
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-hairline bg-card px-4 py-3.5">
      <div>
        <p className="text-[12.5px] font-medium text-white/85">Masuk untuk sinkronisasi</p>
        <p className="text-[11.5px] text-white/35">Google, GitHub, atau email. Opsional.</p>
      </div>
      <SignInButton mode="modal">
        <button
          type="button"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-2 text-[11.5px] font-medium text-white/85 transition hover:bg-white/[0.1]"
        >
          <LogIn size={13} strokeWidth={2} />
          Masuk
        </button>
      </SignInButton>
    </div>
  );
}
