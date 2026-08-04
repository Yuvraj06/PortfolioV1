import Phaser from 'phaser';
import {
  generatePlaceholderTextures,
  PEDESTAL_HEIGHT,
  PEDESTAL_WIDTH,
  SIGNPOST_WIDTH,
  SIGNPOST_HEIGHT,
  FLAGPOLE_HEIGHT,
} from '../placeholderTextures';
import { loadPipeSheet, registerPipeFrames, buildThroughPipe, PIPE_WIDTH } from '../pipeAssets';
import { loadMarioSheet, registerMarioAnimations, MARIO_SHEET_KEY, MARIO_IDLE_FRAME, MARIO_SCALE } from '../marioAssets';
import { GAME_HEIGHT, GRAVITY_Y, LEVEL_WIDTH, TILE_SIZE } from '../constants';
import { createPlayerKeys, updatePlayerMovement, type PlayerKeys } from '../playerControls';
import { content, getCategoryByPipeId } from '../../content/loadContent';
import { GameEvent, gameEvents } from '../gameEvents';
import { DEFAULT_ROOM_COLOR, ROOM_PALETTE } from '../roomPalette';
import { travelAlongPath, type PathPoint } from '../pipePaths';
import type { Project } from '../../content/types';

interface PipeDef {
  pipeId: string;
  label: string;
  x: number;
}

/** Each pipe's underground room sits directly beneath it, one full screen-height "band" down. */
const PIPES: PipeDef[] = [
  { pipeId: 'pipe1', label: 'Robotics', x: 1400 },
  { pipeId: 'pipe2', label: 'CS', x: 1800 },
  { pipeId: 'pipe3', label: 'Game Dev', x: 2200 },
];

const ROOM_MARGIN = 220;
const PEDESTAL_SPACING = 260;
const ROOM_WALL_THICKNESS = 20;
// Solid floor thickness in tiles — thick enough that the floor reads clearly
// instead of being a thin strip under a mostly-empty room.
const ROOM_FLOOR_ROWS = 6;
// How tall the visible pipe stub stands above the overworld surface.
const PIPE_STUB_HEIGHT = TILE_SIZE * 3;
// How far below each room's ceiling the pipe's pop-out opening hangs.
const CEILING_MOUTH_OFFSET = 180;
const TRAVEL_DURATION = 700;

interface Pedestal {
  project: Project;
  categoryTitle: string;
  sensor: Phaser.Geom.Rectangle;
}

/** An in-world interactive marker — walk up, press E, it opens a link (email/social/resume). */
interface LinkPoint {
  label: string;
  action: () => void;
  sensor: Phaser.Geom.Rectangle;
}

const END_SECTION_START = 2550;

/** A pipe the player can stand on top of (or walk up to) and travel through. */
interface PipeLink {
  x: number;
  sensor: Phaser.Geom.Rectangle;
  requiresGrounded: boolean;
  destination: PathPoint;
  triggerKey: 'down' | 'up';
  duration: number;
  restScrollY: number;
}

