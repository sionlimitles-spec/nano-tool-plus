"use client";

import { useEffect, useState } from "react";
import { History } from "lucide-react";
import { ACTIVE_TOOLS, DOWNLOADER_TOOLS, type Tool } from "@/lib/site";
import { ToolCard } from "@/components/tool-card";
import { readRecent } from "@/lib/recent";

const ALL: Tool[] = [...ACTIVE_TOOLS, ...DOWNLOADER_TOOLS];

export function RecentTools() {
  const [tools, setTools] = useState<Tool[] | null>(null);

  useEffect(() => {
    const slugs = readRecent();
    setTools(
      slugs
        .map((slug) => ALL.find((tool) => tool.slug === slug && tool.status === "active"))
        .filter((tool): tool is Tool => Boolean(tool)),
    );
  }, []);

  if (tools === null) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[0, 1].map((key) => (
          <div key={key} className="h-[124px] animate-pulse rounded-2xl border border-hairline bg-card/60" />
        ))}
      </div>
    );
  }

  if (tools.length === 0) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-dashed border-hairline bg-white/[0.015] px-4 py-5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-hairline bg-white/[0.03] text-white/40">
          <History size={16} strokeWidth={1.6} />
        </span>
        <div>
          <p className="text-[13px] font-medium text-white/70">Belum ada riwayat</p>
          <p className="text-[12px] text-white/35">Tool yang kamu buka akan muncul di sini.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {tools.map((tool) => (
        <ToolCard key={tool.slug} tool={tool} />
      ))}
    </div>
  );
}
