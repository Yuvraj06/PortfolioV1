import Phaser from 'phaser';

import { SOLID_KEY } from '../shared/solid';

/** Texture key for the 1x1 white pixel: colliders and solid colour blocks are stretched from it. */
export { SOLID_KEY };

/**
 * The only texture made in code: a blank pixel for invisible collision bodies.
 * All visible art is loaded from public/sprites/ (see src/shared/sprites.ts).
 */
export function generatePlaceholderTextures(scene: Phaser.Scene) {
  if (scene.textures.exists(SOLID_KEY)) return;
  const g = scene.make.graphics({ x: 0, y: 0 });
  g.fillStyle(0xffffff, 1);
  g.fillRect(0, 0, 1, 1);
  g.generateTexture(SOLID_KEY, 1, 1);
  g.destroy();
}
