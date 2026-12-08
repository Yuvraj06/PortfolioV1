import Phaser from 'phaser';
import { SCREEN_H, SCREEN_W } from './layout';

const SLIDE_MS = 420;

/**
 * Fixed-screen camera: it never follows the player. It sits on one 960x480
 * section and slides to the neighbouring one when the player crosses into it.
 */
export class SectionCamera {
  private sx = -1;
  private sy = -1;
  private paused = false;
  private slide?: Phaser.Tweens.Tween;

  private scene: Phaser.Scene;
  private cam: Phaser.Cameras.Scene2D.Camera;

  constructor(scene: Phaser.Scene, cam: Phaser.Cameras.Scene2D.Camera) {
    this.scene = scene;
    this.cam = cam;
  }

  static scrollFor(x: number, y: number) {
    return {
      x: Math.floor(x / SCREEN_W) * SCREEN_W,
      y: Math.floor(y / SCREEN_H) * SCREEN_H,
    };
  }

  /** Jump straight to the section containing (x, y). */
  snapTo(x: number, y: number) {
    this.slide?.stop();
    const s = SectionCamera.scrollFor(x, y);
    this.sx = s.x;
    this.sy = s.y;
    this.cam.setScroll(s.x, s.y);
  }

  /** Stop reacting to the player (pipe travel, zoomed exhibits). */
  pause() {
    this.paused = true;
    this.slide?.stop();
  }

  /** Start reacting again, settled on the section containing (x, y). */
  resume(x: number, y: number) {
    this.snapTo(x, y);
    this.paused = false;
  }

  update(x: number, y: number) {
    if (this.paused) return;
    const s = SectionCamera.scrollFor(x, y);
    if (s.x === this.sx && s.y === this.sy) return;
    this.sx = s.x;
    this.sy = s.y;
    this.slide?.stop();
    this.slide = this.scene.tweens.add({
      targets: this.cam,
      scrollX: s.x,
      scrollY: s.y,
      duration: SLIDE_MS,
      ease: 'Sine.easeInOut',
    });
  }
}
