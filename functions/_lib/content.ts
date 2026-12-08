import fallback from '../../src/content/content.json';
import type { PortfolioContent } from '../../src/content/types';
import type { Env } from './env';

/** Most recent saved versions kept for undo. */
const KEEP_REVISIONS = 50;

/** The saved content, or the content that ships with the site if nothing's been saved yet. */
export async function readContent(env: Env): Promise<{ content: PortfolioContent; updatedAt: string | null }> {
  const row = await env.DB.prepare('SELECT json, updated_at FROM content WHERE id = 1').first<{ json: string; updated_at: string }>();
  if (!row) return { content: fallback as PortfolioContent, updatedAt: null };
  return { content: JSON.parse(row.json) as PortfolioContent, updatedAt: row.updated_at };
}

/** Saves new content and keeps the old version as a revision. */
export async function writeContent(env: Env, content: PortfolioContent): Promise<string> {
  const now = new Date().toISOString();
  const current = await env.DB.prepare('SELECT json FROM content WHERE id = 1').first<{ json: string }>();
  const statements = [
    env.DB.prepare(
      'INSERT INTO content (id, json, updated_at) VALUES (1, ?1, ?2) ON CONFLICT(id) DO UPDATE SET json = ?1, updated_at = ?2',
    ).bind(JSON.stringify(content), now),
  ];
  if (current) {
    statements.push(env.DB.prepare('INSERT INTO revisions (json, created_at) VALUES (?1, ?2)').bind(current.json, now));
    statements.push(
      env.DB.prepare('DELETE FROM revisions WHERE id NOT IN (SELECT id FROM revisions ORDER BY id DESC LIMIT ?1)').bind(KEEP_REVISIONS),
    );
  }
  await env.DB.batch(statements);
  return now;
}
