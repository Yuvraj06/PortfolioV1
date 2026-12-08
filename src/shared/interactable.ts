import type Phaser from 'phaser';

/** Something the player can stand at and trigger with a key, or just by touching it. */
export interface Interactable {
  sensor: Phaser.Geom.Rectangle;
  prompt: string;
  promptX: number;
  promptY: number;
  /** 'e' fires on press; 'right' fires while held (walking into a tunnel); 'auto' fires on touch (falling into a pit). */
  key: 'e' | 'right' | 'auto';
  needsGround: boolean;
  run: () => void;
}
