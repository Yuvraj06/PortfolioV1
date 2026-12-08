import Phaser from 'phaser';
import type { Project } from '../../content/types';
import { screenFormat, screenPicture } from '../../shared/screen';
import { Depth } from '../../shared/layout';
import { FONT_BODY, FONT_TITLE } from '../../shared/fonts';
import { solidRect } from '../../shared/solid';
import { SpriteKey } from '../../shared/sprites';
import type { HallwayTheme } from '../../shared/themes';
import { projectLinks, type ProjectLink } from '../../shared/projectLinks';
import { youtubeId } from '../../shared/youtube';
import { showScreenVideo, type ScreenVideo } from './screenVideo';

export interface ProjectScreen {
  /** Real links only ('#' and empty ones are left out), in the order they're numbered. */
  links: ProjectLink[];
  /** Swap the screen to the project's details (title, description, tech, links). */
  showDetails: () => void;
  /** Back to the preview (image, or title card with a blinking cursor). */
  showPreview: () => void;
}

/**
 * Text on the screen is tiny in world pixels (the window is ~140 x 55) and
 * only read while the camera is zoomed in ~4.5x, so it's rendered at a high
 * resolution to stay sharp.
 */
const TEXT_RES = 8;
const PAD = 4;

export function imageKey(url: string) {
  return `project-img:${url}`;
}

/** Builds the screen inside an exhibit's window: preview now, details on demand. */
export function buildProjectScreen(
  scene: Phaser.Scene,
  theme: HallwayTheme,
  project: Project,
  r: Phaser.Geom.Rectangle,
): ProjectScreen {
  const d = Depth.exhibit + 0.5;
  solidRect(scene, r.x, r.y, r.width, r.height, theme.screenBg).setDepth(d);
  const preview = drawPreview(scene, theme, project, r, d);
  const links = projectLinks(project);
  let details: Phaser.GameObjects.GameObject[] | null = null;
  let video: ScreenVideo | null = null;
  const videoId = screenFormat(project) === 'video' ? youtubeId(project.video) : null;

  const setVisible = (objs: Phaser.GameObjects.GameObject[], on: boolean) =>
    objs.forEach((o) => (o as unknown as Phaser.GameObjects.Components.Visible).setVisible(on));

  return {
    links,
    showDetails: () => {
      // Video screens play the video (muted, looping) with the details on a
      // strip along the bottom; the others swap to the details text.
      if (videoId) {
        video = showScreenVideo(scene, r, videoId, project, links, theme.accent);
        return;
      }
      details ??= drawDetails(scene, theme, project, links, r, d);
      setVisible(preview, false);
      setVisible(details, true);
    },
    showPreview: () => {
      video?.remove();
      video = null;
      if (details) setVisible(details, false);
      setVisible(preview, true);
    },
  };
}

function drawPreview(
  scene: Phaser.Scene,
  theme: HallwayTheme,
  project: Project,
  r: Phaser.Geom.Rectangle,
  d: number,
): Phaser.GameObjects.GameObject[] {
  const picture = screenPicture(project);
  if (picture && scene.textures.exists(imageKey(picture))) {
    // Fill the window, cropping whatever doesn't fit (like CSS object-fit: cover).
    const img = scene.add.image(r.centerX, r.centerY, imageKey(picture)).setDepth(d);
    const scale = Math.max(r.width / img.width, r.height / img.height);
    const cw = r.width / scale;
    const ch = r.height / scale;
    // Crop a little low (props and subjects usually sit in the lower part of a
    // picture), then shift the image so the cropped part sits in the window.
    const cropY = (img.height - ch) * 0.7;
    img.setCrop((img.width - cw) / 2, cropY, cw, ch).setScale(scale);
    img.y = r.centerY - (cropY + ch / 2 - img.height / 2) * scale;
    const out: Phaser.GameObjects.GameObject[] = [img];
    if (screenFormat(project) === 'video') out.push(...playBadge(scene, r, d));
    return out;
  }
  const text = scene.add
    .text(r.x + 6, r.y + 6, project.title, {
      fontFamily: FONT_TITLE,
      fontSize: '12px',
      fontStyle: 'bold',
      color: theme.accent,
      wordWrap: { width: r.width - 12 },
      lineSpacing: 1,
    })
    .setResolution(4)
    .setDepth(d);
  const cursor = solidRect(
    scene,
    r.x + 6,
    Math.min(r.bottom - 10, text.y + text.height + 3),
    6,
    8,
    Phaser.Display.Color.HexStringToColor(theme.accent).color,
  ).setDepth(d);
  scene.tweens.add({ targets: cursor, alpha: 0, duration: 500, yoyo: true, repeat: -1, hold: 200 });
  return [text, cursor];
}

