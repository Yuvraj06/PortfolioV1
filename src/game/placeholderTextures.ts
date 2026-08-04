import Phaser from 'phaser';
import { TILE_SIZE } from './constants';

const CLOUD_WIDTH = 64;
const CLOUD_HEIGHT = 32;
const BUSH_WIDTH = 48;
const BUSH_HEIGHT = 24;
export const PEDESTAL_WIDTH = TILE_SIZE * 0.9;
export const PEDESTAL_HEIGHT = TILE_SIZE * 1.5;
export const SIGNPOST_WIDTH = TILE_SIZE * 0.8;
export const SIGNPOST_HEIGHT = TILE_SIZE * 1.3;
export const FLAGPOLE_WIDTH = TILE_SIZE * 0.3;
export const FLAGPOLE_HEIGHT = TILE_SIZE * 6;

/**
 * Generates flat-color block/rectangle textures to stand in for real sprites.
 * Swap these out later by loading real spritesheets with the same texture
 * keys ('ground', ...) — nothing downstream needs to change.
 * (Pipes and the player use real sprite sheets — see pipeAssets.ts /
 * marioAssets.ts — not placeholders.)
 */
export function generatePlaceholderTextures(scene: Phaser.Scene) {
  const g = scene.make.graphics({ x: 0, y: 0 });

  // Ground block: brown fill, darker outline (Mario "brick" stand-in)
  g.clear();
  g.fillStyle(0xa0522d, 1);
  g.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
  g.lineStyle(2, 0x5c2e0d, 1);
  g.strokeRect(1, 1, TILE_SIZE - 2, TILE_SIZE - 2);
  g.generateTexture('ground', TILE_SIZE, TILE_SIZE);

  // Cloud: pale rounded-rect stand-in, drawn with reduced opacity for a soft look
  g.clear();
  g.fillStyle(0xffffff, 0.9);
  g.fillRoundedRect(0, 0, CLOUD_WIDTH, CLOUD_HEIGHT, 10);
  g.generateTexture('cloud', CLOUD_WIDTH, CLOUD_HEIGHT);

  // Bush: green rounded-rect stand-in
  g.clear();
  g.fillStyle(0x2e8b3d, 1);
  g.fillRoundedRect(0, 0, BUSH_WIDTH, BUSH_HEIGHT, 8);
  g.generateTexture('bush', BUSH_WIDTH, BUSH_HEIGHT);

  // Question block: yellow block with a darker "?" mark stand-in (just a dot for now)
  g.clear();
  g.fillStyle(0xf7c331, 1);
  g.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
  g.lineStyle(2, 0x8a5a00, 1);
  g.strokeRect(1, 1, TILE_SIZE - 2, TILE_SIZE - 2);
  g.fillStyle(0x8a5a00, 1);
  g.fillCircle(TILE_SIZE / 2, TILE_SIZE / 2, 4);
  g.generateTexture('block', TILE_SIZE, TILE_SIZE);

  // Pedestal: stone-gray plinth stand-in for a project exhibit, with a lighter "plaque" top
  g.clear();
  g.fillStyle(0x8a8a92, 1);
  g.fillRect(0, TILE_SIZE * 0.4, PEDESTAL_WIDTH, PEDESTAL_HEIGHT - TILE_SIZE * 0.4);
  g.fillStyle(0xd8d8de, 1);
  g.fillRect(0, 0, PEDESTAL_WIDTH, TILE_SIZE * 0.4);
  g.lineStyle(2, 0x4a4a52, 1);
  g.strokeRect(1, 1, PEDESTAL_WIDTH - 2, PEDESTAL_HEIGHT - 2);
  g.generateTexture('pedestal', PEDESTAL_WIDTH, PEDESTAL_HEIGHT);

  // Signpost: blue signboard on a short wooden post — placeholder for an interactive link marker
  g.clear();
  g.fillStyle(0x6b4a2f, 1);
  g.fillRect(SIGNPOST_WIDTH / 2 - 3, TILE_SIZE * 0.5, 6, SIGNPOST_HEIGHT - TILE_SIZE * 0.5);
  g.fillStyle(0x2f6fb3, 1);
  g.fillRect(0, 0, SIGNPOST_WIDTH, TILE_SIZE * 0.5);
  g.lineStyle(2, 0x163a5c, 1);
  g.strokeRect(1, 1, SIGNPOST_WIDTH - 2, TILE_SIZE * 0.5 - 2);
  g.generateTexture('signpost', SIGNPOST_WIDTH, SIGNPOST_HEIGHT);

  // Flagpole: tall gray pole with a small triangular flag near the top
  g.clear();
  g.fillStyle(0xaaaaaa, 1);
  g.fillRect(FLAGPOLE_WIDTH / 2 - 2, 0, 4, FLAGPOLE_HEIGHT);
  g.fillStyle(0xe63946, 1);
  g.fillTriangle(
    FLAGPOLE_WIDTH / 2 + 2,
    TILE_SIZE * 0.6,
    FLAGPOLE_WIDTH / 2 + 2,
    TILE_SIZE * 1.6,
    FLAGPOLE_WIDTH / 2 + 26,
    TILE_SIZE * 1.1,
  );
  g.generateTexture('flagpole', FLAGPOLE_WIDTH + 26, FLAGPOLE_HEIGHT);

  g.destroy();
}
