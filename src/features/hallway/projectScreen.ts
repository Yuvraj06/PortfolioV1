import Phaser from 'phaser';
import type { Project } from '../../content/types';
import { Depth } from '../../shared/layout';
import { FONT_BODY, FONT_TITLE } from '../../shared/fonts';
import { solidRect } from '../../shared/solid';
import type { HallwayTheme } from './themes';

export interface ProjectLink {
  label: string;
  url: string;
}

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

export function projectLinks(project: Project): ProjectLink[] {
  const real = (u?: string) => !!u && u !== '#';
  const out: ProjectLink[] = [];
  if (real(project.links.github)) out.push({ label: 'GitHub', url: project.links.github! });
  if (real(project.links.demo)) out.push({ label: 'Live demo', url: project.links.demo! });
  return out;
}

export function imageKey(project: Project) {
  return `project-img:${project.image}`;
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

  const setVisible = (objs: Phaser.GameObjects.GameObject[], on: boolean) =>
    objs.forEach((o) => (o as unknown as Phaser.GameObjects.Components.Visible).setVisible(on));

  return {
    links,
    showDetails: () => {
      details ??= drawDetails(scene, theme, project, links, r, d);
      setVisible(preview, false);
      setVisible(details, true);
    },
    showPreview: () => {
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
  const key = imageKey(project);
  if (project.image && scene.textures.exists(key)) {
    const img = scene.add.image(r.centerX, r.centerY, key).setDepth(d);
    img.setScale(Math.min(r.width / img.width, r.height / img.height));
    return [img];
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
