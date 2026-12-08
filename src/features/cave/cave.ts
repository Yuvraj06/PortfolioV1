import Phaser from 'phaser';
import { Depth, SCREEN_W, type Rect } from '../../shared/layout';
import { BAND_W, MID_MOUNDS, MID_TRUNKS, PLANT_SHEETS, type PlantKey } from '../../shared/mossyArt';
import { PROP_KEYS, SpriteKey } from '../../shared/sprites';
import { fadeRect, solidRect } from '../../shared/solid';

/** The moss strip's leaves rise this far above the walkable line. */
const MOSS_RISE = 18;
/** Walkable line inside a 480px-tall cave area (surface and rooms alike). */
const FLOOR_IN_BAND = 416;
/** How far the front grass strip's top sits above the walkable line. */
const GRASS_RISE = 44;
/** Plant animations play slower than the pack's frame rate: calmer, more like drifting underwater. */
const ANIM_SPEED = 0.7;

/** Parallax speed of the mid layer; its plants must match it to stay beside its mounds. */
const MID_FACTOR = 0.55;
const BACK_PLANT_TINT = 0x6aa6ac;

interface BandSpec {
  key: string;
  depth: number;
  /** 0 = pinned to the screen, 1 = moves with the world, >1 = faster (foreground). */
  factor: number;
  /** Extra drift in px/s, for fog. */
  drift?: number;
  alpha?: number;
}

const BANDS: BandSpec[] = [
  { key: SpriteKey.bgFar1, depth: Depth.bgFar1, factor: 0.12 },
  { key: SpriteKey.fogBack, depth: Depth.fogBack, factor: 0.2, drift: 7 },
  { key: SpriteKey.bgFar2, depth: Depth.bgFar2, factor: 0.3 },
  { key: SpriteKey.bgMid, depth: Depth.bgMid, factor: MID_FACTOR },
  { key: SpriteKey.fogFront, depth: Depth.fogFront, factor: 0.7, drift: 14, alpha: 0.9 },
  { key: SpriteKey.fogDark, depth: Depth.fogDark, factor: 0.8, drift: -9 },
  { key: SpriteKey.fogNear, depth: Depth.fogNear, factor: 1.1, drift: 18, alpha: 0.5 },
  { key: SpriteKey.fgPlants, depth: Depth.fgPlants, factor: 1.2 },
  { key: SpriteKey.fg, depth: Depth.fg, factor: 1.45 },
];

/** One repeating strip of art that scrolls at its own speed. Clipped to its rect. */
class ParallaxBand {
  private sprite: Phaser.GameObjects.TileSprite;
  private spec: BandSpec;
  private drifted = 0;

  constructor(scene: Phaser.Scene, rect: Rect, spec: BandSpec) {
    this.spec = spec;
    this.sprite = scene.add
      .tileSprite(rect.x, rect.y, rect.w, rect.h, spec.key)
      .setOrigin(0)
      .setDepth(spec.depth)
      .setAlpha(spec.alpha ?? 1);
  }

  /**
   * A tile sprite moves with the world; shifting its texture by
   * camX * (factor - 1) makes the art appear to move at `factor`.
   */
  update(camX: number, dt: number) {
    this.drifted += ((this.spec.drift ?? 0) * dt) / 1000;
    this.sprite.tilePositionX = Math.round(camX * (this.spec.factor - 1) + this.drifted);
  }
}

export interface CaveBackdrop {
  update: (camX: number, dt: number) => void;
}

/**
 * Fills a 480px-tall area with the layered cave: teal glow, two far cave
 * walls, thick cyan fog, a mid layer, more fog, a thin mist in front of the
 * ground, big dark plants, and navy hanging leaves.
 * Each layer scrolls at its own speed (parallax).
 */
export function buildCaveBackdrop(scene: Phaser.Scene, rect: Rect): CaveBackdrop {
  const sky = scene.add.graphics().setDepth(Depth.sky);
  sky.fillGradientStyle(0x0b3442, 0x0b3442, 0x237a86, 0x237a86, 1);
  sky.fillRect(rect.x, rect.y, rect.w, rect.h);

  const bands = BANDS.map((spec) => new ParallaxBand(scene, rect, spec));
  PLANT_LAYERS.forEach((layer) => addPlantLayer(scene, rect, layer));
  // Plants at the foot of the mounds and trunks painted into the mid band.
  addAnchoredPlants(scene, rect, [...MID_MOUNDS, ...MID_TRUNKS], MID_PLANTS);
  return { update: (camX, dt) => bands.forEach((b) => b.update(camX, dt)) };
}

