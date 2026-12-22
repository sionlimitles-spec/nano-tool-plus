const PROVIDERS = {
  mailtm: {
    id: "mailtm",
    label: "Mail.tm",
    baseUrl: "https://api.mail.tm",
    kind: "wire",
  },
  mailgw: {
    id: "mailgw",
    label: "Mail.gw",
    baseUrl: "https://api.mail.gw",
    kind: "wire",
  },
  guerrilla: {
    id: "guerrilla",
    label: "Guerrilla Mail",
    baseUrl: "https://api.guerrillamail.com/ajax.php",
    kind: "guerrilla",
  },
} as const;

export type ProviderId = keyof typeof PROVIDERS;

export const PROVIDER_LIST = Object.values(PROVIDERS);

export function isProvider(value: string | null | undefined): value is ProviderId {
  return value === "mailtm" || value === "mailgw" || value === "guerrilla";
}

export function providerLabel(id: ProviderId): string {
  return PROVIDERS[id].label;
}

export type MailAddress = { address: string; name?: string };

export type MailDomain = {
  id: string;
  domain: string;
  isActive: boolean;
  isPrivate: boolean;
};

export type MailMessageSummary = {
  id: string;
  from: MailAddress;
  to: MailAddress[];
  subject: string;
  intro: string;
  seen: boolean;
  hasAttachments: boolean;
  size: number;
  createdAt: string;
  updatedAt: string;
};

export type MailMessage = MailMessageSummary & {
  text: string;
  html: string[];
  downloadUrl?: string;
};

export type Mailbox = {
  address: string;
  password: string;
  token: string;
  domain?: string;
};

export class TempMailError extends Error {
  status: number;
  provider: ProviderId;
  retryAfter?: number;

