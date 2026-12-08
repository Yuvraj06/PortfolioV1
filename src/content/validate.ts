import type { Category, LiveProject, PortfolioContent, Project, ScreenFormat } from './types';

/**
 * Checks and cleans a content document (from the admin, or loaded from the
 * API). Used on both sides, so the site and the API agree on what's valid.
 * Returns the cleaned content, or a list of problems in plain words.
 */
export function validateContent(input: unknown): { ok: true; content: PortfolioContent } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const obj = (v: unknown, where: string): Record<string, unknown> => {
    if (v && typeof v === 'object' && !Array.isArray(v)) return v as Record<string, unknown>;
    errors.push(`${where} is missing`);
    return {};
  };
  const str = (v: unknown, where: string, { required = false, max = 2000 } = {}): string => {
    if (v === undefined || v === null || v === '') {
      if (required) errors.push(`${where} is required`);
      return '';
    }
    if (typeof v !== 'string') {
      errors.push(`${where} must be text`);
      return '';
    }
    if (v.length > max) errors.push(`${where} is too long (max ${max} characters)`);
    return v.trim();
  };
  const url = (v: unknown, where: string, required = false): string => {
    const s = str(v, where, { required, max: 1000 });
    if (s && !/^(https?:\/\/|mailto:|\/|art:|#$)/.test(s)) errors.push(`${where} must be a full link (https://...)`);
    return s;
  };
  const list = (v: unknown, where: string): unknown[] => {
    if (Array.isArray(v)) return v;
    errors.push(`${where} must be a list`);
    return [];
  };

  const root = obj(input, 'Content');
  const site = obj(root.site, 'Site links');
  const about = obj(root.about, 'About');
  const contact = obj(about.contact, 'Contact');

  const project = (p: unknown, where: string): Project => {
    const o = obj(p, where);
    const links = obj(o.links ?? {}, `${where} links`);
    const screen = o.screen === undefined ? undefined : String(o.screen);
    if (screen && !['title', 'image', 'video'].includes(screen)) errors.push(`${where} screen format is not one of title, image, video`);
    return {
      title: str(o.title, `${where} title`, { required: true, max: 120 }),
      description: str(o.description, `${where} description`, { max: 1200 }),
      techStack: list(o.techStack ?? [], `${where} tech`).map((t, i) => str(t, `${where} tech ${i + 1}`, { max: 40 })).filter(Boolean),
      links: { github: url(links.github, `${where} GitHub link`) || undefined, demo: url(links.demo, `${where} demo link`) || undefined },
      image: url(o.image, `${where} image`) || undefined,
      video: url(o.video, `${where} video`) || undefined,
      screen: (screen as ScreenFormat) || undefined,
    };
  };

  const categories: Category[] = list(root.categories, 'Categories').map((c, i) => {
    const o = obj(c, `Category ${i + 1}`);
    const id = str(o.id, `Category ${i + 1} id`, { required: true, max: 40 });
    return {
      id,
      pipeId: str(o.pipeId, `Category ${i + 1} pipe id`, { max: 40 }) || id,
      title: str(o.title, `Category ${i + 1} title`, { required: true, max: 60 }),
      theme: str(o.theme, `Category ${i + 1} theme`, { max: 20 }) || undefined,
      projects: list(o.projects, `Category ${i + 1} projects`).map((p, j) => project(p, `${o.title || `Category ${i + 1}`}, project ${j + 1}`)),
    };
  });

  const live: LiveProject[] = list(root.live ?? [], 'Live projects').map((p, i) => {
    const o = obj(p, `Live project ${i + 1}`);
    return {
      title: str(o.title, `Live project ${i + 1} title`, { required: true, max: 120 }),
      url: url(o.url, `Live project ${i + 1} link`, true),
      image: url(o.image, `Live project ${i + 1} image`) || undefined,
    };
  });

  const content: PortfolioContent = {
    site: { portfolio: url(site.portfolio, 'Portfolio link') || '/mobile', liveProjects: url(site.liveProjects, 'Live projects link') || '/live' },
    about: {
      name: str(about.name, 'Name', { required: true, max: 80 }),
      bio: str(about.bio, 'Bio', { max: 1500 }),
      contact: {
        email: str(contact.email, 'Email', { max: 200 }),
        linkedin: url(contact.linkedin, 'LinkedIn link'),
        resume: url(contact.resume, 'Resume link'),
      },
    },
    categories,
    live,
  };
  return errors.length ? { ok: false, errors } : { ok: true, content };
}
