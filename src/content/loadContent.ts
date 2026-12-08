import fallback from './content.json';
import type { Category, PortfolioContent } from './types';
import { validateContent } from './validate';

/**
 * The site's content. Starts as the copy bundled with the site, then
 * loadContent() replaces it with the latest from the API (what the admin
 * saved). Everything reads this object after that.
 */
export const content: PortfolioContent = structuredClone(fallback) as PortfolioContent;

/**
 * Fetches the latest content. Never throws and never waits more than a few
 * seconds: if the API is down or slow, the bundled copy is used.
 */
export async function loadContent() {
  try {
    const res = await fetch('/api/content', { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(3000) });
    if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) return;
    const result = validateContent(await res.json());
    if (result.ok) Object.assign(content, result.content);
  } catch {
    // Offline, blocked or slow: keep the bundled content.
  }
}

export function getCategoryByPipeId(pipeId: string): Category | undefined {
  return content.categories.find((c) => c.pipeId === pipeId);
}

export function getCategoryById(id: string): Category | undefined {
  return content.categories.find((c) => c.id === id);
}
