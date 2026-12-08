import Phaser from 'phaser';
import type { AboutContact } from '../../content/types';
import { Depth, SCREEN_W, SURFACE_GROUND_Y } from '../../shared/layout';
import { addLight } from '../cave';
import { SURFACE_ART } from '../../shared/mossyArt';
import { SpriteKey } from '../../shared/sprites';
import { caveText, TextColour } from '../../shared/fonts';

const STONE = SURFACE_ART.stone;
const LANTERN = SURFACE_ART.lantern;
// Collision box: the stone itself, not the roots hanging under it.
const BODY_W = Math.round(STONE.width * 0.86);
const BODY_H = Math.round(STONE.height * 0.72);
const BODY_TOP = Math.round(STONE.height * 0.05);
/** Bottom of the stones' collision box: low enough to bonk with a normal jump. */
const BLOCK_Y = SURFACE_GROUND_Y - 128;
const HIT_COOLDOWN_MS = 700;
/** Small delay so the pop-up plays before the link opens. */
const OPEN_DELAY_MS = 260;

interface ContactLink {
  label: string;
  icon: string;
  open: () => void;
}

/**
 * The last screen: one block per contact link. Jump into a block from below
 * and it bumps, pops out its icon, and opens the link.
 */
export function buildContact(scene: Phaser.Scene, screenX: number, contact: AboutContact) {
  const all: (ContactLink & { value: string })[] = [
    {
      value: contact.email,
      label: 'Email',
      icon: SpriteKey.iconEmail,
      open: () => {
        window.location.href = `mailto:${contact.email}`;
      },
    },
    {
      value: contact.linkedin,
      label: 'LinkedIn',
      icon: SpriteKey.iconLinkedin,
      open: () => window.open(contact.linkedin, '_blank', 'noopener,noreferrer'),
    },
    {
      value: contact.resume,
      label: 'Resume',
      icon: SpriteKey.iconResume,
      open: () => window.open(contact.resume, '_blank', 'noopener,noreferrer'),
    },
  ];
  // Only links that are filled in get a stone (e.g. no resume yet = two stones).
  const links: ContactLink[] = all.filter((l) => l.value.trim() !== '');

  scene.add
    .text(screenX + SCREEN_W / 2, 92, 'Say hi', caveText(34, { title: true }))
    .setOrigin(0.5, 0)
    .setDepth(Depth.ui);
  scene.add
    .text(screenX + SCREEN_W / 2, 136, 'Jump into a stone to open it', caveText(16))
    .setOrigin(0.5, 0)
    .setDepth(Depth.ui);

  const group = scene.physics.add.staticGroup();
  const xs = links.map((_, i) => screenX + SCREEN_W / 2 + (i - (links.length - 1) / 2) * 180);
  const lastHit = new Map<Phaser.GameObjects.GameObject, number>();

  links.forEach((link, i) => {
    const top = BLOCK_Y - BODY_H - BODY_TOP;
    const block = group.create(xs[i], top + STONE.height / 2, SpriteKey.stone) as Phaser.Physics.Arcade.Sprite;
    block.setDepth(Depth.block);
    (block.body as Phaser.Physics.Arcade.StaticBody)
      .setSize(BODY_W, BODY_H, false)
      .setOffset((STONE.width - BODY_W) / 2, BODY_TOP);
    if (STONE.glow) {
      addLight(scene, xs[i] - STONE.width / 2 + STONE.glow[0] * STONE.width, top + STONE.glow[1] * STONE.height, 0.6, 1800, STONE.glowColor);
    }
    block.setData('link', link);
    scene.add
      .text(xs[i], BLOCK_Y - BODY_H - BODY_TOP - 10, link.label, caveText(15, { bold: true, color: TextColour.title }))
      .setOrigin(0.5, 1)
      .setDepth(Depth.ui);
  });

  // Lantern post marks the end of the level.
  const flagX = screenX + SCREEN_W - 120;
  const flag = scene.add.image(flagX, SURFACE_GROUND_Y + 10, SpriteKey.lantern).setOrigin(0.5, 1).setDepth(Depth.behindGround);
  if (LANTERN.glow) {
    const lx = flagX - LANTERN.width / 2 + LANTERN.glow[0] * LANTERN.width;
    const ly = SURFACE_GROUND_Y + 10 - LANTERN.height + LANTERN.glow[1] * LANTERN.height;
    addLight(scene, lx, ly, 0.9, 2600, LANTERN.glowColor);
  }
  scene.add
    .text(flagX - 24, SURFACE_GROUND_Y - flag.displayHeight - 8, 'Thanks for playing!', caveText(16, { bold: true, color: TextColour.title }))
    .setOrigin(0.5, 1)
    .setDepth(Depth.ui);

  /** Call from the player-vs-blocks collider. */
  const onCollide = (player: Phaser.Physics.Arcade.Sprite, block: Phaser.Physics.Arcade.Sprite) => {
    const body = player.body as Phaser.Physics.Arcade.Body;
    if (!body.touching.up && !body.blocked.up) return;
    const now = scene.time.now;
    if ((lastHit.get(block) ?? -Infinity) > now - HIT_COOLDOWN_MS) return;
    lastHit.set(block, now);
    hit(scene, block, block.getData('link') as ContactLink);
  };

  return { group, onCollide };
}

function hit(scene: Phaser.Scene, block: Phaser.Physics.Arcade.Sprite, link: ContactLink) {
  // Only the picture bumps; the physics body stays put.
  scene.tweens.add({ targets: block, y: block.y - 10, duration: 80, yoyo: true, ease: 'Quad.easeOut' });

  const icon = scene.add
    .image(block.x, block.y - STONE.height / 2 + 6, link.icon)
    .setOrigin(0.5, 1)
    .setDepth(Depth.block - 0.5);
  scene.tweens.add({
    targets: icon,
    y: icon.y - 52,
    duration: 320,
    ease: 'Back.easeOut',
    onComplete: () =>
      scene.tweens.add({ targets: icon, alpha: 0, delay: 500, duration: 300, onComplete: () => icon.destroy() }),
  });
  scene.time.delayedCall(OPEN_DELAY_MS, link.open);
}