  constructor(message: string, status: number, provider: ProviderId, retryAfter?: number) {
    super(message);
    this.name = "TempMailError";
    this.status = status;
    this.provider = provider;
    this.retryAfter = retryAfter;
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function apiDetail(data: unknown, status: number): string {
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    for (const key of ["detail", "message", "hydra:description"]) {
      const value = record[key];
      if (typeof value === "string" && value.trim()) return value;
    }
  }
  return `HTTP ${status}`;
}

function mapMessage(detail: string, status: number): string {
  if (status === 401) return "Sesi email sudah kedaluwarsa.";
  if (status === 404) return "Alamat email atau pesan tidak ditemukan.";
  if (status === 422) return "Alamat email sudah dipakai atau formatnya tidak valid.";
  if (status === 429) return "Terlalu banyak permintaan. Coba lagi sebentar.";
  return detail;
}

/* ------------------------------------------------------------------ *
 * Provider berbasis API Mail.tm / Mail.gw (skema Hydra)
 * ------------------------------------------------------------------ */

type RequestOptions = {
  method?: "GET" | "POST" | "DELETE";
  body?: unknown;
  token?: string;
  timeoutMs?: number;
};

/**
 * Satu pintu ke provider wire. Base URL selalu dari daftar tetap, jadi route
 * handler tidak bisa dipakai untuk memanggil host sembarang (SSRF).
 */
async function request<T>(
  provider: ProviderId,
  path: string,
  { method = "GET", body, token, timeoutMs = 9000 }: RequestOptions = {},
): Promise<T> {
  const base = PROVIDERS[provider].baseUrl;
  const headers: Record<string, string> = { accept: "application/json" };
  if (body !== undefined) headers["content-type"] = "application/json";
  if (token) headers.authorization = `Bearer ${token}`;

  let lastError: TempMailError | null = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(`${base}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: controller.signal,
        cache: "no-store",
      });

      if (response.status === 429) {
        const retryAfter = Number(response.headers.get("retry-after") ?? "0") || 1;
        lastError = new TempMailError(
          `Batas permintaan ${PROVIDERS[provider].label} tercapai. Coba lagi dalam ${retryAfter} detik.`,
          429,
          provider,
          retryAfter,
        );
        if (attempt === 0) {
          await sleep(Math.min(retryAfter * 1000, 1500));
          continue;
        }
        throw lastError;
      }

      if (response.status === 204) return undefined as T;

      const text = await response.text();
      const data = text ? (JSON.parse(text) as unknown) : null;

      if (!response.ok) {
        throw new TempMailError(
          mapMessage(apiDetail(data, response.status), response.status),
          response.status,
          provider,
        );
      }

      return data as T;
    } catch (error) {
      if (error instanceof TempMailError) {
        lastError = error;
        if (attempt === 0 && (error.status === 502 || error.status === 504)) continue;
        throw error;
      }
      if (error instanceof Error && error.name === "AbortError") {
        lastError = new TempMailError(`${PROVIDERS[provider].label} tidak merespons.`, 504, provider);
        if (attempt === 0) continue;
        throw lastError;
      }
      lastError = new TempMailError(
        error instanceof Error ? error.message : "Gagal menghubungi penyedia email.",
        502,
        provider,
      );
      if (attempt === 0) continue;
      throw lastError;
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError ?? new TempMailError("Gagal menghubungi penyedia email.", 502, provider);
}

type Hydra<T> = { "hydra:member"?: T[]; member?: T[] } | T[];

function collection<T>(payload: Hydra<T>): T[] {
  if (Array.isArray(payload)) return payload;
  return payload["hydra:member"] ?? payload.member ?? [];
}

/* ------------------------------------------------------------------ *
 * Guerrilla Mail (tanpa API key, sesi berbasis sid_token)
 * ------------------------------------------------------------------ */

type GuerrillaOptions = {
  method?: "GET" | "POST";
  body?: Record<string, string | string[]>;
  timeoutMs?: number;
};

type GuerrillaRaw = {
  mail_id?: number | string;
  mail_from?: string;
  mail_subject?: string;
  mail_excerpt?: string;
  mail_body?: string;
  mail_timestamp?: number;
  mail_read?: number;
  content_type?: string;
  att?: number;
  size?: number;
};

async function guerrilla<T>(
  params: Record<string, string>,
  { method = "GET", body, timeoutMs = 9000 }: GuerrillaOptions = {},
): Promise<T> {
  const label = PROVIDERS.guerrilla.label;
  let lastError: TempMailError | null = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const url = new URL(PROVIDERS.guerrilla.baseUrl);
      for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);

      let payload: URLSearchParams | undefined;
      if (body) {
        payload = new URLSearchParams();
        for (const [key, value] of Object.entries(body)) {
          if (Array.isArray(value)) value.forEach((item) => payload?.append(key, item));
          else payload.append(key, value);
        }
      }

      const response = await fetch(url.toString(), {
        method,
        body: payload,
        signal: controller.signal,
        cache: "no-store",
        headers: {
          accept: "application/json",
          ...(payload ? { "content-type": "application/x-www-form-urlencoded" } : {}),
        },
      });

      const text = (await response.text()).trim();

      if (!response.ok) {
        throw new TempMailError(`${label} mengembalikan HTTP ${response.status}.`, 502, "guerrilla");
      }
      // Guerrilla membalas literal `false` saat permintaan ditolak.
      if (text === "false" || text === "null" || text === "") {
        throw new TempMailError("Permintaan ditolak oleh Guerrilla Mail.", 502, "guerrilla");
      }

      return JSON.parse(text) as T;
    } catch (error) {
      if (error instanceof TempMailError) {
        lastError = error;
        if (attempt === 0) continue;
        throw error;
      }
      if (error instanceof Error && error.name === "AbortError") {
        lastError = new TempMailError(`${label} tidak merespons.`, 504, "guerrilla");
        if (attempt === 0) continue;
        throw lastError;
      }
      lastError = new TempMailError(
        error instanceof Error ? error.message : `Gagal menghubungi ${label}.`,
        502,
        "guerrilla",
      );
      if (attempt === 0) continue;
      throw lastError;
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError ?? new TempMailError(`Gagal menghubungi ${label}.`, 502, "guerrilla");
}

function normalizeGuerrilla(raw: GuerrillaRaw): MailMessageSummary {
  const seconds = Number(raw.mail_timestamp ?? 0);
  const stamp = seconds > 0 ? new Date(seconds * 1000).toISOString() : new Date().toISOString();
  return {
    id: String(raw.mail_id ?? ""),
    from: { address: raw.mail_from || "tidak diketahui" },
    to: [],
    subject: raw.mail_subject || "(tanpa subjek)",
    intro: raw.mail_excerpt ?? "",
    seen: Number(raw.mail_read ?? 0) === 1,
    hasAttachments: Number(raw.att ?? 0) > 0,
    size: Number(raw.size ?? 0),
    createdAt: stamp,
    updatedAt: stamp,
  };
}

function decodeEntities(value: string): string {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;/gi, "'")
    .replace(/&amp;/gi, "&");
}

function stripHtml(value: string): string {
  return decodeEntities(
    value
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|tr|li|h[1-6])>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Body Guerrilla kadang sudah berisi tag walau content_type-nya `text`. */
function looksLikeHtml(value: string): boolean {
  return /<\/?(pre|div|p|table|br|span|a|img|html|body)\b/i.test(value);
}

/* ------------------------------------------------------------------ *
 * API publik yang dipakai route handler
 * ------------------------------------------------------------------ */

export async function listDomains(provider: ProviderId, timeoutMs = 9000): Promise<MailDomain[]> {
  if (provider === "guerrilla") return [];

  const data = await request<Hydra<MailDomain>>(provider, "/domains?page=1", { timeoutMs });
  return collection(data)
    .filter((domain) => domain.isActive && !domain.isPrivate)
    .map((domain) => ({
      id: domain.id,
      domain: domain.domain,
      isActive: domain.isActive,
      isPrivate: domain.isPrivate,
    }));
}

/** Buat inbox baru. Untuk Guerrilla cukup satu sesi; wire butuh akun + token. */
export async function createMailbox(
  provider: ProviderId,
  options: { localPart?: string; domain?: string } = {},
): Promise<Mailbox> {
  if (provider === "guerrilla") {
    const created = await guerrilla<{ email_addr?: string; sid_token?: string }>({
      f: "get_email_address",
      lang: "en",
    });

    if (!created.sid_token) {
      throw new TempMailError("Guerrilla Mail tidak memberi sesi.", 502, "guerrilla");
    }

    let address = created.email_addr ?? "";
    if (options.localPart) {
      const updated = await guerrilla<{
        email_addr?: string;
        alias_error?: string;
        auth?: { success?: boolean };
      }>({
        f: "set_email_user",
        email_user: options.localPart,
        lang: "en",
        sid_token: created.sid_token,
      });

      if (updated.alias_error) {
        throw new TempMailError(updated.alias_error, 422, "guerrilla");
      }
      if (updated.auth && updated.auth.success === false) {
        throw new TempMailError("Nama email tidak tersedia.", 422, "guerrilla");
      }
      if (updated.email_addr) address = updated.email_addr;
    }

    if (!address) {
      throw new TempMailError("Alamat Guerrilla Mail kosong.", 502, "guerrilla");
    }

    return {
      address,
      password: "",
      token: created.sid_token,
      domain: address.split("@")[1],
    };
  }

  const domains = await listDomains(provider);
  if (domains.length === 0) {
    throw new TempMailError("Penyedia sedang tidak membuka domain.", 503, provider);
  }

  const domain = domains.find((item) => item.domain === options.domain) ?? domains[0];
  const address = `${options.localPart}@${domain.domain}`;
  const password = randomPassword();

  await request<{ id: string; address: string }>(provider, "/accounts", {
    method: "POST",
    body: { address, password },
  });
  const { token } = await request<{ token: string; id: string }>(provider, "/token", {
    method: "POST",
    body: { address, password },
  });

  return { address, password, token, domain: domain.domain };
}

export async function createToken(provider: ProviderId, address: string, password: string): Promise<string> {
  if (provider === "guerrilla") {
    throw new TempMailError("Sesi Guerrilla Mail tidak bisa diperpanjang; buat alamat baru.", 400, provider);
  }
  const data = await request<{ token: string }>(provider, "/token", {
    method: "POST",
    body: { address, password },
  });
  return data.token;
}

export async function listMessages(provider: ProviderId, token: string): Promise<MailMessageSummary[]> {
  if (provider === "guerrilla") {
    const data = await guerrilla<{ list?: GuerrillaRaw[] }>({
      f: "get_email_list",
      offset: "0",
      lang: "en",
      sid_token: token,
    });
    return (data.list ?? [])
      .map(normalizeGuerrilla)
      .filter((item) => item.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  const data = await request<Hydra<MailMessageSummary>>(provider, "/messages?page=1", { token });
  return collection(data)
    .map((raw) => ({
      ...raw,
      from: raw.from ?? { address: "tidak diketahui" },
      to: raw.to ?? [],
      subject: raw.subject || "(tanpa subjek)",
      intro: raw.intro ?? "",
      seen: Boolean(raw.seen),
      hasAttachments: Boolean(raw.hasAttachments),
      size: raw.size ?? 0,
    }))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function getMessage(provider: ProviderId, token: string, id: string): Promise<MailMessage> {
  if (provider === "guerrilla") {
    const raw = await guerrilla<GuerrillaRaw>({
      f: "fetch_email",
      email_id: id,
      lang: "en",
      sid_token: token,
    });

    const body = raw.mail_body ?? "";
    const declaredHtml = (raw.content_type ?? "").toLowerCase() === "html";
    const isHtml = declaredHtml || looksLikeHtml(body);
    return {
      ...normalizeGuerrilla(raw),
      text: isHtml ? stripHtml(body) : decodeEntities(body),
      html: isHtml ? [body] : [],
      downloadUrl: undefined,
    };
  }

  const raw = await request<MailMessageSummary & { html?: string[]; text?: string; downloadUrl?: string }>(
    provider,
    `/messages/${encodeURIComponent(id)}`,
    { token },
  );

  return {
    ...raw,
    from: raw.from ?? { address: "tidak diketahui" },
    to: raw.to ?? [],
    subject: raw.subject || "(tanpa subjek)",
    intro: raw.intro ?? "",
    seen: Boolean(raw.seen),
    hasAttachments: Boolean(raw.hasAttachments),
    size: raw.size ?? 0,
    text: raw.text ?? "",
    html: Array.isArray(raw.html) ? raw.html : raw.html ? [raw.html] : [],
    downloadUrl: raw.downloadUrl,
  };
}

export async function deleteMessage(provider: ProviderId, token: string, id: string): Promise<void> {
  if (provider === "guerrilla") {
    await guerrilla<{ deleted_ids?: string[] }>(
      { f: "del_email", sid_token: token },
      { method: "POST", body: { "email_ids[]": id } },
    );
    return;
  }

  await request<void>(provider, `/messages/${encodeURIComponent(id)}`, { method: "DELETE", token });
}

/** Status ketersediaan tiap penyedia, dipakai halaman Temp Mail saat mulai. */
export async function providerStatus(
  provider: ProviderId,
  timeoutMs = 3500,
): Promise<{ id: ProviderId; label: string; available: boolean; domains: string[]; note?: string }> {
  if (provider === "guerrilla") {
    return { id: provider, label: PROVIDERS[provider].label, available: true, domains: [], note: "alamat otomatis" };
  }

  try {
    const domains = await listDomains(provider, timeoutMs);
    return {
      id: provider,
      label: PROVIDERS[provider].label,
      available: domains.length > 0,
      domains: domains.map((item) => item.domain),
      note: domains.length === 0 ? "tidak ada domain aktif" : undefined,
    };
  } catch {
    return {
      id: provider,
      label: PROVIDERS[provider].label,
      available: false,
      domains: [],
      note: "tidak merespons",
    };
  }
}

/** Panjang minimal password yang diterima provider wire. */
export function randomPassword(): string {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 24);
}

export function randomLocalPart(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}
