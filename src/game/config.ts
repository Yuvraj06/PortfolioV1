import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, GRAVITY_Y, RENDER_SCALE } from './constants';
import { BootScene } from './scenes/BootScene';
import { WorldScene } from './scenes/WorldScene';

export function createGameConfig(parent: HTMLElement): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent,
    // Drawn larger than the world's screen size so it stays sharp; the camera
    // zooms in by RENDER_SCALE to compensate (see WorldScene.setView).
    width: GAME_WIDTH * RENDER_SCALE,
    height: GAME_HEIGHT * RENDER_SCALE,
    // Painted art scales smoothly.
    pixelArt: false,
    antialias: true,
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: GRAVITY_Y },
        debug: false,
      },
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    // Same near-black navy as the vignette's edge, so letterbox bars blend in.
    backgroundColor: '#020a12',
    scene: [BootScene, WorldScene],
  };
}
