import type { PlatformId } from "./platforms";
import type { DownloadResult } from "./types";

export type CapabilityPlatform = {
  id: PlatformId;
  label: string;
  level: "full" | "preview";
  cobalt: boolean;
  note: string;
};

export type Capabilities = {
  cobalt: boolean;
  platforms: CapabilityPlatform[];
};

export class DownloadClientError extends Error {
  code: string;
  hint?: string;

  constructor(message: string, code = "internal", hint?: string) {
    super(message);
    this.name = "DownloadClientError";
    this.code = code;
    this.hint = hint;
  }
}

async function readError(response: Response): Promise<DownloadClientError> {
  try {
    const data = (await response.json()) as { error?: string; code?: string; hint?: string };
    return new DownloadClientError(
      data.error || `Permintaan gagal (HTTP ${response.status}).`,
      data.code || "internal",
      data.hint,
    );
  } catch {
    return new DownloadClientError(`Permintaan gagal (HTTP ${response.status}).`, "internal");
  }
}

export async function fetchCapabilities(): Promise<Capabilities> {
  const response = await fetch("/api/downloader", { cache: "no-store" });
  if (!response.ok) throw await readError(response);
  return (await response.json()) as Capabilities;
}

export async function resolveMedia(
  url: string,
  platform?: PlatformId | null,
): Promise<DownloadResult> {
  const response = await fetch("/api/downloader", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ url, platform: platform ?? undefined }),
  });

  if (!response.ok) throw await readError(response);

  const data = (await response.json()) as { result?: DownloadResult };
  if (!data.result) throw new DownloadClientError("Jawaban server kosong.", "internal");
  return data.result;
}
