import { logout, sameOrigin } from '../../_lib/auth';
import { error, json, type Env } from '../../_lib/env';

/** POST /api/auth/logout — ends the session and clears the cookie. */
export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!sameOrigin(request)) return error(403, 'Not allowed.');
  const cookie = await logout(request, env);
  return json({ ok: true }, { headers: { 'Set-Cookie': cookie, 'cache-control': 'no-store' } });
};
