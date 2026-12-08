import Phaser from 'phaser';
import type { Category, Project } from '../../content/types';
import { addCaveParticles, addLight, buildCaveBackdrop, dressCeiling, dressFloor, drawMossFloor, type CaveBackdrop } from '../cave';
import type { Interactable } from '../../shared/interactable';
import { Depth, HALL_TOP, SCREEN_H, SCREEN_W, WORLD_H, type Rect } from '../../shared/layout';
import { ROOM_PROPS, SURFACE_ART } from '../../shared/mossyArt';
import { PROP_KEYS, roomPropKey, SpriteKey } from '../../shared/sprites';
import { getTheme, type HallwayTheme } from '../../shared/themes';
import { solidRect } from '../../shared/solid';
import { caveText, TextColour } from '../../shared/fonts';
import { buildProjectScreen, type ProjectScreen } from './projectScreen';

// Layout inside a room, in game pixels relative to its left edge.
const WALL_W = 64;
const CEILING_H = 64;
const FLOOR_Y = WORLD_H - 64;
const ENTRY_X = 160;
/** Far enough in that the room's title has the space before the first sign to itself. */
const FIRST_EXHIBIT_X = 600;
const EXHIBIT_SPACING = 260;
/** Room kept clear after the last exhibit for the exit tunnel. */
const TAIL = 360;
/** Hole in the ceiling the player drops out of. */
const HOLE_W = 112;

// Exhibit: a mossy rune signboard hanging from the ceiling on two vines, the
// project showing in its dark window. Frame art is 3x for the zoom-in.
const FRAME_W = SURFACE_ART.frame.width;
const FRAME_H = SURFACE_ART.frame.height;
const FRAME_ART_SCALE = 1 / 3;
const FRAME_BOTTOM = FLOOR_Y - 80;
const VINE_COLOUR = 0x1c3426;

/** How far past the room's right wall the exit tunnel turns upward. */
const EXIT_SHAFT_OFFSET = 96;

export interface Exhibit {
  project: Project;
  /** The screen inside the frame, in world pixels. */
  screen: Phaser.Geom.Rectangle;
  /** What's shown on that screen: preview, or the project's details while zoomed in. */
  display: ProjectScreen;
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
  addCaveParticles(scene, { x: innerLeft, y: HALL_TOP + CEILING_H, w: innerRight - innerLeft, h: FLOOR_Y - HALL_TOP - CEILING_H + 40 });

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
    .text(entryX + 88, HALL_TOP + CEILING_H + 32, category.title, caveText(28, { title: true, color: theme.accent }))
    .setDepth(Depth.ui - 1);
  scene.add
    .text(entryX + 88, HALL_TOP + CEILING_H + 66, `${n} project${n === 1 ? '' : 's'}  ·  walk right →`, caveText(15))
    .setDepth(Depth.ui - 1);

  const exhibitXs = category.projects.map((_, i) => left + FIRST_EXHIBIT_X + i * EXHIBIT_SPACING);
  const exhibits = category.projects.map((project, i) => buildExhibit(scene, theme, project, exhibitXs[i]));

  // Exit: a tunnel mouth in the right wall. Walk into it to leave.
  const exitY = FLOOR_Y - 48;
  scene.add
    .text(innerRight - 72, exitY - 80, 'Back to surface', caveText(14, { color: TextColour.title }))
    .setOrigin(0.5, 1)
    .setDepth(Depth.ui - 1);

  const themed = placeThemeProps(scene, theme, innerLeft + 40, innerRight - 150, [
    [entryX - 70, entryX + 70],
    ...exhibitXs.map((x) => [x - FRAME_W / 2 - 16, x + FRAME_W / 2 + 16] as [number, number]),
  ]);
  const avoid: [number, number][] = [
    [entryX - 60, entryX + 60],
    ...exhibitXs.map((x) => [x - 30, x + 30] as [number, number]),
    [innerRight - 120, right],
    ...themed,
  ];
  dressFloor(scene, `room-${category.title}`, innerLeft + 20, innerRight - 20, FLOOR_Y, avoid, [[innerRight - 140, right]]);
  dressCeiling(scene, `ceiling-${category.title}`, innerLeft + 40, innerRight - 40, HALL_TOP + CEILING_H + 6, [[holeL, holeR]]);
  coverCorners(scene, innerLeft, innerRight, holeL, holeR, exitY);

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
      // Under the sign, just above the player's head.
      promptY: FRAME_BOTTOM + 22,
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

