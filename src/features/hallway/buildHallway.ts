import Phaser from 'phaser';
import type { Category, Project } from '../../content/types';
import { buildCaveBackdrop, dressCeiling, dressFloor, drawMossFloor, type CaveBackdrop } from '../cave';
import type { Interactable } from '../../shared/interactable';
import { Depth, HALL_TOP, SCREEN_H, SCREEN_W, WORLD_H, type Rect } from '../../shared/layout';
import { SpriteKey } from '../../shared/sprites';
import { getTheme, type HallwayTheme } from './themes';
import { solidRect } from '../../shared/solid';

// Layout inside a room, in game pixels relative to its left edge.
const WALL_W = 64;
const CEILING_H = 64;
const FLOOR_Y = WORLD_H - 64;
const ENTRY_X = 160;
const FIRST_EXHIBIT_X = 380;
const EXHIBIT_SPACING = 260;
/** Room kept clear after the last exhibit for the exit tunnel. */
const TAIL = 360;
/** Hole in the ceiling the player drops out of. */
const HOLE_W = 112;

// Exhibit: a moss-framed screen on a twisted post. Frame art is 3x for the zoom-in.
const FRAME_W = 160;
const FRAME_H = 128;
const FRAME_ART_SCALE = 1 / 3;
/** The black window inside the frame art, relative to the frame's top-left. */
const SCREEN_INSET = { x: 26, y: 26, w: 108, h: 72 };
const FRAME_BOTTOM = FLOOR_Y - 84;

/** How far past the room's right wall the exit tunnel turns upward. */
const EXIT_SHAFT_OFFSET = 96;

export interface Exhibit {
  project: Project;
  /** The screen inside the frame, in world pixels. */
  screen: Phaser.Geom.Rectangle;
}

export interface Hallway {
  category: Category;
  theme: HallwayTheme;
  left: number;
  width: number;
  /** Open air inside the room. */
  interior: Rect;
  /** Where the player drops in through the ceiling. */
  entry: { x: number; mouthY: number };
  /** Inside end of the exit tunnel, at the room's right wall. */
  exitStart: { x: number; y: number };
  /** x of the exit tunnel's upward shaft, out in the earth. */
  wallX: number;
  /** The exit tunnel's run through the wall, where the player is drawn in front. */
  exitAir: Rect;
  exhibits: Exhibit[];
  backdrop: CaveBackdrop;
}

export function projectImageKey(project: Project) {
  return `project-img:${project.image}`;
}

/** Whole screens a room needs for its projects. */
export function hallwayWidth(projectCount: number) {
  const needed = FIRST_EXHIBIT_X + EXHIBIT_SPACING * Math.max(0, projectCount - 1) + TAIL;
  return Math.max(1, Math.ceil(needed / SCREEN_W)) * SCREEN_W;
}

/**
 * Builds one mossy cave room in the world's bottom band. The player drops in
 * through a hole in the ceiling, walks past a framed screen per project, and
 * leaves through a tunnel in the right-hand wall.
 */