interface PlantLayer {
  depth: number;
  /** Parallax speed, same meaning as a band's factor. */
  factor: number;
  /** Average gap between plants, in screen pixels. */
  spacing: number;
  scale: [number, number];
  tint: number;
  alpha: number;
  /** How far below the walkable line the plants stand. */
  sink: number;
}

/** Animated plants living in the parallax layers, not just on the floor. */
const PLANT_LAYERS: PlantLayer[] = [
  // Back: in the mid layer, washed out by the ground fog in front of them.
  { depth: Depth.bgMid + 0.5, factor: MID_FACTOR, spacing: 300, scale: [1.2, 1.7], tint: BACK_PLANT_TINT, alpha: 0.85, sink: 6 },
  // Front: big dark silhouettes with the front plant band.
  { depth: Depth.fgPlants + 0.5, factor: 1.2, spacing: 420, scale: [1.9, 2.5], tint: 0x0e2030, alpha: 1, sink: 64 },
];

/**
 * A sprite with scrollFactor f shows at (x - camX * f). The camera only ever
 * rests on whole screens inside `rect`, so spreading plants over
 * [camMin * f, camMax * f + SCREEN] fills every view of this area.
 */
function addPlantLayer(scene: Phaser.Scene, rect: Rect, layer: PlantLayer) {
  const rng = new Phaser.Math.RandomDataGenerator([`plants-${rect.x}-${rect.y}-${layer.depth}`]);
  const camMin = Math.floor(rect.x / SCREEN_W) * SCREEN_W;
  const camMax = Math.max(camMin, Math.ceil((rect.x + rect.w) / SCREEN_W) * SCREEN_W - SCREEN_W);
  const groundY = rect.y + FLOOR_IN_BAND;
  const keys = [...SWAY, ...SWAY, ...FLOWERS, 'poison' as PlantKey];
  for (
    let x = camMin * layer.factor + rng.between(0, layer.spacing);
    x < camMax * layer.factor + SCREEN_W;
    x += layer.spacing * rng.realInRange(0.6, 1.4)
  ) {
    const key = rng.pick(keys);
    scene.add
      .sprite(x, groundY + layer.sink, key)
      .setOrigin(0.5, 1)
      .setScrollFactor(layer.factor, 1)
      .setScale(rng.realInRange(...layer.scale))
      .setFlipX(rng.frac() < 0.5)
      .setTint(layer.tint)
      .setAlpha(layer.alpha)
      .setDepth(layer.depth)
      .play({ key, startFrame: rng.between(0, PLANT_SHEETS[key].frames - 1), timeScale: rng.realInRange(0.85, 1.15) });
  }
}

interface AnchoredPlants {
  factor: number;
  depth: number;
  tint: number;
  alpha: number;
  scale: [number, number];
  /** On the shape's ridge, or at its foot on the ground. */
  onTop: boolean;
  /** Share of shapes that get a plant. */
  chance: number;
}

const MID_PLANTS: AnchoredPlants = {
  factor: MID_FACTOR,
  depth: Depth.bgMid + 0.5,
  tint: BACK_PLANT_TINT,
  alpha: 0.85,
  scale: [1.1, 1.5],
  onTop: false,
  chance: 0.65,
};

/**
 * Plants glued to shapes painted into a band. A band pixel u shows at
 * (u + rect.x - camX * f), and so does a sprite with scrollFactor f at
 * x = u + rect.x, so matching sprites move with the art.
 */
function addAnchoredPlants(scene: Phaser.Scene, rect: Rect, anchors: [number, number, number][], o: AnchoredPlants) {
  const rng = new Phaser.Math.RandomDataGenerator([`anchors-${rect.x}-${rect.y}-${o.depth}-${o.onTop}`]);
  const camMin = Math.floor(rect.x / SCREEN_W) * SCREEN_W;
  const camMax = Math.max(camMin, Math.ceil((rect.x + rect.w) / SCREEN_W) * SCREEN_W - SCREEN_W);
  const from = camMin * o.factor - 200;
  const to = camMax * o.factor + SCREEN_W + 200;
  for (let k = Math.floor((from - rect.x) / BAND_W); rect.x + k * BAND_W < to; k++) {
    anchors.forEach(([u, width, top]) => {
      if (rng.frac() > o.chance) return;
      let x: number;
      let y: number;
      if (o.onTop) {
        // Near the crown of the dome, sinking a little lower toward its sides.
        const off = rng.realInRange(-0.18, 0.18);
        x = u + off * width;
        y = rect.y + top + 12 + (off / 0.5) ** 2 * 60;
      } else {
        x = u + (rng.frac() < 0.5 ? -1 : 1) * width * rng.realInRange(0.3, 0.45);
        y = rect.y + FLOOR_IN_BAND + 8;
      }
      x += rect.x + k * BAND_W;
      if (x < from || x > to) return;
      const key = rng.pick([...SWAY, ...SWAY, ...FLOWERS]);
      scene.add
        .sprite(x, y, key)
        .setOrigin(0.5, 1)
        .setScrollFactor(o.factor, 1)
        .setScale(rng.realInRange(...o.scale))
        .setFlipX(rng.frac() < 0.5)
        .setTint(o.tint)
        .setAlpha(o.alpha)
        .setDepth(o.depth)
        .play({ key, startFrame: rng.between(0, PLANT_SHEETS[key].frames - 1), timeScale: rng.realInRange(0.85, 1.15) });
    });
  }
}

