import { isAdmin, sameOrigin } from '../../_lib/auth';
import { error, type Env } from '../../_lib/env';

/** Every /api/admin request needs a signed-in session; changes must come from this site. */
export const onRequest: PagesFunction<Env> = async ({ request, env, next }) => {
  if (!(await isAdmin(request, env))) return error(401, 'Not signed in.');
  if (request.method !== 'GET' && !sameOrigin(request)) return error(403, 'Not allowed.');
  const res = await next();
  // Admin responses are personal: never cache them anywhere.
  const out = new Response(res.body, res);
  out.headers.set('cache-control', 'no-store');
  return out;
};
