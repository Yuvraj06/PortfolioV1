export interface ProjectLinks {
  github?: string;
  demo?: string;
}

export interface Project {
  title: string;
  description: string;
  techStack: string[];
  links: ProjectLinks;
  /** Screenshot URL, or a built-in picture as 'art:<key>' (see src/shared/art.ts). */
  image?: string;
  /** YouTube link. */
  video?: string;
  /**
   * What this project's in-game screen shows before you zoom in. Defaults to
   * the picture if there is one, otherwise the title card.
   */
  screen?: ScreenFormat;
}

export type ScreenFormat = 'title' | 'image' | 'video';

/** A project that's online, shown as a card on /live. */
export interface LiveProject {
  title: string;
  url: string;
  /** Screenshot URL or 'art:<key>'. With neither, the card shows the title on a rune stone. */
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
  name: string;
  bio: string;
  contact: AboutContact;
}

/** Other sites the title screen links to. */
export interface SiteLinks {
  /** The regular (non-game) portfolio: /mobile, which works on any screen. */
  portfolio: string;
  /** Projects that are live online: /live. */
  liveProjects: string;
}

export interface PortfolioContent {
  site: SiteLinks;
  categories: Category[];
  about: AboutContent;
  live: LiveProject[];
}
