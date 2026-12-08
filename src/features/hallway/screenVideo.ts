import type Phaser from 'phaser';
import type { Project } from '../../content/types';
import type { ProjectLink } from '../../shared/projectLinks';
import { youtubeEmbedUrl } from '../../shared/youtube';
import './screenVideo.css';

export interface ScreenVideo {
  remove: () => void;
}

/**
 * Plays a YouTube video on an in-game screen while zoomed in. A video can't be
 * drawn into the game canvas, so this is a page element laid exactly over the
 * screen's window, with the title and links on a strip along the bottom.
 * Kept in place if the window is resized.
 */
export function showScreenVideo(
  scene: Phaser.Scene,
  r: Phaser.Geom.Rectangle,
  videoId: string,
  project: Project,
  links: ProjectLink[],
  accent: string,
): ScreenVideo {
  const box = document.createElement('div');
  box.className = 'screen-video';
  box.style.setProperty('--accent', accent);

  const frame = document.createElement('iframe');
  frame.src = youtubeEmbedUrl(videoId);
  frame.title = `${project.title} video`;
  frame.allow = 'autoplay; encrypted-media; picture-in-picture';
  // The game keeps the keyboard: clicks on the video itself do nothing.
  frame.tabIndex = -1;
  box.append(frame);

  const strip = document.createElement('div');
  strip.className = 'screen-video-strip';
  const title = document.createElement('span');
  title.className = 'screen-video-title';
  title.textContent = project.title;
  strip.append(title);
  links.forEach((l, i) => {
    const a = document.createElement('a');
    a.href = l.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = `[${i + 1}] ${l.label}`;
    strip.append(a);
  });
  const hint = document.createElement('span');
  hint.className = 'screen-video-hint';
  hint.textContent = 'E or Esc to close';
  strip.append(hint);
  box.append(strip);
  document.body.append(box);

  const place = () => {
    const cam = scene.cameras.main;
    const canvas = scene.game.canvas;
    const bounds = canvas.getBoundingClientRect();
    const k = bounds.width / canvas.width;
    // Camera pivots on its top-left: canvas px = (world - scroll) * zoom.
    box.style.left = `${bounds.left + (r.x - cam.scrollX) * cam.zoom * k}px`;
    box.style.top = `${bounds.top + (r.y - cam.scrollY) * cam.zoom * k}px`;
    box.style.width = `${r.width * cam.zoom * k}px`;
    box.style.height = `${r.height * cam.zoom * k}px`;
  };
  place();
  window.addEventListener('resize', place);

  return {
    remove: () => {
      window.removeEventListener('resize', place);
      box.remove();
    },
  };
}
