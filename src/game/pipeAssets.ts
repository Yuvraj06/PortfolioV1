import Phaser from 'phaser';
import pipeSheetUrl from '../sprites/SNES - Super Mario World - Miscellaneous - Pipes.png';

export const PIPE_SHEET_KEY = 'pipe-sheet';
const CAP_FRAME = 'pipe-cap';
const BODY_FRAME = 'pipe-body';

// Exact pixel bounds of a clean cap + tileable body pair from the sheet's
// "Unique Tiles" section (verified by cropping — see conversation history).
const CAP_SRC = { x: 400, y: 160, w: 32, h: 16 };
const BODY_SRC = { x: 400, y: 176, w: 32, h: 32 };

// The sheet is drawn on a 16px grid; this project's tiles are 32px, so
// everything pipe-related is displayed at 2x to match (ground, player, etc).
const PIPE_SCALE = 2;
export const PIPE_WIDTH = CAP_SRC.w * PIPE_SCALE;
export const PIPE_CAP_HEIGHT = CAP_SRC.h * PIPE_SCALE;

export function loadPipeSheet(scene: Phaser.Scene) {
  scene.load.image(PIPE_SHEET_KEY, pipeSheetUrl);
}

export function registerPipeFrames(scene: Phaser.Scene) {
  const texture = scene.textures.get(PIPE_SHEET_KEY);
  if (!texture.has(CAP_FRAME)) {
    texture.add(CAP_FRAME, 0, CAP_SRC.x, CAP_SRC.y, CAP_SRC.w, CAP_SRC.h);
  }
  if (!texture.has(BODY_FRAME)) {
    texture.add(BODY_FRAME, 0, BODY_SRC.x, BODY_SRC.y, BODY_SRC.w, BODY_SRC.h);
  }
}

/**
 * Builds one pipe running from `topY` to `bottomY`: a normal cap at the top
 * (opening up — the surface entrance the player jumps onto) and a flipped
 * cap at the bottom (opening down — where the player pops back into view
 * inside the room below), with tiled body filling the middle, plus one
 * invisible physics box spanning the whole run (added to `ground`) so the
 * player can stand on the top cap. One call draws one complete pipe; never
 * combine two of these at the same x, or their bodies will overlap.
 */
export function buildThroughPipe(
  scene: Phaser.Scene,
  ground: Phaser.Physics.Arcade.StaticGroup,
  x: number,
  topY: number,
  bottomY: number,
): Phaser.Physics.Arcade.Sprite {
  scene.add.image(x, topY + PIPE_CAP_HEIGHT / 2, PIPE_SHEET_KEY, CAP_FRAME).setScale(PIPE_SCALE).setDepth(-4);
  scene.add
    .image(x, bottomY - PIPE_CAP_HEIGHT / 2, PIPE_SHEET_KEY, CAP_FRAME)
    .setScale(PIPE_SCALE)
    .setFlipY(true)
    .setDepth(-4);

  const bodyHeight = Math.max(0, bottomY - topY - PIPE_CAP_HEIGHT * 2);
  if (bodyHeight > 0) {
    const body = scene.add
      .tileSprite(x, topY + PIPE_CAP_HEIGHT + bodyHeight / 2, PIPE_WIDTH, bodyHeight, PIPE_SHEET_KEY, BODY_FRAME)
      .setDepth(-5);
    body.tileScaleX = PIPE_SCALE;
    body.tileScaleY = PIPE_SCALE;
  }

  const totalHeight = bottomY - topY;
  const collider = ground.create(x, topY + totalHeight / 2, 'ground') as Phaser.Physics.Arcade.Sprite;
  collider.setDisplaySize(PIPE_WIDTH, totalHeight).refreshBody().setVisible(false);
  return collider;
}
