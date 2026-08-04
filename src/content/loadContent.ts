import rawContent from './content.json';
import type { Category, PortfolioContent } from './types';

export const content = rawContent as PortfolioContent;

export function getCategoryByPipeId(pipeId: string): Category | undefined {
  return content.categories.find((c) => c.pipeId === pipeId);
}

export function getCategoryById(id: string): Category | undefined {
  return content.categories.find((c) => c.id === id);
}
