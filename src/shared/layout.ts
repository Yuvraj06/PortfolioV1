/**
 * The whole game is one world, cut into fixed 960x480 screens. The camera
 * always rests on exactly one screen ("section") and slides to the next one
 * when the player crosses an edge.
 *
 *   y 0    ─ surface: mossy cave floor, pits, contact blocks
 *   y 480  ─ solid black earth. Each pit becomes a short moss tunnel.
 *   y 1400 ─ each room's own tunnel comes down from here
 *   y 1920 ─ rooms: one per category, each in its own stretch
 *   y 2400 ─ bottom of the world
 *
 * Travel falls down a pit's tunnel to SURFACE_CUT_Y, jumps to the room's
 * tunnel at HALL_CUT_Y, and carries on down. At both points the camera sees
 * only black earth and one tunnel, with the tunnel texture lined up to the
 * cut point, so the jump can't be seen.
 */
export const SCREEN_W = 960;
export const SCREEN_H = 480;

export const SURFACE_GROUND_Y = 416;
export const NETWORK_TOP = 480;
export const HALL_TOP = 1920;
export const WORLD_H = 2400;

export const SURFACE_CUT_Y = NETWORK_TOP + 256;
export const HALL_CUT_Y = SURFACE_CUT_Y + 928;
/** Tunnel ends sit just outside the camera's view at the cut. */
export const SURFACE_SHAFT_END = SURFACE_CUT_Y + SCREEN_H / 2 + 32;
export const HALL_SHAFT_TOP = HALL_CUT_Y - SCREEN_H / 2 - 32;

/** Draw order, back to front. */
export const Depth = {
  earth: -40,
  sky: -36,
  bgFar1: -35,
  fogBack: -34,
  bgFar2: -33,
  bgMid: -32,
  fogFront: -31,
  /** Deep teal haze patches, so the fog isn't all white. */
  fogDark: -30.5,
  tunnel: -20,
  /** Player inside earth: above tunnels, under ground and walls. */
  playerBuried: -15,
  /** Floor props and posts: behind the moss edge so it hides their bases. */
  behindGround: -12,
  shell: -10,
  exhibit: -8,
  /** Player falling through open air during travel. */
  playerInAir: -6,
  block: -3,
  player: 10,
  /** Grass blades in front of the player's feet: they walk through the grass. */
  grassFront: 12,
  /** Lower row of mossy mounds below the walkable line. */
  groundFront: 15,
  /** Thin mist between the ground and the front plants. */
  fogNear: 16,
  /** Big dark plants standing in front of the ground. */
  fgPlants: 17,
  fg: 20,
  vignette: 90,
  ui: 100,
} as const;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function contains(r: Rect, x: number, y: number) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}
