/** Bindings and settings from wrangler.toml, plus secrets (and .dev.vars locally). */
export interface Env {
  DB: D1Database;
  MEDIA: R2Bucket;
  /** Secret: pbkdf2$<iterations>$<salt>$<hash>, made with `npm run admin:hash`. */
  ADMIN_PASSWORD_HASH: string;
}

export function json(data: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(data), {
    ...init,
    headers: { 'content-type': 'application/json; charset=utf-8', ...init.headers },
  });
}

export function error(status: number, message: string) {
  return json({ error: message }, { status });
}
