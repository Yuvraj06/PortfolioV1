import type { Project } from '../content/types';

export interface ProjectLink {
  label: string;
  url: string;
}

/** A project's real links in display order ('#' and empty ones are left out). */
export function projectLinks(project: Project): ProjectLink[] {
  const real = (u?: string) => !!u && u !== '#';
  const out: ProjectLink[] = [];
  if (real(project.links.github)) out.push({ label: 'GitHub', url: project.links.github! });
  if (real(project.links.demo)) out.push({ label: 'Live demo', url: project.links.demo! });
  return out;
}
