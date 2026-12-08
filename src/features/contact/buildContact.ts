import Phaser from 'phaser';
import type { AboutContact } from '../../content/types';
import { Depth, SCREEN_W, SURFACE_GROUND_Y } from '../../shared/layout';
import { SPRITE_SCALE, SpriteKey } from '../../shared/sprites';

const BLOCK = 16 * SPRITE_SCALE;
/** Bottom of the blocks: low enough to bonk with a normal jump from the ground. */
const BLOCK_Y = SURFACE_GROUND_Y - BLOCK * 4;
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
  const links: ContactLink[] = [
    {
      label: 'Email',
      icon: SpriteKey.iconEmail,
      open: () => {
        window.location.href = `mailto:${contact.email}`;
      },
    },
    {
      label: 'LinkedIn',
      icon: SpriteKey.iconLinkedin,
      open: () => window.open(contact.linkedin, '_blank', 'noopener,noreferrer'),
    },
    {
      label: 'Resume',
      icon: SpriteKey.iconResume,
      open: () => window.open(contact.resume, '_blank', 'noopener,noreferrer'),
    },
  ];

  scene.add
    .text(screenX + SCREEN_W / 2, 92, 'Say hi', {
      fontFamily: 'monospace',
      fontSize: '28px',
      fontStyle: 'bold',
      color: '#e8fff2',
      stroke: '#04100c',
      strokeThickness: 5,
    })
    .setOrigin(0.5, 0)
    .setDepth(Depth.ui);
  scene.add
    .text(screenX + SCREEN_W / 2, 136, 'Jump into a block to open it', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#c8e8d8', stroke: '#04100c', strokeThickness: 3,
    })
    .setOrigin(0.5, 0)
    .setDepth(Depth.ui);

  const group = scene.physics.add.staticGroup();
  const xs = [-180, 0, 180].map((dx) => screenX + SCREEN_W / 2 + dx);
  const lastHit = new Map<Phaser.GameObjects.GameObject, number>();

  links.forEach((link, i) => {
    const block = group.create(xs[i], BLOCK_Y - BLOCK / 2, SpriteKey.qblock) as Phaser.Physics.Arcade.Sprite;
    block.setScale(SPRITE_SCALE).refreshBody().setDepth(Depth.block);
    block.setData('link', link);
    scene.add
      .text(xs[i], BLOCK_Y - BLOCK - 10, link.label, {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#c8e8d8', stroke: '#04100c', strokeThickness: 3,
      })
      .setOrigin(0.5, 1)
      .setDepth(Depth.ui);
  });

  // Flag marks the end of the level.
  const flagX = screenX + SCREEN_W - 120;
  const flag = scene.add.image(flagX, SURFACE_GROUND_Y, SpriteKey.flagpole).setOrigin(0.5, 1).setScale(SPRITE_SCALE).setDepth(Depth.behindGround);
  scene.add
    .text(flagX - 24, SURFACE_GROUND_Y - flag.displayHeight - 8, 'Thanks for playing!', {
      fontFamily: 'monospace',
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#c8e8d8', stroke: '#04100c', strokeThickness: 3,
    })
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
    .image(block.x, block.y - BLOCK / 2, link.icon)
    .setScale(SPRITE_SCALE)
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
