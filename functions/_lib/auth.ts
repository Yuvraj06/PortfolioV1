import type { Env } from './env';

/**
 * Checks that a request comes from the admin, signed in through Cloudflare
 * Access. Access sits in front of /admin and /api/admin and adds a signed
 * token (Cf-Access-Jwt-Assertion); we verify its signature against Access's
 * public keys, its audience, its expiry, and that the email is the admin's.
 * Returns the admin's email, or null.
 */
export async function adminEmail(request: Request, env: Env): Promise<string | null> {
  if (env.DEV_ADMIN_BYPASS === '1' && isLocal(request)) return env.ADMIN_EMAIL;
  if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) return null;

  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!token) return null;
  const [headB64, bodyB64, sigB64] = token.split('.');
  if (!headB64 || !bodyB64 || !sigB64) return null;

  try {
    const header = JSON.parse(decode(headB64)) as { kid?: string; alg?: string };
    if (header.alg !== 'RS256' || !header.kid) return null;
    const key = await publicKey(env.ACCESS_TEAM_DOMAIN, header.kid);
    if (!key) return null;

    const valid = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      key,
      bytes(sigB64),
      new TextEncoder().encode(`${headB64}.${bodyB64}`),
    );
    if (!valid) return null;

    const claims = JSON.parse(decode(bodyB64)) as { aud?: string | string[]; exp?: number; email?: string; iss?: string };
    const auds = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (!auds.includes(env.ACCESS_AUD)) return null;
    if (!claims.exp || claims.exp * 1000 < Date.now()) return null;
    if (claims.iss !== `https://${env.ACCESS_TEAM_DOMAIN}`) return null;
    if (!claims.email || claims.email.toLowerCase() !== env.ADMIN_EMAIL.toLowerCase()) return null;
    return claims.email;
  } catch {
    return null;
  }
}

/** The dev bypass only ever works on localhost, even if the variable leaks into a deploy. */
function isLocal(request: Request) {
  const host = new URL(request.url).hostname;
  return host === 'localhost' || host === '127.0.0.1';
}

let cachedKeys: { at: number; keys: JsonWebKey[] } | null = null;

async function publicKey(team: string, kid: string): Promise<CryptoKey | null> {
  if (!cachedKeys || Date.now() - cachedKeys.at > 10 * 60_000) {
    const res = await fetch(`https://${team}/cdn-cgi/access/certs`);
    if (!res.ok) return null;
    const body = (await res.json()) as { keys: JsonWebKey[] };
    cachedKeys = { at: Date.now(), keys: body.keys };
  }
  const jwk = cachedKeys.keys.find((k) => (k as JsonWebKey & { kid?: string }).kid === kid);
  if (!jwk) return null;
  return crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
}

function bytes(b64url: string) {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(b64url.length / 4) * 4, '=');
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

function decode(b64url: string) {
  return new TextDecoder().decode(bytes(b64url));
}
