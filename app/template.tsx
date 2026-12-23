/**
 * Transisi masuk per navigasi. Next.js me-remount komponen ini setiap kali
 * pathname berubah, jadi animasi cukup dipasang sekali di sini. Animasi
 * dimatikan otomatis oleh `prefers-reduced-motion` di globals.css.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
