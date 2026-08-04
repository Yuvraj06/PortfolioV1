import Phaser from 'phaser';
import marioSheetUrl from '../sprites/NES - Super Mario Bros. - Playable Characters - Mario & Luigi.png';

export const MARIO_SHEET_KEY = 'mario-sheet';

const IDLE_FRAME = 'mario-idle';
const WALK1_FRAME = 'mario-walk1';
const WALK2_FRAME = 'mario-walk2';
const WALK3_FRAME = 'mario-walk3';
const JUMP_FRAME = 'mario-jump';
const WALK_ANIM = 'mario-walk';

// Exact pixel bounds of the "Small Mario" row, right-facing poses (verified
// by pixel-scanning the sheet — see conversation history). Each frame is a
// native 16x16 NES tile at y=8; only x differs per pose.
const FRAME_Y = 8;
const FRAME_SIZE = 16;
const IDLE_SRC = { x: 0, y: FRAME_Y, w: FRAME_SIZE, h: FRAME_SIZE };
const WALK1_SRC = { x: 20, y: FRAME_Y, w: FRAME_SIZE, h: FRAME_SIZE };
const WALK2_SRC = { x: 38, y: FRAME_Y, w: FRAME_SIZE, h: FRAME_SIZE };
const WALK3_SRC = { x: 56, y: FRAME_Y, w: FRAME_SIZE, h: FRAME_SIZE };
const JUMP_SRC = { x: 96, y: FRAME_Y, w: FRAME_SIZE, h: FRAME_SIZE };

// The sheet is native NES 16px scale; this project's tiles are 32px, so
// Mario is displayed at 2x to match (same convention as the pipe sprite).
export const MARIO_SCALE = 2;

export function loadMarioSheet(scene: Phaser.Scene) {
  scene.load.image(MARIO_SHEET_KEY, marioSheetUrl);
}

export function registerMarioAnimations(scene: Phaser.Scene) {
  const texture = scene.textures.get(MARIO_SHEET_KEY);
  const addFrame = (name: string, src: { x: number; y: number; w: number; h: number }) => {
    if (!texture.has(name)) {
      texture.add(name, 0, src.x, src.y, src.w, src.h);
    }
  };
  addFrame(IDLE_FRAME, IDLE_SRC);
  addFrame(WALK1_FRAME, WALK1_SRC);
  addFrame(WALK2_FRAME, WALK2_SRC);
  addFrame(WALK3_FRAME, WALK3_SRC);
  addFrame(JUMP_FRAME, JUMP_SRC);

  if (!scene.anims.exists(WALK_ANIM)) {
    scene.anims.create({
      key: WALK_ANIM,
      frames: [WALK1_FRAME, WALK2_FRAME, WALK3_FRAME].map((frame) => ({ key: MARIO_SHEET_KEY, frame })),
      frameRate: 8,
      repeat: -1,
    });
  }
}

/** Swaps the player's visible pose based on movement state — walk loops, idle/jump are static frames. */
export function updateMarioAnimation(player: Phaser.Physics.Arcade.Sprite, onGround: boolean, moving: boolean) {
  if (!onGround) {
    if (player.anims.isPlaying) player.anims.stop();
    player.setTexture(MARIO_SHEET_KEY, JUMP_FRAME);
  } else if (moving) {
    player.anims.play(WALK_ANIM, true);
  } else {
    if (player.anims.isPlaying) player.anims.stop();
    player.setTexture(MARIO_SHEET_KEY, IDLE_FRAME);
  }
}

export const MARIO_IDLE_FRAME = IDLE_FRAME;
