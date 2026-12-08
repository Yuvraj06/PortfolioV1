export interface ProjectLinks {
  github?: string;
  demo?: string;
}

export interface Project {
  title: string;
  description: string;
  techStack: string[];
  links: ProjectLinks;
  image?: string;
}

export interface Category {
  id: string;
  pipeId: string;
  title: string;
  /** Look of this category's hallway: 'workshop' | 'server' | 'arcade'. */
  theme?: string;
  projects: Project[];
}

export interface AboutContact {
  email: string;
  linkedin: string;
  resume: string;
}

export interface AboutContent {
  bio: string;
  contact: AboutContact;
}

/** Other sites the title screen links to. */
export interface SiteLinks {
  /** The regular (non-game) portfolio. */
  portfolio: string;
  /** Projects that are live online. */
  liveProjects: string;
}

export interface PortfolioContent {
  site: SiteLinks;
  categories: Category[];
  about: AboutContent;
}