/** Mossy floor edge from x0 to x1, solid black underneath; the walkable line is groundY. */
export function drawMossFloor(scene: Phaser.Scene, x0: number, x1: number, groundY: number) {
  if (x1 <= x0) return;
  // The ground fades smoothly into solid black below, instead of meeting a
  // hard-edged black block.
  solidRect(scene, x0, groundY + 46, x1 - x0, 64, 0x000000).setDepth(Depth.shell - 0.5);
  fadeRect(scene, x0, groundY + 6, x1 - x0, 42, 0x000000).setDepth(Depth.shell + 0.1);
  scene.add
    .tileSprite(x0, groundY - MOSS_RISE, x1 - x0, 64, SpriteKey.mossTop)
    .setOrigin(0)
    .setTilePosition(x0, 0)
    .setDepth(Depth.shell);
  // Grass in front of the player; the moss edge above is behind them.
  scene.add
    .tileSprite(x0, groundY - GRASS_RISE, x1 - x0, 48, SpriteKey.grassFront)
    .setOrigin(0)
    .setTilePosition(x0 * 0.73, 0)
    .setDepth(Depth.grassFront);
}

/** Rounded moss lips on both sides of a hole in the floor. */
export function drawPitLips(scene: Phaser.Scene, left: number, right: number, groundY: number) {
  scene.add.image(left + 22, groundY - MOSS_RISE, SpriteKey.mossCornerR).setOrigin(1, 0).setDepth(Depth.shell);
  scene.add.image(right - 22, groundY - MOSS_RISE, SpriteKey.mossCornerL).setOrigin(0, 0).setDepth(Depth.shell);
}

const SWAY: PlantKey[] = ['sway-1', 'sway-2', 'sway-3', 'sway-4', 'sway-5', 'sway-6', 'sway-7', 'sway-wind'];
const FLOWERS: PlantKey[] = ['flower-1', 'flower-2'];
const JUMPERS: PlantKey[] = ['jumper-1', 'jumper-2'];
/** Where a blue flower's glowing head sits inside its frame (it leans left). */
const FLOWER_HEAD = { x: 0.22, y: 0.14 };

/** Creates the looping plant animations once per game. */
export function registerPlantAnims(scene: Phaser.Scene) {
  (Object.keys(PLANT_SHEETS) as PlantKey[]).forEach((key) => {
    if (scene.anims.exists(key)) return;
    scene.anims.create({
      key,
      // Only the real frames: the sheet's last row can have empty padding cells.
      frames: scene.anims.generateFrameNumbers(key, { start: 0, end: PLANT_SHEETS[key].frames - 1 }),
      frameRate: PLANT_SHEETS[key].fps * ANIM_SPEED,
      repeat: -1,
    });
  });
}

/**
 * Dresses a floor. Behind its moss edge: rocks, moss tufts, still plants, and
 * animated ones (swaying grass, glowing blue flowers, the odd poison or jump
 * plant), each starting at a random frame and speed so nothing moves in sync.
 * In front, just under the walkable line: a lower row of black mossy mounds.
 * Seeded, so the same layout comes back every visit. `avoid` keeps spans clear
 * (pits, exhibits, tunnels).
 */
