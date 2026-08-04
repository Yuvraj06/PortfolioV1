import Phaser from 'phaser';

export interface PathPoint {
  x: number;
  y: number;
}

export interface TravelOptions {
  duration: number;
  /** Called once the player has been repositioned, made visible, and had its body re-enabled. */
  onArrive: () => void;
}

/**
 * The shared "go into a pipe" animation: player vanishes immediately, the
 * camera un-follows and instead sweeps in a straight line from the current
 * point to the destination, then the player reappears there and gets its
 * physics body back.
 */
export function travelAlongPath(
  scene: Phaser.Scene,
  player: Phaser.Physics.Arcade.Sprite,
  points: PathPoint[],
  opts: TravelOptions,
) {
  const camera = scene.cameras.main;
  const body = player.body as Phaser.Physics.Arcade.Body;
  const bounds = scene.physics.world.bounds;

  player.setVisible(false);
  body.enable = false;
  camera.stopFollow();

  const path = new Phaser.Curves.Path(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) path.lineTo(points[i].x, points[i].y);

  const viewW = camera.width;
  const viewH = camera.height;
  const progress = { t: 0 };

  scene.tweens.add({
    targets: progress,
    t: 1,
    duration: opts.duration,
    ease: 'Sine.easeInOut',
    onUpdate: () => {
      const pt = path.getPoint(progress.t);
      camera.scrollX = Phaser.Math.Clamp(pt.x - viewW / 2, bounds.x, Math.max(bounds.x, bounds.right - viewW));
      camera.scrollY = Phaser.Math.Clamp(pt.y - viewH / 2, bounds.y, Math.max(bounds.y, bounds.bottom - viewH));
    },
    onComplete: () => {
      const end = points[points.length - 1];
      player.setPosition(end.x, end.y);
      player.setVisible(true);
      body.reset(end.x, end.y);
      body.enable = true;
      opts.onArrive();
    },
  });
}
