import Phaser from 'phaser';
import { PLANT_SHEETS } from './mossyArt';

/**
 * Every sprite the game draws lives in public/sprites/ as a plain PNG, so art
 * can be swapped by replacing a file — no code change, as long as the new file
 * keeps the same size (see public/sprites/README.md).
 *
 * Two kinds of art:
 * - mossy/: painted art baked from the Mossy Cavern pack by
 *   tools/build_mossy.py, already at game size (shown at scale 1).
 * - everything else: small pixel sprites drawn at native size and shown at
 *   SPRITE_SCALE with nearest-neighbour filtering so they stay crisp.
 */
export const SPRITE_SCALE = 2;

const BASE = `${import.meta.env.BASE_URL}sprites/`;

/** Frame size of each pose in the player strip. */
export const PLAYER_FRAME = { width: 16, height: 16 };

export const SpriteKey = {
  player: 'player',
  qblock: 'qblock',
  board: 'board',
  flagpole: 'flagpole',
  iconEmail: 'icon-email',
  iconLinkedin: 'icon-linkedin',
  iconResume: 'icon-resume',

  bgFar1: 'bg-far1',
  bgFar2: 'bg-far2',
  bgMid: 'bg-mid',
  fogBack: 'fog-back',
  fogFront: 'fog-front',
  fg: 'fg',
  fgPlants: 'fg-plants',
  fogNear: 'fog-near',
  fogDark: 'fog-dark',
  grassFront: 'grass-front',
  glow: 'glow',
  vignette: 'vignette',
  mossTop: 'moss-top',
  mossBottom: 'moss-bottom',
  mossLeft: 'moss-left',
  mossRight: 'moss-right',
  mossCornerL: 'moss-corner-l',
  mossCornerR: 'moss-corner-r',
  tunnelV: 'tunnel-v',
  tunnelH: 'tunnel-h',
  exhibitFrame: 'exhibit-frame',
  post: 'post',
} as const;

/** Small ground decorations, picked at random when dressing a floor. */
export const PROP_KEYS = {
  rocks: [0, 1, 2].map((i) => `rock-${i}`),
  plants: Array.from({ length: 14 }, (_, i) => `plant-${i}`),
  tufts: [0, 1, 2, 3].map((i) => `tuft-${i}`),
  mounds: [0, 1, 2].map((i) => `mound-${i}`),
};

const PIXEL_KEYS: string[] = [
  SpriteKey.player,
  SpriteKey.qblock,
  SpriteKey.board,
  SpriteKey.flagpole,
  SpriteKey.iconEmail,
  SpriteKey.iconLinkedin,
  SpriteKey.iconResume,
];

/** Loads every sprite once. Called from the boot scene only. */
export function loadAllSprites(scene: Phaser.Scene) {
  const load = scene.load;
  load.setPath(BASE);

  load.spritesheet(SpriteKey.player, 'player/player.png', {
    frameWidth: PLAYER_FRAME.width,
    frameHeight: PLAYER_FRAME.height,
  });

  const images: [string, string][] = [
    [SpriteKey.qblock, 'overworld/qblock.png'],
    [SpriteKey.board, 'overworld/board.png'],
    [SpriteKey.flagpole, 'world/flagpole.png'],
    [SpriteKey.iconEmail, 'icons/email.png'],
    [SpriteKey.iconLinkedin, 'icons/linkedin.png'],
    [SpriteKey.iconResume, 'icons/resume.png'],
    [SpriteKey.bgFar1, 'mossy/bg-far1.png'],
    [SpriteKey.bgFar2, 'mossy/bg-far2.png'],
    [SpriteKey.bgMid, 'mossy/bg-mid.png'],
    [SpriteKey.fogBack, 'mossy/fog-back.png'],
    [SpriteKey.fogFront, 'mossy/fog-front.png'],
    [SpriteKey.fg, 'mossy/fg.png'],
    [SpriteKey.fgPlants, 'mossy/fg-plants.png'],
    [SpriteKey.fogNear, 'mossy/fog-near.png'],
    [SpriteKey.fogDark, 'mossy/fog-dark.png'],
    [SpriteKey.grassFront, 'mossy/grass-front.png'],
    [SpriteKey.glow, 'mossy/glow.png'],
    [SpriteKey.vignette, 'mossy/vignette.png'],
    [SpriteKey.mossTop, 'mossy/moss-top.png'],
    [SpriteKey.mossBottom, 'mossy/moss-bottom.png'],
    [SpriteKey.mossLeft, 'mossy/moss-left.png'],
    [SpriteKey.mossRight, 'mossy/moss-right.png'],
    [SpriteKey.mossCornerL, 'mossy/moss-corner-l.png'],
    [SpriteKey.mossCornerR, 'mossy/moss-corner-r.png'],
    [SpriteKey.tunnelV, 'mossy/tunnel-v.png'],
    [SpriteKey.tunnelH, 'mossy/tunnel-h.png'],
    [SpriteKey.exhibitFrame, 'mossy/exhibit-frame.png'],
    [SpriteKey.post, 'mossy/props/post.png'],
  ];
  images.forEach(([key, path]) => load.image(key, path));
  [...PROP_KEYS.rocks, ...PROP_KEYS.plants, ...PROP_KEYS.tufts, ...PROP_KEYS.mounds].forEach((key) => load.image(key, `mossy/props/${key}.png`));

  Object.entries(PLANT_SHEETS).forEach(([key, sheet]) =>
    load.spritesheet(key, `mossy/plants/${key}.png`, { frameWidth: sheet.frameWidth, frameHeight: sheet.frameHeight }),
  );

  load.setPath('');
}

/** The game renders smooth; the leftover pixel sprites switch to crisp filtering. */
export function applyPixelFilter(scene: Phaser.Scene) {
  PIXEL_KEYS.forEach((key) => scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST));
}
