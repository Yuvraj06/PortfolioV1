import Phaser from 'phaser';

/**
 * Shared bus between Phaser scenes and React UI (modals, HUD).
 * A scene emits 'projectView' when the player interacts with a pedestal;
 * React emits 'modalClosed' back so the scene can unlock player input.
 */
export const gameEvents = new Phaser.Events.EventEmitter();

export const GameEvent = {
  ProjectView: 'projectView',
  ModalClosed: 'modalClosed',
} as const;
