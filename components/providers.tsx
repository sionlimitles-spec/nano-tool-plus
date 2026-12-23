"use client";

import { ClerkProvider } from "@clerk/nextjs";
import { ThemeProvider } from "@/components/theme-provider";
import { SoundBoot } from "@/components/page-controls";

/**
 * Clerk opsional: Temp Mail bisa dipakai tanpa akun. Kalau publishable key
 * belum diisi, aplikasi tetap jalan dan hanya fitur akun yang disembunyikan.
 * ThemeProvider dan SoundBoot selalu aktif.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  const key = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

  const content = (
    <ThemeProvider>
      <SoundBoot />
      {children}
    </ThemeProvider>
  );

  if (!key) return content;

  return (
    <ClerkProvider publishableKey={key} afterSignOutUrl="/">
      {content}
    </ClerkProvider>
  );
}

export const clerkEnabled = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
