import { validateContent } from '../../../src/content/validate';
import { readContent, writeContent } from '../../_lib/content';
import { error, json, type Env } from '../../_lib/env';

/** GET /api/admin/content — the current content, with when it was last saved. */
export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const { content, updatedAt } = await readContent(env);
  return json({ content, updatedAt });
};

/**
 * PUT /api/admin/content — replace all content. Checked first; on problems
 * nothing is saved and the problems come back as a list.
 * Sends `If-Match: <updatedAt it was based on>` to avoid overwriting a newer
 * save from another tab.
 */
export const onRequestPut: PagesFunction<Env> = async ({ env, request }) => {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return error(400, 'That was not valid JSON.');
  }
  const result = validateContent(body);
  if (!result.ok) return json({ error: 'Some fields need fixing.', problems: result.errors }, { status: 422 });

  const basedOn = request.headers.get('If-Match');
  const { updatedAt } = await readContent(env);
  if (basedOn && updatedAt && basedOn !== updatedAt) {
    return error(409, 'Someone saved a newer version (maybe in another tab). Reload to get it first.');
  }

  const savedAt = await writeContent(env, result.content);
  return json({ content: result.content, updatedAt: savedAt });
};
