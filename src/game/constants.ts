// Shared sizing/physics constants for the game.

/** One screen of the world, in world pixels. The camera always shows exactly this much (at zoom 1). */
export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 480;

/**
 * The canvas is drawn at GAME_WIDTH x GAME_HEIGHT times this, and the camera
 * zooms by the same amount, so the world looks the same but text and art stay
 * sharp when the window (or a high-DPI screen) shows the game large. Picked
 * once at startup; 2 is plenty and keeps the GPU cost reasonable.
 */
export const RENDER_SCALE = (() => {
  if (typeof window === 'undefined') return 1;
  const fit = Math.min(window.innerWidth / GAME_WIDTH, window.innerHeight / GAME_HEIGHT);
  return Math.min(2, Math.max(1, Math.ceil(fit * (window.devicePixelRatio || 1) - 0.25)));
})();

export const GRAVITY_Y = 900;
export const MOVE_SPEED = 200;
export const JUMP_VELOCITY = -450;
