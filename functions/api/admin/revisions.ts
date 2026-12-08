import { error, json, type Env } from '../../_lib/env';

/** GET /api/admin/revisions — earlier saved versions, newest first (id and time only). */
export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const { results } = await env.DB.prepare('SELECT id, created_at FROM revisions ORDER BY id DESC LIMIT 50').all<{
    id: number;
    created_at: string;
  }>();
  return json(results.map((r) => ({ id: r.id, savedAt: r.created_at })));
};

/** POST /api/admin/revisions?id=N — returns that version's content (the admin then saves it to restore). */
export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
  const id = Number(new URL(request.url).searchParams.get('id'));
  if (!Number.isInteger(id)) return error(400, 'Which version?');
  const row = await env.DB.prepare('SELECT json, created_at FROM revisions WHERE id = ?1').bind(id).first<{ json: string; created_at: string }>();
  if (!row) return error(404, 'That version no longer exists.');
  return json({ content: JSON.parse(row.json), savedAt: row.created_at });
};