export function buildHallway(
  scene: Phaser.Scene,
  category: Category,
  left: number,
  addSolid: (x: number, y: number, w: number, h: number) => void,
): Hallway {
  const theme = getTheme(category.theme);
  const width = hallwayWidth(category.projects.length);
  const innerLeft = left + WALL_W;
  const right = left + width;
  const innerRight = right - WALL_W;
  const entryX = left + ENTRY_X;

  const backdrop = buildCaveBackdrop(scene, { x: innerLeft, y: HALL_TOP, w: innerRight - innerLeft, h: SCREEN_H });

  // Floor, ceiling (with the entry hole) and moss-faced walls.
  drawMossFloor(scene, left, right, FLOOR_Y);
  const holeL = entryX - HOLE_W / 2;
  const holeR = entryX + HOLE_W / 2;
  [
    [left, holeL],
    [holeR, right],
  ].forEach(([a, b]) => {
    solidRect(scene, a, HALL_TOP, b - a, CEILING_H - 20, 0x000000).setDepth(Depth.shell);
    scene.add
      .tileSprite(a, HALL_TOP + CEILING_H - 26, b - a, 64, SpriteKey.mossBottom)
      .setOrigin(0)
      .setTilePosition(a, 0)
      .setDepth(Depth.shell);
  });
  scene.add
    .tileSprite(left + 20, HALL_TOP, 64, FLOOR_Y - HALL_TOP, SpriteKey.mossRight)
    .setOrigin(0)
    .setDepth(Depth.shell + 0.2);
  scene.add
    .tileSprite(right - 84, HALL_TOP, 64, FLOOR_Y - HALL_TOP, SpriteKey.mossLeft)
    .setOrigin(0)
    .setDepth(Depth.shell + 0.2);
  solidRect(scene, left, HALL_TOP, 20, FLOOR_Y - HALL_TOP, 0x000000).setDepth(Depth.shell);
  solidRect(scene, right - 20, HALL_TOP, 20, FLOOR_Y - HALL_TOP, 0x000000).setDepth(Depth.shell);

  addSolid(left, FLOOR_Y, width, WORLD_H - FLOOR_Y);
  addSolid(left, HALL_TOP, WALL_W, FLOOR_Y - HALL_TOP);
  addSolid(innerRight, HALL_TOP, WALL_W, FLOOR_Y - HALL_TOP);
  addSolid(innerLeft, HALL_TOP, innerRight - innerLeft, CEILING_H);

  // Room title.
  const n = category.projects.length;
  scene.add
    .text(entryX + 88, HALL_TOP + CEILING_H + 32, category.title, {
      fontFamily: 'monospace',
      fontSize: '24px',
      fontStyle: 'bold',
      color: theme.accent,
      stroke: '#04100c',
      strokeThickness: 4,
    })
    .setDepth(Depth.ui - 1);
  scene.add
    .text(entryX + 88, HALL_TOP + CEILING_H + 66, `${n} project${n === 1 ? '' : 's'}  ·  walk right →`, {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#c8e8d8',
      stroke: '#04100c',
      strokeThickness: 3,
    })
    .setDepth(Depth.ui - 1);

  const exhibitXs = category.projects.map((_, i) => left + FIRST_EXHIBIT_X + i * EXHIBIT_SPACING);
  const exhibits = category.projects.map((project, i) => buildExhibit(scene, theme, project, exhibitXs[i]));

  // Exit: a tunnel mouth in the right wall. Walk into it to leave.
  const exitY = FLOOR_Y - 48;
  scene.add
    .text(innerRight - 72, exitY - 80, 'Back to surface', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#e8fff2',
      stroke: '#04100c',
      strokeThickness: 3,
    })
    .setOrigin(0.5, 1)
    .setDepth(Depth.ui - 1);

  const avoid: [number, number][] = [
    [entryX - 60, entryX + 60],
    ...exhibitXs.map((x) => [x - 30, x + 30] as [number, number]),
    [innerRight - 120, right],
  ];
  dressFloor(scene, `room-${category.title}`, innerLeft + 20, innerRight - 20, FLOOR_Y, avoid, [[innerRight - 140, right]]);
  dressCeiling(scene, `ceiling-${category.title}`, innerLeft + 40, innerRight - 40, HALL_TOP + CEILING_H + 6, [[holeL, holeR]]);

  return {
    category,
    theme,
    left,
    width,
    interior: { x: innerLeft, y: HALL_TOP + CEILING_H, w: innerRight - innerLeft, h: FLOOR_Y - HALL_TOP - CEILING_H },
    entry: { x: entryX, mouthY: HALL_TOP + CEILING_H },
    exitStart: { x: innerRight - 16, y: exitY },
    wallX: right + EXIT_SHAFT_OFFSET,
    exitAir: { x: innerRight - 16, y: exitY - 64, w: right + EXIT_SHAFT_OFFSET - innerRight + 16, h: 128 },
    exhibits,
    backdrop,
  };
}

