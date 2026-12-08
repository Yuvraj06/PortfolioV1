import { adminEmail } from '../../_lib/auth';
import { error, type Env } from '../../_lib/env';

/** Every /api/admin request must come from the admin (see _lib/auth.ts). */
export const onRequest: PagesFunction<Env> = async ({ request, env, next, data }) => {
  const email = await adminEmail(request, env);
  if (!email) return error(401, 'Not signed in as the admin.');
  (data as { email?: string }).email = email;
  const res = await next();
  // Admin responses are personal: never cache them anywhere.
  const out = new Response(res.body, res);
  out.headers.set('cache-control', 'no-store');
  return out;
};
