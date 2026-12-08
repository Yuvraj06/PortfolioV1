import Phaser from 'phaser';
import { SPRITE_SCALE, SpriteKey } from './sprites';

// Frame order in public/sprites/player/player.png.
const IDLE = 0;
const WALK_FRAMES = [1, 2, 3];
const JUMP = 4;
const WALK_ANIM = 'player-walk';

export function registerPlayerAnimations(scene: Phaser.Scene) {
  if (scene.anims.exists(WALK_ANIM)) return;
  scene.anims.create({
    key: WALK_ANIM,
    frames: scene.anims.generateFrameNumbers(SpriteKey.player, { frames: WALK_FRAMES }),
    frameRate: 8,
    repeat: -1,
  });
}

/** Creates the player sprite with its physics body, colliding with `ground`. */
export function createPlayer(
  scene: Phaser.Scene,
  x: number,
  y: number,
  ground: Phaser.Physics.Arcade.StaticGroup,
) {
  registerPlayerAnimations(scene);
  const player = scene.physics.add.sprite(x, y, SpriteKey.player, IDLE);
  player.setScale(SPRITE_SCALE);
  player.setCollideWorldBounds(true);
  scene.physics.add.collider(player, ground);
  return player;
}

/** Swaps the visible pose based on movement state. */
export function updatePlayerAnimation(player: Phaser.Physics.Arcade.Sprite, onGround: boolean, moving: boolean) {
  if (!onGround) {
    player.anims.stop();
    player.setFrame(JUMP);
  } else if (moving) {
    player.anims.play(WALK_ANIM, true);
  } else {
    player.anims.stop();
    player.setFrame(IDLE);
  }
}