  // Two vines from the ceiling down to the ends of the sign's top bar.
  [0.1, 0.9].forEach((fx) =>
    solidRect(scene, left + fx * FRAME_W - 2, HALL_TOP + CEILING_H, 4, top + 6 - HALL_TOP - CEILING_H, VINE_COLOUR).setDepth(
      Depth.exhibit - 0.5,
    ),
  );
  const glow = scene.add
    .image(x, top + FRAME_H / 2, SpriteKey.glow)
    .setDisplaySize(FRAME_W + 120, FRAME_H + 90)
    .setTint(accent)
    .setAlpha(0.25)
    .setDepth(Depth.exhibit - 0.6);
  scene.tweens.add({ targets: glow, alpha: 0.6, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  scene.add.image(left, top, SpriteKey.frame).setOrigin(0).setScale(FRAME_ART_SCALE).setDepth(Depth.exhibit);

  // The dark window in the sign art, pulled in a little so the screen sits inside its rim.
  const [wx0, wy0, wx1, wy1] = SURFACE_ART.frame.window;
  const screen = new Phaser.Geom.Rectangle(
    left + wx0 * FRAME_W + 3,
    top + wy0 * FRAME_H + 3,
    (wx1 - wx0) * FRAME_W - 6,
    (wy1 - wy0) * FRAME_H - 6,
  );
  const display = buildProjectScreen(scene, theme, project, screen);

  scene.add
    .text(x, top - 8, project.title, caveText(14, { color: TextColour.title, bold: true, align: 'center', wrap: FRAME_W * 0.8 }))
    .setOrigin(0.5, 1)
    .setDepth(Depth.ui - 1);

  return { project, screen, display };
}


/**
 * The moss tiles meet at hard right angles where walls join the floor and
 * ceiling, and around the ceiling hole and the exit tunnel's mouth. Big moss
 * pieces in front hide those seams.
 */
function coverCorners(
  scene: Phaser.Scene,
  innerLeft: number,
  innerRight: number,
  holeL: number,
  holeR: number,
  exitY: number,
) {
  const [clumpA, clumpB] = PROP_KEYS.clumps;
  const [hangA, hangB] = PROP_KEYS.hangs;
  const floor = (x: number, key: string, h: number, flip: boolean) =>
    scene.add
      .image(x, FLOOR_Y + 40, key)
      .setOrigin(0.5, 1)
      .setScale(h / 150)
      .setFlipX(flip)
      // In front of the near mist, so they stay solid and actually hide the seam.
      .setDepth(Depth.fgPlants);
  const hang = (x: number, top: number, key: string, h: number, flip: boolean) =>
    scene.add
      .image(x, top, key)
      .setOrigin(0.5, 0)
      .setScale(h / 200)
      .setFlipX(flip)
      .setDepth(Depth.shell + 1);
  const ceilingTop = HALL_TOP + CEILING_H - 34;

  // Where the walls meet the floor.
  floor(innerLeft + 8, clumpA, 150, false);
  floor(innerRight - 16, clumpB, 140, true);
  // Where the walls meet the ceiling.
  hang(innerLeft + 4, HALL_TOP + 20, hangA, 190, false);
  hang(innerRight - 4, HALL_TOP + 20, hangB, 190, true);
  // Both sides of the hole the player drops through.
  hang(holeL - 4, ceilingTop, hangB, 120, true);
  hang(holeR + 4, ceilingTop, hangA, 130, false);
  // Top edge of the exit tunnel's mouth (its bottom is covered by the floor clump).
  hang(innerRight - 16, exitY - 80, hangA, 130, true);
}

/**
 * The room's themed props (AI-made, matched to the pack; see ROOM_PROPS),
 * biggest first, each in the middle of the widest free stretch of floor.
 * Returns the spans they took so the random floor dressing keeps clear.
 */
function placeThemeProps(
  scene: Phaser.Scene,
  theme: HallwayTheme,
  x0: number,
  x1: number,
  blocked: [number, number][],
): [number, number][] {
  let free: [number, number][] = [[x0, x1]];
  for (const [a, b] of blocked) {
    free = free.flatMap(([l, r]): [number, number][] =>
      b <= l || a >= r ? [[l, r]] : ([[l, a], [b, r]] as [number, number][]).filter(([p, q]) => q - p > 0),
    );
  }
  const taken: [number, number][] = [];
  const props = [...(ROOM_PROPS[theme.id] ?? [])].sort((p, q) => q.width - p.width);
  for (const prop of props) {
    free.sort((p, q) => q[1] - q[0] - (p[1] - p[0]));
    const [l, r] = free[0] ?? [0, 0];
    if (r - l < prop.width + 40) continue;
    const x = Math.round((l + r) / 2);
    const left = x - prop.width / 2;
    scene.add.image(x, FLOOR_Y + 10, roomPropKey(theme.id, prop.key)).setOrigin(0.5, 1).setDepth(Depth.behindGround);
    if (prop.glow) {
      addLight(scene, left + prop.glow[0] * prop.width, FLOOR_Y + 10 - prop.height + prop.glow[1] * prop.height, 0.55, 2000, prop.glowColor);
    }
    free.splice(0, 1, [l, left - 20], [left + prop.width + 20, r]);
    taken.push([left - 10, left + prop.width + 10]);
  }
  return taken;
}
