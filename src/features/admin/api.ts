import type { PortfolioContent } from '../../content/types';

export class ApiError extends Error {
  status: number;
  problems: string[];
  constructor(status: number, message: string, problems: string[] = []) {
    super(message);
    this.status = status;
    this.problems = problems;
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, { credentials: 'same-origin', ...init });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.");
  }
  const type = res.headers.get('content-type') ?? '';
  const body = type.includes('application/json') ? await res.json() : null;
  if (!res.ok) {
    const message =
      body?.error ??
      (res.status === 401 ? 'Not signed in.' : !type.includes('application/json') ? 'The admin API is not running.' : `Something went wrong (${res.status}).`);
    throw new ApiError(res.status, message, body?.problems ?? []);
  }
  if (!body) throw new ApiError(res.status, 'The admin API is not running.');
  return body as T;
}

export interface Loaded {
  content: PortfolioContent;
  /** When it was last saved (null if never). Sent back on save to catch conflicts. */
  updatedAt: string | null;
}

export const api = {
  login: (password: string) =>
    call<{ ok: true }>('/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ password }),
    }),

  logout: () => call<{ ok: true }>('/api/auth/logout', { method: 'POST' }),

  load: () => call<Loaded>('/api/admin/content'),

  save: (content: PortfolioContent, basedOn: string | null) =>
    call<Loaded>('/api/admin/content', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', ...(basedOn ? { 'If-Match': basedOn } : {}) },
      body: JSON.stringify(content),
    }),

  revisions: () => call<{ id: number; savedAt: string }[]>('/api/admin/revisions'),

  revision: (id: number) => call<{ content: PortfolioContent; savedAt: string }>(`/api/admin/revisions?id=${id}`, { method: 'POST' }),

  upload: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return call<{ url: string }>('/api/admin/media', { method: 'POST', body: form });
  },
};
