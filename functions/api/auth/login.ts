import { login, sameOrigin } from '../../_lib/auth';
import { error, json, type Env } from '../../_lib/env';

/** POST /api/auth/login { password } — signs in; sets the session cookie. */
export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!sameOrigin(request)) return error(403, 'Not allowed.');
  let password = '';
  try {
    const body = (await request.json()) as { password?: unknown };
    password = typeof body.password === 'string' ? body.password.slice(0, 200) : '';
  } catch {
    return error(400, 'Bad request.');
  }
  if (!password) return error(400, 'Enter the password.');

  const result = await login(request, env, password);
  if (!result.ok) {
    return json(
      { error: result.message },
      { status: result.status, headers: result.retryAfterSec ? { 'Retry-After': String(result.retryAfterSec) } : {} },
    );
  }
  return json({ ok: true }, { headers: { 'Set-Cookie': result.cookie, 'cache-control': 'no-store' } });
};