export class OverworldScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private keys!: PlayerKeys;
  private pipeLinks: PipeLink[] = [];
  private pedestals: Pedestal[] = [];
  private linkPoints: LinkPoint[] = [];
  private inputLocked = false;
  private promptText!: Phaser.GameObjects.Text;

  constructor() {
    super('Overworld');
  }

  preload() {
    generatePlaceholderTextures(this);
    loadPipeSheet(this);
    loadMarioSheet(this);
  }

  create() {
    registerPipeFrames(this);
    registerMarioAnimations(this);

    this.pipeLinks = [];
    this.pedestals = [];
    this.linkPoints = [];
    this.inputLocked = false;

    this.physics.world.gravity.y = GRAVITY_Y;

    const totalHeight = (PIPES.length + 1) * GAME_HEIGHT;
    const ground = this.physics.add.staticGroup();

    this.buildOverworldGround(ground);
    this.addDecorations();
    this.buildPipesAndRooms(ground);
    this.buildEndSection(ground);

    this.player = this.physics.add.sprite(TILE_SIZE * 2, GAME_HEIGHT - 150, MARIO_SHEET_KEY, MARIO_IDLE_FRAME);
    this.player.setScale(MARIO_SCALE);
    this.player.setCollideWorldBounds(true);
    this.physics.add.collider(this.player, ground);

    this.physics.world.setBounds(0, 0, LEVEL_WIDTH, totalHeight);
    this.cameras.main.setBounds(0, 0, LEVEL_WIDTH, totalHeight);
    // Only horizontal following is automatic (lerpY 0); vertical position is
    // driven manually by travelAlongPath() so normal jumping never nudges the camera.
    this.cameras.main.startFollow(this.player, true, 0.1, 0);
    this.cameras.main.scrollY = 0;

    this.keys = createPlayerKeys(this.input);

    this.promptText = this.add
      .text(0, 0, '', { fontFamily: 'monospace', fontSize: '14px', color: '#ffff88' })
      .setOrigin(0.5, 1)
      .setVisible(false)
      .setDepth(100);

    gameEvents.removeAllListeners(GameEvent.ModalClosed);
    gameEvents.on(GameEvent.ModalClosed, () => {
      this.inputLocked = false;
    });

    this.add
      .text(12, 12, 'Arrow/A-D move, Space/Up/W jump, Down on a pipe to enter, E near an exhibit', {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#ffffff',
      })
      .setScrollFactor(0)
      .setDepth(100);
  }

  private buildOverworldGround(ground: Phaser.Physics.Arcade.StaticGroup) {
    const cols = Math.ceil(LEVEL_WIDTH / TILE_SIZE);
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < cols; col++) {
        const x = col * TILE_SIZE + TILE_SIZE / 2;
        const y = GAME_HEIGHT - row * TILE_SIZE - TILE_SIZE / 2;
        ground.create(x, y, 'ground');
      }
    }
  }

  /** Purely visual clouds/bushes/blocks — tone-setting only, no collision or gameplay logic. */
  private addDecorations() {
    const groundTopY = GAME_HEIGHT - 2 * TILE_SIZE;

    for (let x = 150; x < LEVEL_WIDTH - 150; x += 420) {
      const cloudY = 70 + ((x / 420) % 3) * 30;
      this.add.image(x, cloudY, 'cloud').setScrollFactor(0.5, 1);
    }
    for (let x = 260; x < LEVEL_WIDTH - 150; x += 500) {
      this.add.image(x, groundTopY - 12, 'bush').setOrigin(0.5, 1);
    }
    for (let x = 400; x < LEVEL_WIDTH - 150; x += 600) {
      this.add.image(x, groundTopY - TILE_SIZE * 3, 'block');
    }
  }

  /**
   * For each overworld pipe: one continuous pipe runs from the surface down
   * to a pop-out opening hanging from that room's ceiling — the same pipe
   * doubles as both the entrance (jump on its top cap, press Down) and the
   * return (walk up to its base inside the room, press Up), so there's
   * never two overlapping pipe objects at one spot. The player emerges from
   * the ceiling opening and falls the rest of the way to the floor under
   * normal gravity. Travel is a camera+player position tween within one
   * physics world — no scene swap, no fade cut.
   */
  private buildPipesAndRooms(ground: Phaser.Physics.Arcade.StaticGroup) {
    const overworldGroundTopY = GAME_HEIGHT - 2 * TILE_SIZE;

    PIPES.forEach((def, i) => {
      const bandIndex = i + 1;
      const bandBaseY = bandIndex * GAME_HEIGHT;
      const roomGroundTopY = bandBaseY + GAME_HEIGHT - ROOM_FLOOR_ROWS * TILE_SIZE;

      const topY = overworldGroundTopY - PIPE_STUB_HEIGHT;
      const ceilingMouthY = bandBaseY + CEILING_MOUTH_OFFSET;
      buildThroughPipe(this, ground, def.x, topY, ceilingMouthY);

      this.add
        .text(def.x, topY - 12, def.label, {
          fontFamily: 'monospace',
          fontSize: '14px',
          color: '#ffffff',
        })
        .setOrigin(0.5, 1);

      // Entrance: jump on the cap at the surface, press Down. Player pops out
      // just below the ceiling opening and falls the rest of the way to the floor.
      this.pipeLinks.push({
        x: def.x,
        sensor: new Phaser.Geom.Rectangle(def.x - PIPE_WIDTH / 2, topY - 6, PIPE_WIDTH, 10),
        requiresGrounded: true,
        destination: { x: def.x, y: ceilingMouthY + 10 },
        triggerKey: 'down',
        duration: TRAVEL_DURATION,
        restScrollY: bandBaseY,
      });

      // Return: walk up to the same pipe's base inside the room, press Up.
      this.pipeLinks.push({
        x: def.x,
        sensor: new Phaser.Geom.Rectangle(def.x - PIPE_WIDTH / 2 - 20, roomGroundTopY - 20, PIPE_WIDTH + 40, 24),
        requiresGrounded: true,
        destination: { x: def.x, y: topY - 40 },
        triggerKey: 'up',
        duration: TRAVEL_DURATION,
        restScrollY: 0,
      });

      const category = getCategoryByPipeId(def.pipeId);
      if (!category) return;

      const roomWidth = ROOM_MARGIN * 2 + category.projects.length * PEDESTAL_SPACING;
      const roomLeft = def.x - roomWidth / 2;
      const roomRight = def.x + roomWidth / 2;

      // Full-width background tint so the camera never shows a color seam while panning.
      this.add
        .rectangle(
          LEVEL_WIDTH / 2,
          bandBaseY + GAME_HEIGHT / 2,
          LEVEL_WIDTH,
          GAME_HEIGHT,
          ROOM_PALETTE[category.id] ?? DEFAULT_ROOM_COLOR,
        )
        .setDepth(-10);

      const roomCols = Math.ceil(roomWidth / TILE_SIZE);
      for (let row = 0; row < ROOM_FLOOR_ROWS; row++) {
        for (let col = 0; col < roomCols; col++) {
          const x = roomLeft + col * TILE_SIZE + TILE_SIZE / 2;
          const y = bandBaseY + GAME_HEIGHT - row * TILE_SIZE - TILE_SIZE / 2;
          ground.create(x, y, 'ground');
        }
      }

      // Invisible boundary walls so the player can't wander off this room's floor.
      const leftWall = ground.create(
        roomLeft - ROOM_WALL_THICKNESS / 2,
        bandBaseY + GAME_HEIGHT / 2,
        'ground',
      ) as Phaser.Physics.Arcade.Sprite;
      leftWall.setDisplaySize(ROOM_WALL_THICKNESS, GAME_HEIGHT).refreshBody().setVisible(false);

      const rightWall = ground.create(
        roomRight + ROOM_WALL_THICKNESS / 2,
        bandBaseY + GAME_HEIGHT / 2,
        'ground',
      ) as Phaser.Physics.Arcade.Sprite;
      rightWall.setDisplaySize(ROOM_WALL_THICKNESS, GAME_HEIGHT).refreshBody().setVisible(false);

      category.projects.forEach((project, pi) => {
        const x = roomLeft + ROOM_MARGIN + pi * PEDESTAL_SPACING + PEDESTAL_SPACING / 2;
        const pedestal = ground.create(
          x,
          roomGroundTopY - PEDESTAL_HEIGHT / 2,
          'pedestal',
        ) as Phaser.Physics.Arcade.Sprite;
        pedestal.refreshBody();

        this.add
          .text(x, roomGroundTopY - PEDESTAL_HEIGHT - 10, project.title, {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#ffffff',
            align: 'center',
            wordWrap: { width: PEDESTAL_SPACING - 30 },
          })
          .setOrigin(0.5, 1);

        this.pedestals.push({
          project,
          categoryTitle: category.title,
          sensor: new Phaser.Geom.Rectangle(
            x - PEDESTAL_WIDTH / 2 - 20,
            roomGroundTopY - PEDESTAL_HEIGHT - 30,
            PEDESTAL_WIDTH + 40,
            PEDESTAL_HEIGHT + 30,
          ),
        });
      });
    });
  }

  /**
   * The end of the level: About Me bio as plain readable text (no
   * interaction — just walk past and read it), a row of small interactive
   * signposts for the actual contact links (press E to open), and a
   * flagpole marking the finish.
   */
  private buildEndSection(ground: Phaser.Physics.Arcade.StaticGroup) {
    const groundTopY = GAME_HEIGHT - 2 * TILE_SIZE;

    this.add
      .text(END_SECTION_START, groundTopY - 260, 'About Me', {
        fontFamily: 'monospace',
        fontSize: '20px',
        color: '#ffff88',
      })
      .setOrigin(0, 1);

    this.add.text(END_SECTION_START, groundTopY - 230, content.about.bio, {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#ffffff',
      wordWrap: { width: 460 },
      lineSpacing: 6,
    });

    const links: { label: string; action: () => void }[] = [
      {
        label: 'Email',
        action: () => {
          window.location.href = `mailto:${content.about.contact.email}`;
        },
      },
      {
        label: 'LinkedIn',
        action: () => {
          window.open(content.about.contact.linkedin, '_blank', 'noopener,noreferrer');
        },
      },
      {
        label: 'Resume',
        action: () => {
          window.open(content.about.contact.resume, '_blank', 'noopener,noreferrer');
        },
      },
    ];

    const linksStartX = END_SECTION_START + 200;
    links.forEach((link, i) => {
      const x = linksStartX + i * 120;
      const sign = ground.create(x, groundTopY - SIGNPOST_HEIGHT / 2, 'signpost') as Phaser.Physics.Arcade.Sprite;
      sign.refreshBody();

      this.add
        .text(x, groundTopY - SIGNPOST_HEIGHT - 10, link.label, {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#ffffff',
        })
        .setOrigin(0.5, 1);

      this.linkPoints.push({
        label: link.label,
        action: link.action,
        sensor: new Phaser.Geom.Rectangle(
          x - SIGNPOST_WIDTH / 2 - 20,
          groundTopY - SIGNPOST_HEIGHT - 20,
          SIGNPOST_WIDTH + 40,
          SIGNPOST_HEIGHT + 20,
        ),
      });
    });

    const flagX = linksStartX + links.length * 120 + 200;
    const flag = ground.create(flagX, groundTopY - FLAGPOLE_HEIGHT / 2, 'flagpole') as Phaser.Physics.Arcade.Sprite;
    flag.refreshBody();

    this.add
      .text(flagX, groundTopY - FLAGPOLE_HEIGHT - 12, 'Thanks for playing!', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#ffff88',
      })
      .setOrigin(0.5, 1);
  }

  update() {
    updatePlayerMovement(this.player, this.keys, this.inputLocked);

    if (this.inputLocked) {
      this.promptText.setVisible(false);
      return;
    }

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const onGround = body.blocked.down || body.touching.down;
    const playerBounds = this.player.getBounds();

    const standingLink = this.pipeLinks.find(
      (p) => (!p.requiresGrounded || onGround) && Phaser.Geom.Intersects.RectangleToRectangle(playerBounds, p.sensor),
    );
    const nearPedestal = this.pedestals.find((p) =>
      Phaser.Geom.Intersects.RectangleToRectangle(playerBounds, p.sensor),
    );
    const nearLink = this.linkPoints.find((p) =>
      Phaser.Geom.Intersects.RectangleToRectangle(playerBounds, p.sensor),
    );

    if (standingLink) {
      const arrow = standingLink.triggerKey === 'down' ? '▼' : '▲';
      this.promptText
        .setText(`Press ${arrow} to enter`)
        .setPosition(standingLink.x, standingLink.sensor.y - 6)
        .setVisible(true);
    } else if (nearPedestal) {
      this.promptText
        .setText('Press E to view')
        .setPosition(nearPedestal.sensor.centerX, nearPedestal.sensor.y - 4)
        .setVisible(true);
    } else if (nearLink) {
      this.promptText
        .setText(`Press E to open ${nearLink.label}`)
        .setPosition(nearLink.sensor.centerX, nearLink.sensor.y - 4)
        .setVisible(true);
    } else {
      this.promptText.setVisible(false);
    }

    if (standingLink) {
      const key = standingLink.triggerKey === 'down' ? this.keys.cursors.down : this.keys.cursors.up;
      if (Phaser.Input.Keyboard.JustDown(key)) {
        this.travel(standingLink);
      }
    }
    if (nearPedestal && Phaser.Input.Keyboard.JustDown(this.keys.keyE)) {
      this.viewProject(nearPedestal.project, nearPedestal.categoryTitle);
    } else if (nearLink && Phaser.Input.Keyboard.JustDown(this.keys.keyE)) {
      nearLink.action();
    }
  }

  private travel(link: PipeLink) {
    this.inputLocked = true;
    this.promptText.setVisible(false);
    this.player.setVelocity(0, 0);

    travelAlongPath(this, this.player, [{ x: this.player.x, y: this.player.y }, link.destination], {
      duration: link.duration,
      onArrive: () => {
        this.cameras.main.scrollY = link.restScrollY;
        this.cameras.main.startFollow(this.player, true, 0.1, 0);
        this.inputLocked = false;
      },
    });
  }

  private viewProject(project: Project, categoryTitle: string) {
    this.inputLocked = true;
    this.promptText.setVisible(false);
    this.player.setVelocityX(0);
    gameEvents.emit(GameEvent.ProjectView, { project, categoryTitle });
  }
}
