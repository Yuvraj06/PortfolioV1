import Phaser from 'phaser';
import { JUMP_VELOCITY, MOVE_SPEED } from './constants';
import { updatePlayerAnimation } from '../shared/player';

export interface PlayerKeys {
  cursors: Phaser.Types.Input.Keyboard.CursorKeys;
  keyA: Phaser.Input.Keyboard.Key;
  keyD: Phaser.Input.Keyboard.Key;
  keyW: Phaser.Input.Keyboard.Key;
  keyE: Phaser.Input.Keyboard.Key;
}

export function createPlayerKeys(input: Phaser.Input.InputPlugin): PlayerKeys {
  return {
    cursors: input.keyboard!.createCursorKeys(),
    keyA: input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
    keyD: input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    keyW: input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
    keyE: input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.E),
  };
}

/** Shared left/right/jump handling used by every scene the player can walk around in. */
export function updatePlayerMovement(
  player: Phaser.Physics.Arcade.Sprite,
  keys: PlayerKeys,
  locked: boolean,
) {
  const body = player.body as Phaser.Physics.Arcade.Body;

  if (locked) {
    player.setVelocityX(0);
    return;
  }

  const left = keys.cursors.left.isDown || keys.keyA.isDown;
  const right = keys.cursors.right.isDown || keys.keyD.isDown;
  // Up is deliberately not a jump key — it is how you ride a pipe back up, and
  // the player lands standing on that pipe.
  const jump = keys.keyW.isDown || keys.cursors.space.isDown;

  if (left) {
    player.setVelocityX(-MOVE_SPEED);
    player.setFlipX(true);
  } else if (right) {
    player.setVelocityX(MOVE_SPEED);
    player.setFlipX(false);
  } else {
    player.setVelocityX(0);
  }

  const onGround = body.blocked.down || body.touching.down;
  if (jump && onGround) {
    player.setVelocityY(JUMP_VELOCITY);
  }

  updatePlayerAnimation(player, onGround, left || right);
}
