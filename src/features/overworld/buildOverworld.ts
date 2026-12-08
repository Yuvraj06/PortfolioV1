import Phaser from 'phaser';
import type { Category } from '../../content/types';
import { addCaveParticles, buildCaveBackdrop, dressFloor, drawMossFloor, drawPitLips, type CaveBackdrop } from '../cave';
import { TUNNEL_W } from '../tunnels';
import { Depth, SCREEN_H, SCREEN_W, SURFACE_GROUND_Y } from '../../shared/layout';
import { SURFACE_ART } from '../../shared/mossyArt';
import { SpriteKey } from '../../shared/sprites';
import { PLAYER_HALF_H } from '../../shared/player';
import { caveText, TextColour } from '../../shared/fonts';

/** Width of the hole in the floor. The player is 32 wide, so they fall in easily. */
export const PIT_W = 96;
const GROUND_SOLID_H = 64;

export const PLAYER_START = { x: 120, y: SURFACE_GROUND_Y - PLAYER_HALF_H };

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
  // Only the three reachable screens need particles.
  addCaveParticles(scene, { x: 0, y: 0, w: 3 * SCREEN_W, h: SCREEN_H });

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

const TITLE_STYLE = caveText(24, { title: true });
const NOTE_STYLE = caveText(15);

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

  // About me: the painted notice board, legs tucked behind the moss edge.
  const board = SURFACE_ART.board;
  const boardX = 640;
  const boardTop = SURFACE_GROUND_Y + 10 - board.height;
  const boardLeft = boardX - board.width / 2;
  scene.add.image(boardX, SURFACE_GROUND_Y + 10, SpriteKey.board).setOrigin(0.5, 1).setDepth(Depth.behindGround);
  // Text sits on the planks, below the moss hanging off the top edge.
  const [tx0, ty0, tx1] = board.text;
  const textLeft = boardLeft + (tx0 + 0.04) * board.width;
  const textTop = boardTop + (ty0 + 0.1) * board.height;
  const textWidth = (tx1 - tx0 - 0.08) * board.width;
  scene.add
    .text(textLeft, textTop, 'About me', caveText(24, { title: true, color: TextColour.onWood }))
    .setDepth(Depth.behindGround + 0.5);
  scene.add
    .text(textLeft, textTop + 38, bio, caveText(16, { color: TextColour.onWood, wrap: textWidth, lineSpacing: 2 }))
    .setDepth(Depth.behindGround + 0.5);
  scene.add
    .text(SCREEN_W - 24, SURFACE_GROUND_Y - 24, 'Projects →', caveText(17, { title: true }))
    .setOrigin(1, 1)
    .setDepth(Depth.ui);
}