/**
 * Title, description, tech and numbered links, laid out top-down inside the
 * window. If it doesn't fit, everything shrinks a step and tries again.
 */
function drawDetails(
  scene: Phaser.Scene,
  theme: HallwayTheme,
  project: Project,
  links: ProjectLink[],
  r: Phaser.Geom.Rectangle,
  d: number,
): Phaser.GameObjects.GameObject[] {
  const width = r.width - PAD * 2;
  let scale = 1;
  for (;;) {
    const objs: Phaser.GameObjects.Text[] = [];
    const add = (y: number, str: string, size: number, color: string, font = FONT_BODY, bold = false) => {
      const t = scene.add
        .text(r.x + PAD, y, str, {
          fontFamily: font,
          fontSize: `${(size * scale).toFixed(2)}px`,
          fontStyle: bold ? 'bold' : 'normal',
          color,
          wordWrap: { width },
          lineSpacing: 0,
        })
        .setResolution(TEXT_RES)
        .setDepth(d + 0.1);
      objs.push(t);
      return t;
    };
    const below = (t: Phaser.GameObjects.Text) => t.y + t.height;

    let y = r.y + PAD - 1;
    y = below(add(y, project.title, 7, theme.accent, FONT_TITLE, true)) + 1;
    y = below(add(y, project.description, 4.4, '#d3e8de')) + 1.5;
    if (project.techStack.length) y = below(add(y, project.techStack.join('  ·  '), 3.8, '#8fb8a8', FONT_BODY, true)) + 1.5;

    // Links on one line, each clickable; numbers match the keys 1, 2, ...
    let x = r.x + PAD;
    links.forEach((link, i) => {
      const t = add(y, `[${i + 1}] ${link.label}`, 4.4, theme.accent, FONT_BODY, true);
      t.setX(x);
      t.setInteractive({ useHandCursor: true }).on('pointerdown', () => openLink(link.url));
      x += t.width + 6;
    });
    const hint = add(r.bottom - PAD - 4 * scale, 'E or Esc to close', 3.2, '#6f8f84');
    hint.setX(r.right - PAD - hint.width);

    const contentBottom = (links.length ? y + 5 * scale : y) + 1;
    if (contentBottom <= hint.y || scale < 0.6) return objs;
    objs.forEach((o) => o.destroy());
    scale *= 0.9;
  }
}

/** Opens a link in a new tab (mailto: and relative links in this tab). */
export function openLink(url: string) {
  if (/^https?:\/\//.test(url)) window.open(url, '_blank', 'noopener,noreferrer');
  else window.location.href = url;
}

/** A round play mark in the middle of a video screen's thumbnail. */
function playBadge(scene: Phaser.Scene, r: Phaser.Geom.Rectangle, d: number): Phaser.GameObjects.GameObject[] {
  const ring = scene.add.image(r.centerX, r.centerY, SpriteKey.glow).setTint(0x000000).setAlpha(0.6).setScale(0.32).setDepth(d + 0.1);
  const mark = scene.add
    .text(r.centerX + 1, r.centerY, '▶', { fontFamily: FONT_BODY, fontSize: '14px', color: '#e8fff2' })
    .setOrigin(0.5)
    .setResolution(4)
    .setDepth(d + 0.2);
  return [ring, mark];
}
