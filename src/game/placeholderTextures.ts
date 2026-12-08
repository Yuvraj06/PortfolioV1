import Phaser from 'phaser';

import { FADE_KEY, SOLID_KEY } from '../shared/solid';

/** Texture key for the 1x1 white pixel: colliders and solid colour blocks are stretched from it. */
export { SOLID_KEY };

/**
 * The only textures made in code: a white pixel (colliders, solid blocks) and
 * a white clear-to-solid fade strip. All art is loaded from public/sprites/.
 */
export function generatePlaceholderTextures(scene: Phaser.Scene) {
  if (!scene.textures.exists(SOLID_KEY)) {
    const g = scene.make.graphics({ x: 0, y: 0 });
    g.fillStyle(0xffffff, 1);
    g.fillRect(0, 0, 1, 1);
    g.generateTexture(SOLID_KEY, 1, 1);
    g.destroy();
  }
  if (!scene.textures.exists(FADE_KEY)) {
    const g = scene.make.graphics({ x: 0, y: 0 });
    for (let y = 0; y < 64; y++) {
      // Smoothstep, so the fade has no visible start or end line.
      const t = y / 63;
      g.fillStyle(0xffffff, t * t * (3 - 2 * t));
      g.fillRect(0, y, 1, 1);
    }
    g.generateTexture(FADE_KEY, 1, 64);
    g.destroy();
  }
}