export function dressFloor(
  scene: Phaser.Scene,
  seed: string,
  x0: number,
  x1: number,
  groundY: number,
  avoid: [number, number][],
  avoidFront: [number, number][] = avoid,
) {
  const rng = new Phaser.Math.RandomDataGenerator([seed]);
  const clear = (spans: [number, number][], a: number, b: number) => !spans.some(([l, r]) => b > l && a < r);
  const fits = (obj: { x: number; displayWidth: number }) =>
    clear(avoid, obj.x - obj.displayWidth / 2, obj.x + obj.displayWidth / 2);
  const every = (step: number, fn: (x: number) => void) => {
    for (let x = x0 + rng.between(0, step); x < x1; x += step * rng.realInRange(0.6, 1.4)) fn(x);
  };

  const still = (keys: string[], step: number) =>
    every(step, (x) => {
      const img = scene.add.image(x, groundY + 10, rng.pick(keys)).setOrigin(0.5, 1).setDepth(Depth.behindGround);
      img.setScale(rng.realInRange(0.8, 1.2)).setFlipX(rng.frac() < 0.5);
      if (!fits(img)) img.destroy();
    });

  const alive = (keys: PlantKey[], step: number, onPlaced?: (s: Phaser.GameObjects.Sprite) => void) =>
    every(step, (x) => {
      const key = rng.pick(keys);
      const sprite = scene.add.sprite(x, groundY + 10, key).setOrigin(0.5, 1).setDepth(Depth.behindGround);
      sprite.setScale(rng.realInRange(0.85, 1.2)).setFlipX(rng.frac() < 0.5);
      if (!fits(sprite)) {
        sprite.destroy();
        return;
      }
      sprite.play({ key, startFrame: rng.between(0, PLANT_SHEETS[key].frames - 1), timeScale: rng.realInRange(0.85, 1.15) });
      onPlaced?.(sprite);
    });

  still(PROP_KEYS.rocks, 480);
  still(PROP_KEYS.tufts, 180);
  still(PROP_KEYS.plants, 240);
  alive(SWAY, 360);
  alive(FLOWERS, 1000, (flower) => addGlow(scene, flower, rng));
  alive(['poison'], 2400);
  alive(JUMPERS, 1800);

  for (let x = x0 + rng.between(40, 160); x < x1; x += rng.between(200, 320)) {
    const img = scene.add
      .image(x, groundY + rng.between(26, 44), rng.pick(PROP_KEYS.mounds))
      .setOrigin(0.5, 0)
      .setDepth(Depth.groundFront);
    img.setScale(rng.realInRange(0.55, 0.9)).setFlipX(rng.frac() < 0.5);
    const half = img.displayWidth / 2;
    if (x - half < x0 - 40 || x + half > x1 + 40 || !clear(avoidFront, x - half, x + half)) img.destroy();
  }
}

/** Soft pulsing light on a blue flower's head. */
function addGlow(scene: Phaser.Scene, flower: Phaser.GameObjects.Sprite, rng: Phaser.Math.RandomDataGenerator) {
  const fx = flower.flipX ? 1 - FLOWER_HEAD.x : FLOWER_HEAD.x;
  const x = flower.x + (fx - 0.5) * flower.displayWidth;
  const y = flower.y - (1 - FLOWER_HEAD.y) * flower.displayHeight;
  addLight(scene, x, y, 1.1, rng.between(1600, 2400));
}

/** A soft cyan light that breathes in and out. Used on glowing flowers, eyes, lanterns. */
export function addLight(scene: Phaser.Scene, x: number, y: number, scale: number, period = 2000, tint = 0x8fefff) {
  const light = scene.add
    .image(x, y, SpriteKey.glow)
    .setTint(tint)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setScale(scale)
    .setAlpha(0.35)
    .setDepth(Depth.behindGround + 0.1);
  scene.tweens.add({
    targets: light,
    alpha: 0.65,
    scale: scale * 1.22,
    duration: period,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
  });
  return light;
}

/**
 * Plants hanging upside down from a ceiling, their roots tucked behind its
 * moss edge. Seeded like dressFloor.
 */
export function dressCeiling(
  scene: Phaser.Scene,
  seed: string,
  x0: number,
  x1: number,
  ceilingY: number,
  avoid: [number, number][],
) {
  const rng = new Phaser.Math.RandomDataGenerator([seed]);
  for (let x = x0 + rng.between(0, 200); x < x1; x += 260 * rng.realInRange(0.6, 1.4)) {
    if (avoid.some(([a, b]) => x > a - 40 && x < b + 40)) continue;
    const key = rng.pick([...SWAY, ...SWAY, ...FLOWERS]);
    scene.add
      .sprite(x, ceilingY, key)
      .setOrigin(0.5, 0)
      .setFlipY(true)
      .setFlipX(rng.frac() < 0.5)
      .setScale(rng.realInRange(0.85, 1.2))
      .setDepth(Depth.behindGround)
      .play({ key, startFrame: rng.between(0, PLANT_SHEETS[key].frames - 1), timeScale: rng.realInRange(0.85, 1.15) });
  }
}
