import Phaser from 'phaser';
import type { Category } from '../../content/types';
import { buildCaveBackdrop, dressFloor, drawMossFloor, drawPitLips, type CaveBackdrop } from '../cave';
import { TUNNEL_W } from '../tunnels';
import { Depth, SCREEN_H, SCREEN_W, SURFACE_GROUND_Y } from '../../shared/layout';
import { SPRITE_SCALE, SpriteKey } from '../../shared/sprites';
import { solidRect } from '../../shared/solid';

/** Width of the hole in the floor. The player is 32 wide, so they fall in easily. */
export const PIT_W = 96;
const GROUND_SOLID_H = 64;

export const PLAYER_START = { x: 120, y: SURFACE_GROUND_Y - 24 };

export interface SurfacePit {
  index: number;
  category: Category;
  x: number;
}

export interface Overworld {
  pits: SurfacePit[];
  /** Left edge of the last screen, where the contact blocks go. */
  contactScreenX: number;
  backdrop: CaveBackdrop;
}

type AddSolid = (x: number, y: number, w: number, h: number) => void;

/**
 * The surface, one fixed screen per stop:
 *   screen 0  — start + About me board
 *   screen 1  — a pit per category, side by side
 *   screen 2  — contact blocks + flag
 * Past the flag an invisible wall ends the surface.
 */
export function buildOverworld(
  scene: Phaser.Scene,
  categories: Category[],
  bio: string,
  width: number,
  addSolid: AddSolid,
): Overworld {
  const backdrop = buildCaveBackdrop(scene, { x: 0, y: 0, w: width, h: SCREEN_H });

  const pits = categories.map((category, i) => ({ index: i, category, x: pitX(i, categories.length) }));
  const gaps = pits.map((p) => [p.x - PIT_W / 2, p.x + PIT_W / 2] as [number, number]);

  // Floor and its colliders, broken at each pit.
  let from = 0;
  [...gaps, [width, width] as [number, number]].forEach(([a, b]) => {
    drawMossFloor(scene, from, a, SURFACE_GROUND_Y);
    if (a > from) addSolid(from, SURFACE_GROUND_Y, a - from, GROUND_SOLID_H);
    from = b;
  });
  gaps.forEach(([a, b]) => drawPitLips(scene, a, b, SURFACE_GROUND_Y));
  pits.forEach((p) => labelPit(scene, p));

  buildStartScreen(scene, bio);

  const contactScreenX = 2 * SCREEN_W;
  addSolid(contactScreenX + SCREEN_W, 0, 32, SURFACE_GROUND_Y);

  const avoid: [number, number][] = [
    [PLAYER_START.x - 40, PLAYER_START.x + 40],
    ...gaps.map(([a, b]) => [a - 40, b + 40] as [number, number]),
  ];
  // The lower mound row also keeps clear of each pit's tunnel.
  const avoidFront = pits.map((p) => [p.x - TUNNEL_W / 2 - 12, p.x + TUNNEL_W / 2 + 12] as [number, number]);
  dressFloor(scene, 'surface', 0, contactScreenX + SCREEN_W, SURFACE_GROUND_Y, avoid, avoidFront);

  return { pits, contactScreenX, backdrop };
}

/** Pits share screen 1, centred, PIT_GAP apart (tighter if more categories are added). */
const PIT_GAP = 256;
function pitX(i: number, n: number) {
  const gap = Math.min(PIT_GAP, Math.floor((SCREEN_W - 192) / Math.max(1, n - 1)));
  return Math.round(SCREEN_W + SCREEN_W / 2 + (i - (n - 1) / 2) * gap);
}

const TITLE_STYLE: Phaser.Types.GameObjects.Text.TextStyle = {
  fontFamily: 'monospace',
  fontSize: '20px',
  fontStyle: 'bold',
  color: '#e8fff2',
  stroke: '#04100c',
  strokeThickness: 4,
};
const NOTE_STYLE: Phaser.Types.GameObjects.Text.TextStyle = {
  fontFamily: 'monospace',
  fontSize: '13px',
  color: '#a8d8c0',
  stroke: '#04100c',
  strokeThickness: 3,
};

function labelPit(scene: Phaser.Scene, pit: SurfacePit) {
  const n = pit.category.projects.length;
  scene.add.text(pit.x, SURFACE_GROUND_Y - 120, pit.category.title, TITLE_STYLE).setOrigin(0.5, 1).setDepth(Depth.ui);
  scene.add
    .text(pit.x, SURFACE_GROUND_Y - 96, `${n} project${n === 1 ? '' : 's'} · jump in ↓`, NOTE_STYLE)
    .setOrigin(0.5, 1)
    .setDepth(Depth.ui);
}

function buildStartScreen(scene: Phaser.Scene, bio: string) {
  scene.add.text(24, 20, 'Arrows / A-D  move    Space / W  jump    E  interact', NOTE_STYLE).setDepth(Depth.ui);

  // About me board, drawn with a 9-slice so it can be any size.
  const boardX = 400;
  const boardY = 92;
  const boardW = 480;
  const boardH = 232;
  scene.add
    .nineslice(boardX, boardY, SpriteKey.board, undefined, boardW / SPRITE_SCALE, boardH / SPRITE_SCALE, 8, 8, 8, 8)
    .setOrigin(0)
    .setScale(SPRITE_SCALE)
    .setDepth(Depth.exhibit);
  [boardX + 72, boardX + boardW - 72].forEach((x) =>
    solidRect(scene, x - 6, boardY + boardH, 12, SURFACE_GROUND_Y - boardY - boardH, 0x3a2a1a).setDepth(Depth.behindGround),
  );
  scene.add
    .text(boardX + 32, boardY + 32, 'About me', { fontFamily: 'monospace', fontSize: '20px', fontStyle: 'bold', color: '#3b2412' })
    .setDepth(Depth.exhibit + 0.5);
  scene.add
    .text(boardX + 32, boardY + 68, bio, {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#3b2412',
      wordWrap: { width: boardW - 64 },
      lineSpacing: 4,
    })
    .setDepth(Depth.exhibit + 0.5);
  scene.add
    .text(SCREEN_W - 24, SURFACE_GROUND_Y - 24, 'Projects →', { ...TITLE_STYLE, fontSize: '14px' })
    .setOrigin(1, 1)
    .setDepth(Depth.ui);
}
