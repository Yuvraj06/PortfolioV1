import Phaser from 'phaser';
import { WIZARD } from './mossyArt';
import { SpriteKey } from './sprites';

/**
 * The player is the BlueWizard from the Mossy Cavern pack: one sheet with
 * idle, walk and jump (see tools/build_mossy.py), shown at 1x.
 */
const ANIM = { idle: 'wizard-idle', walk: 'wizard-walk', jump: 'wizard-jump' } as const;

/** From the sprite's centre down to its feet. Travel end points use this to land on the ground. */
export const PLAYER_HALF_H = WIZARD.frameHeight / 2;
/** Pose held while riding a tunnel: mid-jump, robe tucked. */
export const PLAYER_TRAVEL_FRAME = WIZARD.anims.jump.start + 4;

// Collision box: narrower than the art (hat brim and robe flare stick out)
// and level with the feet.
const BODY_W = 18;
const BODY_H = 44;

export function registerPlayerAnimations(scene: Phaser.Scene) {
  (Object.keys(ANIM) as (keyof typeof ANIM)[]).forEach((name) => {
    if (scene.anims.exists(ANIM[name])) return;
    const range = WIZARD.anims[name];
    scene.anims.create({
      key: ANIM[name],
      frames: scene.anims.generateFrameNumbers(SpriteKey.player, { start: range.start, end: range.end }),
      frameRate: range.fps,
      // The jump plays once and holds its last frame until landing.
      repeat: name === 'jump' ? 0 : -1,
    });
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
  const player = scene.physics.add.sprite(x, y, SpriteKey.player, WIZARD.anims.idle.start);
  (player.body as Phaser.Physics.Arcade.Body)
    .setSize(BODY_W, BODY_H)
    .setOffset((WIZARD.frameWidth - BODY_W) / 2, WIZARD.frameHeight - BODY_H);
  player.setCollideWorldBounds(true);
  player.play(ANIM.idle);
  scene.physics.add.collider(player, ground);
  return player;
}

/** Swaps the animation based on movement state. */
export function updatePlayerAnimation(player: Phaser.Physics.Arcade.Sprite, onGround: boolean, moving: boolean) {
  const current = player.anims.currentAnim?.key;
  if (!onGround) {
    // Start the jump once per time in the air, then let it hold its last frame.
    if (current !== ANIM.jump) player.play(ANIM.jump);
  } else if (moving) {
    if (current !== ANIM.walk || !player.anims.isPlaying) player.play(ANIM.walk);
  } else if (current !== ANIM.idle || !player.anims.isPlaying) {
    player.play(ANIM.idle);
  }
}
