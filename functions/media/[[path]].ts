import type { Env } from '../_lib/env';

/**
 * GET /media/<key> — an uploaded file from R2. Names are random and never
 * reused, so they can be cached for a year.
 */
export const onRequestGet: PagesFunction<Env> = async ({ env, params }) => {
  const key = Array.isArray(params.path) ? params.path.join('/') : String(params.path ?? '');
  if (!/^[\w-]+\.(png|jpg|webp|gif|pdf)$/.test(key)) return new Response('Not found', { status: 404 });
  const object = await env.MEDIA.get(key);
  if (!object) return new Response('Not found', { status: 404 });
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('etag', object.httpEtag);
  headers.set('cache-control', 'public, max-age=31536000, immutable');
  headers.set('x-content-type-options', 'nosniff');
  return new Response(object.body, { headers });
};
