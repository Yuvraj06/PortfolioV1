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

export interface PortfolioContent {
  categories: Category[];
  about: AboutContent;
}
