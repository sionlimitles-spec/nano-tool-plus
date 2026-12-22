"use client";

import { ClerkProvider } from "@clerk/nextjs";

/**
 * Clerk opsional: Temp Mail bisa dipakai tanpa akun. Kalau publishable key
 * belum diisi, aplikasi tetap jalan dan hanya fitur akun yang disembunyikan.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  const key = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

  if (!key) return <>{children}</>;

  return (
    <ClerkProvider publishableKey={key} afterSignOutUrl="/">
      {children}
    </ClerkProvider>
  );
}

export const clerkEnabled = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