/** Interactables for a built room: one per exhibit plus the exit tunnel. */
export function hallwayInteractables(
  hallway: Hallway,
  onView: (exhibit: Exhibit) => void,
  onExit: () => void,
): Interactable[] {
  const list: Interactable[] = hallway.exhibits.map((exhibit) => {
    const cx = exhibit.screen.centerX;
    return {
      sensor: new Phaser.Geom.Rectangle(cx - FRAME_W / 2, FRAME_BOTTOM - FRAME_H, FRAME_W, FLOOR_Y - FRAME_BOTTOM + FRAME_H),
      prompt: 'Press E to view',
      promptX: cx,
      promptY: FRAME_BOTTOM - FRAME_H - 30,
      key: 'e',
      needsGround: false,
      run: () => onView(exhibit),
    };
  });
  const { x, y } = hallway.exitStart;
  list.push({
    sensor: new Phaser.Geom.Rectangle(x - 16, y - 40, 20, 80),
    prompt: 'Walk in →',
    promptX: x - 56,
    promptY: y - 58,
    key: 'right',
    needsGround: true,
    run: onExit,
  });
  return list;
}

function buildExhibit(scene: Phaser.Scene, theme: HallwayTheme, project: Project, x: number): Exhibit {
  const top = FRAME_BOTTOM - FRAME_H;
  const left = x - FRAME_W / 2;
  const accent = Phaser.Display.Color.HexStringToColor(theme.accent).color;

  scene.add.image(x, FLOOR_Y + 12, SpriteKey.post).setOrigin(0.5, 1).setDepth(Depth.behindGround);
  const glow = scene.add
    .image(x, top + FRAME_H / 2, SpriteKey.glow)
    .setDisplaySize(FRAME_W + 120, FRAME_H + 90)
    .setTint(accent)
    .setAlpha(0.25)
    .setDepth(Depth.exhibit - 0.6);
  scene.tweens.add({ targets: glow, alpha: 0.6, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  scene.add.image(left, top, SpriteKey.exhibitFrame).setOrigin(0).setScale(FRAME_ART_SCALE).setDepth(Depth.exhibit);

  const screen = new Phaser.Geom.Rectangle(left + SCREEN_INSET.x, top + SCREEN_INSET.y, SCREEN_INSET.w, SCREEN_INSET.h);
  drawScreen(scene, theme, project, screen);

  scene.add
    .text(x, top - 8, project.title, {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#e8fff2',
      align: 'center',
      stroke: '#04100c',
      strokeThickness: 3,
      wordWrap: { width: 200 },
    })
    .setOrigin(0.5, 1)
    .setDepth(Depth.ui - 1);

  return { project, screen };
}

/**
 * The preview on an exhibit's screen: the project's image if it has one,
 * otherwise a title card with a blinking cursor.
 */
function drawScreen(scene: Phaser.Scene, theme: HallwayTheme, project: Project, r: Phaser.Geom.Rectangle) {
  const d = Depth.exhibit + 0.5;
  solidRect(scene, r.x, r.y, r.width, r.height, theme.screenBg).setDepth(d);

  const imgKey = projectImageKey(project);
  if (project.image && scene.textures.exists(imgKey)) {
    const img = scene.add.image(r.centerX, r.centerY, imgKey).setDepth(d);
    img.setScale(Math.min(r.width / img.width, r.height / img.height));
    return;
  }
  const text = scene.add
    .text(r.x + 6, r.y + 6, project.title.toUpperCase(), {
      fontFamily: 'monospace',
      fontSize: '10px',
      fontStyle: 'bold',
      color: theme.accent,
      wordWrap: { width: r.width - 12 },
      lineSpacing: 2,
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
}
