export type ProviderId = "mailtm" | "mailgw" | "guerrilla";

export type ProviderInfo = {
  id: ProviderId;
  label: string;
  available: boolean;
  domains: string[];
  note?: string;
};

export type Inbox = {
  id: string;
  address: string;
  password: string;
  provider: ProviderId;
  token: string;
  createdAt: string;
  domain?: string;
};

export type Domain = {
  id: string;
  domain: string;
  isActive: boolean;
  isPrivate: boolean;
};

export type MessageSummary = {
  id: string;
  from: { address: string; name?: string };
  to: Array<{ address: string; name?: string }>;
  subject: string;
  intro: string;
  seen: boolean;
  hasAttachments: boolean;
  size: number;
  createdAt: string;
  updatedAt: string;
};

export type MessageDetail = MessageSummary & {
  text: string;
  html: string[];
  downloadUrl?: string;
};

export class ApiError extends Error {
  status: number;
  retryAfter?: number;

  constructor(message: string, status: number, retryAfter?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

export const PROVIDERS: Array<{ id: ProviderId; label: string }> = [
  { id: "mailtm", label: "Mail.tm" },
  { id: "mailgw", label: "Mail.gw" },
  { id: "guerrilla", label: "Guerrilla Mail" },
];

export function providerLabel(id: ProviderId): string {
  return PROVIDERS.find((item) => item.id === id)?.label ?? id;
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      cache: "no-store",
      headers: {
        ...(init?.body ? { "content-type": "application/json" } : {}),
        ...init?.headers,
      },
    });
  } catch {
    throw new ApiError("Tidak bisa menghubungi server. Periksa koneksi.", 0);
  }

  const text = await response.text();
  const payload = text ? (JSON.parse(text) as unknown) : null;

  if (!response.ok) {
    const body = payload as { error?: string } | null;
    const retry = Number(response.headers.get("retry-after") ?? "0") || undefined;
    throw new ApiError(body?.error ?? `Permintaan gagal (${response.status}).`, response.status, retry);
  }

  return payload as T;
}

export async function fetchDomains(provider: ProviderId): Promise<Domain[]> {
  const data = await call<{ domains: Domain[] }>(`/api/tempmail/domains?provider=${provider}`);
  return data.domains ?? [];
}

/** Daftar penyedia beserta ketersediaannya saat ini. */
export async function fetchProviders(): Promise<ProviderInfo[]> {
  const data = await call<{ providers: ProviderInfo[] }>("/api/tempmail/providers");
  return data.providers ?? [];
}

export async function createInbox(input: {
  provider: ProviderId;
  domain?: string;
  localPart?: string;
}): Promise<Inbox> {
  const data = await call<{
    inbox: Omit<Inbox, "id">;
  }>("/api/tempmail/accounts", {
    method: "POST",
    body: JSON.stringify(input),
  });

  return {
    ...data.inbox,
    id: `${data.inbox.address}:${Date.now().toString(36)}`,
  };
}

export async function renewSession(inbox: Inbox): Promise<string> {
  if (inbox.provider === "guerrilla" || !inbox.password) {
    throw new ApiError("Sesi berakhir. Buat alamat baru.", 401);
  }

  const data = await call<{ token: string }>("/api/tempmail/token", {
    method: "POST",
    body: JSON.stringify({
      provider: inbox.provider,
      address: inbox.address,
      password: inbox.password,
    }),
  });
  return data.token;
}

export async function fetchMessages(inbox: Inbox): Promise<MessageSummary[]> {
  const data = await call<{ messages: MessageSummary[] }>(
    `/api/tempmail/messages?provider=${inbox.provider}`,
    { headers: { authorization: `Bearer ${inbox.token}` } },
  );
  return data.messages ?? [];
}

export async function fetchMessage(inbox: Inbox, id: string): Promise<MessageDetail> {
  const data = await call<{ message: MessageDetail }>(
    `/api/tempmail/messages/${encodeURIComponent(id)}?provider=${inbox.provider}`,
    { headers: { authorization: `Bearer ${inbox.token}` } },
  );
  return data.message;
}

export async function removeMessage(inbox: Inbox, id: string): Promise<void> {
  await call<{ deleted: boolean }>(
    `/api/tempmail/messages/${encodeURIComponent(id)}?provider=${inbox.provider}`,
    { method: "DELETE", headers: { authorization: `Bearer ${inbox.token}` } },
  );
}
