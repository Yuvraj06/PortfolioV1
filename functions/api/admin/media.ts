import { error, json, type Env } from '../../_lib/env';

/** What can be uploaded, and how big. Videos are YouTube links, not uploads. */
const ALLOWED: Record<string, { ext: string; maxMb: number }> = {
  'image/png': { ext: 'png', maxMb: 8 },
  'image/jpeg': { ext: 'jpg', maxMb: 8 },
  'image/webp': { ext: 'webp', maxMb: 8 },
  'image/gif': { ext: 'gif', maxMb: 8 },
  'application/pdf': { ext: 'pdf', maxMb: 15 },
};

/**
 * POST /api/admin/media — upload one file (form field "file"). Stored in R2
 * under a random name; returns the URL to use in content (/media/...).
 */
export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
  const form = await request.formData().catch(() => null);
  const file = form?.get('file');
  if (!file || typeof file === 'string') return error(400, 'No file was attached.');
  const kind = ALLOWED[file.type];
  if (!kind) return error(415, 'Only PNG, JPG, WebP, GIF images or PDF files.');
  if (file.size > kind.maxMb * 1024 * 1024) return error(413, `That file is over ${kind.maxMb} MB.`);

  const key = `${crypto.randomUUID()}.${kind.ext}`;
  await env.MEDIA.put(key, file.stream(), {
    httpMetadata: { contentType: file.type },
    customMetadata: { originalName: file.name.slice(0, 200) },
  });
  return json({ url: `/media/${key}` }, { status: 201 });
};
