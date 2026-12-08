import { readContent } from '../_lib/content';
import { json, type Env } from '../_lib/env';

/**
 * GET /api/content — everything the site shows. Public.
 * Browsers re-check on every load (cheap: a 304 when nothing changed), so
 * admin edits show up on the next page load.
 */
export const onRequestGet: PagesFunction<Env> = async ({ env, request }) => {
  const { content, updatedAt } = await readContent(env);
  const etag = `"${updatedAt ?? 'default'}"`;
  if (request.headers.get('If-None-Match') === etag) return new Response(null, { status: 304, headers: { etag } });
  return json(content, { headers: { etag, 'cache-control': 'public, max-age=0, must-revalidate' } });
};
