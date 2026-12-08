import type { Env } from './env';

/**
 * Admin sign-in with one password.
 *
 * - The password is never stored: only a salted PBKDF2-SHA256 hash, kept as
 *   the ADMIN_PASSWORD_HASH secret (made with `npm run admin:hash`). Nothing
 *   about it is ever sent to the browser.
 * - A correct password creates a random session; the browser gets it in an
 *   HttpOnly, Secure, SameSite=Strict cookie (scripts can't read it). Only a
 *   hash of the session token is stored.
 * - Brute force: per IP, MAX_PER_IP wrong tries per IP_WINDOW locks that IP out;
 *   across all IPs, MAX_GLOBAL per GLOBAL_WINDOW pauses sign-in entirely. Every
 *   wrong try is also slowed down.
 */
export const SESSION_COOKIE = 'admin_session';
const SESSION_MS = 12 * 60 * 60 * 1000;
const MAX_PER_IP = 5;
const IP_WINDOW_MS = 15 * 60 * 1000;
const MAX_GLOBAL = 30;
const GLOBAL_WINDOW_MS = 60 * 60 * 1000;
const FAIL_DELAY_MS = 800;

export type LoginResult =
  | { ok: true; cookie: string }
  | { ok: false; status: 401 | 429 | 500; message: string; retryAfterSec?: number };

export async function login(request: Request, env: Env, password: string): Promise<LoginResult> {
  if (!env.ADMIN_PASSWORD_HASH) return { ok: false, status: 500, message: 'Sign-in is not set up yet.' };
  const ip = request.headers.get('CF-Connecting-IP') ?? 'local';
  const now = Date.now();

  const ipFails = await env.DB.prepare('SELECT COUNT(*) AS n, MIN(at) AS first FROM login_failures WHERE ip = ?1 AND at > ?2')
    .bind(ip, now - IP_WINDOW_MS)
    .first<{ n: number; first: number | null }>();
  if (ipFails && ipFails.n >= MAX_PER_IP) {
    const retry = Math.ceil(((ipFails.first ?? now) + IP_WINDOW_MS - now) / 1000);
    return { ok: false, status: 429, message: `Too many wrong tries. Try again in ${Math.ceil(retry / 60)} minutes.`, retryAfterSec: retry };
  }
  const allFails = await env.DB.prepare('SELECT COUNT(*) AS n FROM login_failures WHERE at > ?1')
    .bind(now - GLOBAL_WINDOW_MS)
    .first<{ n: number }>();
  if (allFails && allFails.n >= MAX_GLOBAL) {
    return { ok: false, status: 429, message: 'Sign-in is paused for a while after too many wrong tries.', retryAfterSec: 3600 };
  }

  if (!(await passwordMatches(password, env.ADMIN_PASSWORD_HASH))) {
    await env.DB.prepare('INSERT INTO login_failures (ip, at) VALUES (?1, ?2)').bind(ip, now).run();
    await new Promise((r) => setTimeout(r, FAIL_DELAY_MS));
    return { ok: false, status: 401, message: 'Wrong password.' };
  }

  const token = base64url(crypto.getRandomValues(new Uint8Array(32)));
  await env.DB.batch([
    env.DB.prepare('INSERT INTO sessions (token_hash, created_at, expires_at) VALUES (?1, ?2, ?3)').bind(await sha256(token), now, now + SESSION_MS),
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?1').bind(now),
    env.DB.prepare('DELETE FROM login_failures WHERE ip = ?1 OR at < ?2').bind(ip, now - GLOBAL_WINDOW_MS),
  ]);
  return { ok: true, cookie: sessionCookie(request, token, SESSION_MS / 1000) };
}

/** True if the request carries a live admin session. */
export async function isAdmin(request: Request, env: Env): Promise<boolean> {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token) return false;
  const row = await env.DB.prepare('SELECT expires_at FROM sessions WHERE token_hash = ?1')
    .bind(await sha256(token))
    .first<{ expires_at: number }>();
  return !!row && row.expires_at > Date.now();
}

export async function logout(request: Request, env: Env): Promise<string> {
  const token = readCookie(request, SESSION_COOKIE);
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?1').bind(await sha256(token)).run();
  return sessionCookie(request, '', 0);
}

/**
 * Changes must come from this site's own pages: blocks other websites from
 * making a signed-in browser send requests (on top of SameSite=Strict).
 */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('Origin');
  return !!origin && origin === new URL(request.url).origin;
}

async function passwordMatches(password: string, stored: string): Promise<boolean> {
  const [scheme, iter, saltB64, hashB64] = stored.split('$');
  if (scheme !== 'pbkdf2' || !iter || !saltB64 || !hashB64) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64url(saltB64), iterations: Number(iter) },
    key,
    256,
  );
  const expected = fromBase64url(hashB64);
  const actual = new Uint8Array(bits);
  if (actual.length !== expected.length) return false;
  // Same time whether the guess is close or not.
  return crypto.subtle.timingSafeEqual(actual, expected);
}

function sessionCookie(request: Request, value: string, maxAgeSec: number) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${SESSION_COOKIE}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAgeSec}${secure}`;
}

function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get('Cookie') ?? '';
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=') || null;
  }
  return null;
}

async function sha256(text: string) {
  return base64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))));
}

function base64url(bytes: Uint8Array) {
  let s = '';
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64url(s: string) {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=');
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}
