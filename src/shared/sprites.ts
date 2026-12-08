import type Phaser from 'phaser';
import { PLANT_SHEETS, ROOM_PROPS, WIZARD } from './mossyArt';

/**
 * Every sprite the game draws lives in public/sprites/ as a plain PNG, so art
 * can be swapped by replacing a file — no code change, as long as the new file
 * keeps the same size (see public/sprites/README.md).
 *
 * All art lives in mossy/ and is made by tools/build_mossy.py, already at
 * game size (shown at scale 1, except where noted): the Mossy Cavern pack plus
 * AI-made props run through a matching pass.
 */
const BASE = `${import.meta.env.BASE_URL}sprites/`;


export const SpriteKey = {
  player: 'player',
  stone: 'stone',
  board: 'board',
  lantern: 'lantern',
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
  /** Project screen frame, saved at 3x for the zoom-in. */
  frame: 'frame',
} as const;

/** Small ground decorations, picked at random when dressing a floor. */
export const PROP_KEYS = {
  rocks: [0, 1, 2].map((i) => `rock-${i}`),
  plants: Array.from({ length: 14 }, (_, i) => `plant-${i}`),
  tufts: [0, 1, 2, 3].map((i) => `tuft-${i}`),
  mounds: [0, 1, 2].map((i) => `mound-${i}`),
  clumps: [0, 1].map((i) => `clump-${i}`),
  hangs: [0, 1].map((i) => `hang-${i}`),
};

/** Loads every sprite once. Called from the boot scene only. */
export function loadAllSprites(scene: Phaser.Scene) {
  const load = scene.load;
  load.setPath(BASE);

  load.spritesheet(SpriteKey.player, 'mossy/wizard.png', {
    frameWidth: WIZARD.frameWidth,
    frameHeight: WIZARD.frameHeight,
  });

  const images: [string, string][] = [
    [SpriteKey.stone, 'mossy/surface/stone.png'],
    [SpriteKey.board, 'mossy/surface/board.png'],
    [SpriteKey.lantern, 'mossy/surface/lantern.png'],
    [SpriteKey.frame, 'mossy/surface/frame.png'],
    [SpriteKey.iconEmail, 'mossy/surface/icon-email.png'],
    [SpriteKey.iconLinkedin, 'mossy/surface/icon-linkedin.png'],
    [SpriteKey.iconResume, 'mossy/surface/icon-resume.png'],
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
  ];
  images.forEach(([key, path]) => load.image(key, path));
  [...PROP_KEYS.rocks, ...PROP_KEYS.plants, ...PROP_KEYS.tufts, ...PROP_KEYS.mounds, ...PROP_KEYS.clumps, ...PROP_KEYS.hangs].forEach((key) => load.image(key, `mossy/props/${key}.png`));

  Object.entries(PLANT_SHEETS).forEach(([key, sheet]) =>
    load.spritesheet(key, `mossy/plants/${key}.png`, { frameWidth: sheet.frameWidth, frameHeight: sheet.frameHeight }),
  );

  Object.entries(ROOM_PROPS).forEach(([theme, props]) =>
    props.forEach((p) => load.image(roomPropKey(theme, p.key), `mossy/rooms/${theme}/${p.key}.png`)),
  );

  load.setPath('');
}

/** Texture key of a themed room prop (see ROOM_PROPS). */
export function roomPropKey(theme: string, key: string) {
  return `room-${theme}-${key}`;
}
