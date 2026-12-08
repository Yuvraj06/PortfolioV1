import Phaser from 'phaser';
import { Depth, type Rect } from '../../shared/layout';
import { SpriteKey } from '../../shared/sprites';

/** One 960 x 480 screen, for working out how many particles an area needs. */
const SCREEN_AREA = 960 * 480;

/** Fades a particle in and out over its life (peak in the middle). */
const breathe = (peak: number) => ({
  onEmit: () => 0,
  onUpdate: (_p: Phaser.GameObjects.Particles.Particle, _k: string, t: number) => Math.sin(t * Math.PI) * peak,
});

interface Layer {
  /** Average number alive on one screen. */
  perScreen: number;
  lifespan: [number, number];
  scale: [number, number];
  speedX: [number, number];
  speedY: [number, number];
  tint: number[];
  peak: number;
  depth: number;
}

const SPORES: Layer = {
  perScreen: 32,
  lifespan: [5000, 9000],
  scale: [0.035, 0.09],
  speedX: [-6, 6],
  speedY: [-14, -4],
  tint: [0xb8ffe0, 0x9ff6ff, 0xd8fff0],
  peak: 0.75,
  // In the air in front of the ground fog, behind the floor props and the player.
  depth: Depth.fogDark + 0.2,
};

const FIREFLIES: Layer = {
  perScreen: 5,
  lifespan: [6000, 10000],
  scale: [0.13, 0.22],
  speedX: [-12, 12],
  speedY: [-8, 6],
  tint: [0xd6ffb0, 0xb8ffe0],
  peak: 0.55,
  // In front of the player, with the front plants.
  depth: Depth.fgPlants + 0.5,
};

/**
 * Ambient particles for one cave area: glowing spores drifting up behind the
 * player and a few fireflies wandering in front. Pre-filled, so an area never
 * starts empty when the camera arrives.
 */
export function addCaveParticles(scene: Phaser.Scene, rect: Rect) {
  const screens = (rect.w * rect.h) / SCREEN_AREA;
  [SPORES, FIREFLIES].forEach((layer) => {
    const avgLife = (layer.lifespan[0] + layer.lifespan[1]) / 2;
    const emitter = scene.add.particles(0, 0, SpriteKey.glow, {
      // Phaser's typings don't accept a plain Rectangle as a random zone source, though it works.
      emitZone: {
        type: 'random',
        source: new Phaser.Geom.Rectangle(rect.x, rect.y, rect.w, rect.h - 40),
      } as unknown as Phaser.Types.GameObjects.Particles.EmitZoneData,
      frequency: avgLife / (layer.perScreen * screens),
      lifespan: { min: layer.lifespan[0], max: layer.lifespan[1] },
      scale: { min: layer.scale[0], max: layer.scale[1] },
      speedX: { min: layer.speedX[0], max: layer.speedX[1] },
      speedY: { min: layer.speedY[0], max: layer.speedY[1] },
      tint: layer.tint,
      alpha: breathe(layer.peak),
      blendMode: Phaser.BlendModes.ADD,
    });
    emitter.setDepth(layer.depth);
    emitter.fastForward(layer.lifespan[1]);
  });
}

/**
 * A small puff of spores at the player's feet: a little one on jumping, a
 * bigger one on landing.
 */
export function createDustPuffs(scene: Phaser.Scene) {
  const emitter = scene.add.particles(0, 0, SpriteKey.glow, {
    emitting: false,
    lifespan: { min: 380, max: 700 },
    speed: { min: 18, max: 70 },
    angle: { min: 195, max: 345 },
    gravityY: 60,
    scale: { start: 0.08, end: 0.02 },
    alpha: { start: 0.7, end: 0 },
    tint: [0xb8ffe0, 0xa8e8c8],
    blendMode: Phaser.BlendModes.ADD,
  });
  emitter.setDepth(Depth.grassFront + 0.5);
  return {
    jump: (x: number, feetY: number) => emitter.explode(6, x, feetY),
    land: (x: number, feetY: number) => emitter.explode(12, x, feetY),
  };
}
