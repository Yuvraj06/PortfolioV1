import type { Project, ScreenFormat } from '../content/types';
import { resolveImage } from './art';
import { youtubeId } from './youtube';

/**
 * What a project's screen shows before you zoom in. Set per project in the
 * admin; if not set: the video if there's only a video, else the picture if
 * there is one, else the title card.
 */
export function screenFormat(project: Project): ScreenFormat {
  if (project.screen) return project.screen;
  if (project.video && !project.image) return 'video';
  return project.image ? 'image' : 'title';
}

/** The picture on a project's screen: its image (or art), or the video's YouTube thumbnail. Null = title card. */
export function screenPicture(project: Project): string | null {
  const format = screenFormat(project);
  if (format === 'video') {
    const id = youtubeId(project.video);
    if (id) return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  }
  if (format === 'title') return null;
  return resolveImage(project.image);
}
