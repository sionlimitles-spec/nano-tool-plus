import type { Metadata } from "next";
import { Info, ShieldCheck, GitCommitHorizontal } from "lucide-react";
import { FeedbackForm } from "@/components/feedback-form";
import { AccountPanel } from "@/components/account-panel";
import { SITE, UPCOMING_TOOLS } from "@/lib/site";

export const metadata: Metadata = {
  title: "Info",
  description: "Tentang Nano Tool+, kebijakan privasi, dan riwayat versi.",
};

function Section({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="edge rounded-2xl p-4 sm:p-5">
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-hairline bg-white/[0.03] text-white/55">
          {icon}
        </span>
        <h2 className="text-[13.5px] font-semibold tracking-tight text-white/90">{title}</h2>
      </div>
      <div className="mt-3 space-y-2.5 text-[12.5px] leading-relaxed text-white/45">{children}</div>
    </section>
  );
}

export default function InfoPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 pt-6 sm:px-6">
      <header className="pb-6">
        <p className="text-[11px] font-medium tracking-[0.14em] text-white/30 uppercase">Info</p>
        <h1 className="mt-1.5 text-[24px] font-semibold tracking-[-0.02em] text-white">{SITE.name}</h1>
        <p className="mt-1 max-w-[54ch] text-[13px] leading-relaxed text-white/45">
          {SITE.tagline}. Dibuat untuk dipakai cepat, lalu ditutup lagi.
        </p>
      </header>

      <div className="space-y-3">
        <Section icon={<Info size={15} strokeWidth={1.7} />} title="Tentang">
          <p>
            Nano Tool+ mengumpulkan alat kecil yang biasanya tersebar di banyak situs penuh iklan.
            Semuanya berjalan di browser, tanpa akun, dan tanpa pelacakan pemasaran.
          </p>
          <p>
            Versi <span className="font-mono text-white/60">{SITE.version}</span>. Tool aktif saat ini: Temp
            Mail dan Media Downloader (18 platform). {UPCOMING_TOOLS.length} tool lain sedang disiapkan dan akan
            muncul di halaman Tools.
          </p>
        </Section>

        <Section icon={<ShieldCheck size={15} strokeWidth={1.7} />} title="Kebijakan privasi">
          <p>
            Temp Mail memakai layanan pihak ketiga (Mail.tm, Mail.gw, atau Guerrilla Mail — dipilih
            otomatis yang sedang aktif). Alamat dan isi pesan disimpan di layanan itu, bukan di server
            kami. Password inbox hanya disimpan di
            <span className="text-white/60"> localStorage </span>
            perangkatmu agar sesi bisa diperbarui, dan tidak pernah dikirim ke server kami.
          </p>
          <p>
            Media Downloader membaca metadata dan tautan media lewat server kami (TikWM, oEmbed, Open
            Graph, atau Cobalt bila diaktifkan), lalu meneruskan berkasnya tanpa disimpan. Riwayat
            unduhan hanya ada di
            <span className="text-white/60"> localStorage </span>
            perangkatmu dan bisa dihapus kapan saja.
          </p>
          <p>
            Formulir masukan menyimpan nama, email (kalau diisi), dan pesan ke database Neon; bila
            notifikasi email aktif, salinannya juga diteruskan lewat Resend. Tidak ada cookie iklan,
            tidak ada analitik pihak ketiga.
          </p>
          <p>
            Menghapus inbox dari daftar akan menghapus datanya di perangkat ini. Pesan di server
            penyedia email akan kedaluwarsa sendiri sesuai kebijakan mereka.
          </p>
        </Section>

        <Section icon={<GitCommitHorizontal size={15} strokeWidth={1.7} />} title="Riwayat versi">
          <ul className="space-y-3">
            {SITE.changelog.map((entry) => (
              <li key={entry.version}>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11.5px] text-white/70">v{entry.version}</span>
                  <span className="text-[11px] text-white/25">{entry.date}</span>
                </div>
                <ul className="mt-1.5 space-y-1">
                  {entry.notes.map((note) => (
                    <li key={note} className="flex gap-2 text-[12px] text-white/40">
                      <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-white/20" />
                      {note}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </Section>

        <AccountPanel />

        <section className="pt-1">
          <h2 className="mb-2.5 text-[13px] font-semibold tracking-tight text-white/80">Kirim masukan</h2>
          <FeedbackForm />
        </section>
      </div>

      <footer className="mt-8 flex items-center justify-between border-t border-hairline pt-4 pb-2 text-[11px] text-white/25">
        <span>
          {SITE.name} · v{SITE.version}
        </span>
        <span>Dibuat di Cloudflare Workers</span>
      </footer>
    </main>
  );
}
