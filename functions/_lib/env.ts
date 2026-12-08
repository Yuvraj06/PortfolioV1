/** Bindings and settings from wrangler.toml (and .dev.vars locally). */
export interface Env {
  DB: D1Database;
  MEDIA: R2Bucket;
  ADMIN_EMAIL: string;
  /** e.g. "yourteam.cloudflareaccess.com" */
  ACCESS_TEAM_DOMAIN: string;
  /** The Access application's audience tag. */
  ACCESS_AUD: string;
  /** "1" only in local .dev.vars: skips the Access check. */
  DEV_ADMIN_BYPASS?: string;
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
