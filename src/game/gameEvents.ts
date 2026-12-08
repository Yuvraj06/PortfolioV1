import Phaser from 'phaser';

/**
 * Shared bus between the Phaser world and the React UI.
 * - Start: React → game, the title screen's Play was chosen.
 * - ProjectView: game → React, the project now shown on a zoomed-in screen
 *   (or null when zoomed back out). React mirrors it in a screen-reader-only
 *   region; everything visible happens on the in-game screen itself.
 */
export const gameEvents = new Phaser.Events.EventEmitter();

export const GameEvent = {
  Start: 'start',
  ProjectView: 'projectView',
} as const;

/** Lets the world know Play was already chosen if it is (re)created afterwards. */
export const gameState = { started: false };

/**
 * The title screen's TV and the game camera zoom in together. While the title
 * is up the camera shows the first screen at this zoom, which is exactly the
 * size of the TV's glass; Play animates both to full size over TITLE_ZOOM_MS.
 */
export const TITLE_ZOOM = 0.62;
export const TITLE_ZOOM_MS = 1100;

export function startGame() {
  gameState.started = true;
  gameEvents.emit(GameEvent.Start);
}
