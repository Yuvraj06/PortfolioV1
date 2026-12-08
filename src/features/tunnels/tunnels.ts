import Phaser from 'phaser';
import { Depth, SCREEN_H, SCREEN_W, SURFACE_GROUND_Y, WORLD_H } from '../../shared/layout';
import { PLAYER_TRAVEL_FRAME } from '../../shared/player';
import { SectionCamera } from '../../shared/sectionCamera';
import { SpriteKey } from '../../shared/sprites';
import { solidRect } from '../../shared/solid';

export interface Point {
  x: number;
  y: number;
}

/** Width of the tunnel art, and how often its pattern repeats. */
export const TUNNEL_W = 128;
/** Colour inside the tunnel art. */
export const TUNNEL_BG = 0x0e2822;
/** Pixels per second at full speed. Fast on purpose: the ride is a quick whoosh. */
const TRAVEL_SPEED = 1100;
const MIN_TRAVEL_MS = 650;
const MAX_TRAVEL_MS = 1400;
/** Share of the trip spent easing the camera off its screen / onto the next one. */
const BLEND = 0.2;

type Visible = Phaser.GameObjects.Components.Visible;

/**
 * Draws a moss tunnel through the earth along straight runs. Vertical runs
 * line their texture up to `alignY`, so two tunnels drawn with the same
 * alignY look identical at that height (that's what hides the travel cut).
 * Returns the pieces so callers can show/hide them.
 */
export function drawTunnel(scene: Phaser.Scene, points: Point[], alignY = 0, depth: number = Depth.tunnel): Visible[] {
  const parts: Visible[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (a.x === b.x) {
      const top = Math.min(a.y, b.y);
      parts.push(
        scene.add
          .tileSprite(a.x - TUNNEL_W / 2, top, TUNNEL_W, Math.abs(b.y - a.y), SpriteKey.tunnelV)
          .setOrigin(0)
          .setTilePosition(0, top - alignY)
          .setDepth(depth),
      );
    } else {
      const left = Math.min(a.x, b.x);
      parts.push(
        scene.add
          .tileSprite(left, a.y - TUNNEL_W / 2, Math.abs(b.x - a.x), TUNNEL_W, SpriteKey.tunnelH)
          .setOrigin(0)
          .setTilePosition(left, 0)
          .setDepth(depth),
      );
    }
  }
  // Plain square on each bend so the two runs' walls don't cross.
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i];
    const side = TUNNEL_W - 40;
    parts.push(solidRect(scene, p.x - side / 2, p.y - side / 2, side, side, TUNNEL_BG).setDepth(depth + 0.5));
  }
  return parts;
}

export interface TravelOptions {
  camera: SectionCamera;
  /** True where the player should be drawn over rooms (cave air). */
  isOpenAir: (x: number, y: number) => boolean;
  onArrive: () => void;
}

const smooth = (edge0: number, edge1: number, x: number) => {
  const t = Phaser.Math.Clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

interface Leg {
  path: Phaser.Curves.Path;
  length: number;
}

function toLeg(points: Point[]): Leg {
  const path = new Phaser.Curves.Path(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) path.lineTo(points[i].x, points[i].y);
  return { path, length: path.getLength() };
}

/**
 * Carries the player through tunnels in one fast camera move.
 *
 * `legs` are tunnel runs in different parts of the world. Between legs the
 * player and camera jump straight to the next leg's start; legs are laid out
 * so the view at both ends of a jump is identical (black earth and one
 * tunnel), which makes the cut invisible.
 */
export function travelThroughTunnel(
  scene: Phaser.Scene,
  player: Phaser.Physics.Arcade.Sprite,
  legs: Point[][],
  opts: TravelOptions,
) {
  const cam = scene.cameras.main;
  const body = player.body as Phaser.Physics.Arcade.Body;
  body.enable = false;
  player.anims.stop();
  player.setFrame(PLAYER_TRAVEL_FRAME);
  opts.camera.pause();

  const parts = legs.map(toLeg);
  const total = parts.reduce((sum, l) => sum + l.length, 0);
  const duration = Phaser.Math.Clamp((total / TRAVEL_SPEED) * 1000, MIN_TRAVEL_MS, MAX_TRAVEL_MS);

  const start = { x: cam.scrollX, y: cam.scrollY };
  const lastLeg = legs[legs.length - 1];
  const end = lastLeg[lastLeg.length - 1];
  const endScroll = SectionCamera.scrollFor(end.x, end.y);
  // World bounds, not camera bounds (the camera runs without any).
  const bounds = scene.physics.world.bounds;
  const progress = { t: 0 };
  const pt = new Phaser.Math.Vector2();

  const pointAt = (t: number) => {
    let d = t * total;
    for (const leg of parts) {
      if (d <= leg.length || leg === parts[parts.length - 1]) {
        return leg.path.getPoint(leg.length === 0 ? 0 : Math.min(1, d / leg.length), pt);
      }
      d -= leg.length;
    }
    return pt;
  };

  let lastX = legs[0][0].x;
  scene.tweens.add({
    targets: progress,
    t: 1,
    duration,
    ease: 'Sine.easeInOut',
    onUpdate: () => {
      const p = pointAt(progress.t);
      player.setPosition(p.x, p.y);
      if (Math.abs(p.x - lastX) > 0.5 && Math.abs(p.x - lastX) < SCREEN_W / 4) player.setFlipX(p.x < lastX);
      lastX = p.x;
      player.setDepth(opts.isOpenAir(p.x, p.y) ? Depth.playerInAir : Depth.playerBuried);

      const cx = Phaser.Math.Clamp(p.x - SCREEN_W / 2, bounds.x, bounds.right - SCREEN_W);
      const cy = Phaser.Math.Clamp(p.y - SCREEN_H / 2, bounds.y, bounds.bottom - SCREEN_H);
      const into = smooth(0, BLEND, progress.t);
      const out = smooth(1 - BLEND, 1, progress.t);
      const x = Phaser.Math.Linear(Phaser.Math.Linear(start.x, cx, into), endScroll.x, out);
      const y = Phaser.Math.Linear(Phaser.Math.Linear(start.y, cy, into), endScroll.y, out);
      cam.setScroll(Math.round(x), Math.round(y));
    },
    onComplete: () => {
      player.setDepth(Depth.player);
      body.reset(end.x, end.y);
      body.enable = true;
      opts.camera.resume(end.x, end.y);
      opts.onArrive();
    },
  });
}

/** Solid black earth under the whole surface. Flat colour, so cut points look identical. */
export function drawEarth(scene: Phaser.Scene, width: number) {
  solidRect(scene, 0, SURFACE_GROUND_Y + 30, width, WORLD_H - SURFACE_GROUND_Y - 30, 0x000000).setDepth(Depth.earth);
}
