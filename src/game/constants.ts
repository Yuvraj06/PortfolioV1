// Shared sizing/physics constants for the game.
// The world itself (size, ground line, colliders) is derived from the World 1-1
// stage rip — see src/game/worldData.ts. GAME_HEIGHT must stay equal to
// WORLD.screenHeight so one camera view is exactly one NES screen.
export const TILE_SIZE = 32;
export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 480;

export const GRAVITY_Y = 900;
export const MOVE_SPEED = 200;
export const JUMP_VELOCITY = -450;
