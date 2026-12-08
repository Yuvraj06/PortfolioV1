import type Phaser from 'phaser';

/** Texture key for the 1x1 white pixel (made in the boot scene). */
export const SOLID_KEY = 'solid';

/** Texture key for a 1x64 white strip fading from clear (top) to solid (bottom). */
export const FADE_KEY = 'fade-down';

/**
 * A soft vertical fade: clear at the top, solid `color` at the bottom. Used
 * wherever two layers would otherwise meet in a hard straight line.
 */
export function fadeRect(scene: Phaser.Scene, x: number, y: number, w: number, h: number, color: number) {
  return scene.add.image(x, y, FADE_KEY).setOrigin(0).setDisplaySize(w, h).setTint(color);
}

/**
 * A solid block of colour, drawn as the 1x1 white pixel stretched and tinted.
 * Use this instead of scene.add.rectangle: shapes go through a different
 * renderer than images, and every switch between the two flushes the batch.
 * Thirty-odd rectangles mixed in with the art cost ~25 fps.
 */
export function solidRect(scene: Phaser.Scene, x: number, y: number, w: number, h: number, color: number, alpha = 1) {
  return scene.add.image(x, y, SOLID_KEY).setOrigin(0).setDisplaySize(w, h).setTint(color).setAlpha(alpha);
}
