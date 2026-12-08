import Phaser from 'phaser';
import { content } from '../../content/loadContent';
import { createDustPuffs, registerPlantAnims, type CaveBackdrop } from '../../features/cave';
import { buildContact } from '../../features/contact';
import { buildHallway, hallwayInteractables, hallwayWidth, openLink, type Exhibit, type Hallway } from '../../features/hallway';
import { buildOverworld, PIT_W, PLAYER_START, type SurfacePit } from '../../features/overworld';
import { drawEarth, drawTunnel, travelThroughTunnel, TUNNEL_BG, TUNNEL_W, type Point } from '../../features/tunnels';
import type { Interactable } from '../../shared/interactable';
import {
  contains,
  Depth,
  HALL_CUT_Y,
  HALL_SHAFT_TOP,
  NETWORK_TOP,
  SCREEN_H,
  SCREEN_W,
  SURFACE_CUT_Y,
  SURFACE_GROUND_Y,
  SURFACE_SHAFT_END,
  WORLD_H,
} from '../../shared/layout';
import { createPlayer, PLAYER_HALF_H } from '../../shared/player';
import { SectionCamera } from '../../shared/sectionCamera';
import { SpriteKey } from '../../shared/sprites';
import { RENDER_SCALE } from '../constants';
import { GameEvent, gameEvents, gameState, TITLE_ZOOM, TITLE_ZOOM_MS } from '../gameEvents';
import { SOLID_KEY } from '../placeholderTextures';
import { createPlayerKeys, updatePlayerMovement, type PlayerKeys } from '../playerControls';
import { caveText, TextColour } from '../../shared/fonts';
import { fadeRect } from '../../shared/solid';

const ZOOM_MS = 450;

/**
 * The entire game as one world: surface, tunnels and rooms all live here.
 * Nothing ever switches scene — moving between areas is only ever the
 * camera sliding a screen over or riding a tunnel.
 */
export class WorldScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private keys!: PlayerKeys;
  private solids!: Phaser.Physics.Arcade.StaticGroup;
  private sectionCam!: SectionCamera;
  private hallways: Hallway[] = [];
  private interactables: Interactable[] = [];
  private backdrops: CaveBackdrop[] = [];
  private promptText!: Phaser.GameObjects.Text;
  private locked = true;
  private vignette!: Phaser.GameObjects.Image;
  private dust!: ReturnType<typeof createDustPuffs>;
  /** Was the player on the ground last frame (to spot jumps and landings). */
  private wasOnGround = true;
  /** The exhibit currently zoomed into, once its details are showing. */
  private viewing: { hall: Hallway; exhibit: Exhibit } | null = null;

  constructor() {
    super('World');
  }

  create() {
    this.hallways = [];
    this.interactables = [];
    this.locked = !gameState.started;

    const categories = content.categories;

    // Rooms sit in their own row, as wide as their projects need, with an
    // empty screen of earth either side so each tunnel has the view to
    // itself (that's what keeps the travel cut invisible).
    const placements: number[] = [];
    let nextLeft = SCREEN_W;
    categories.forEach((c) => {
      placements.push(nextLeft);
      nextLeft += hallwayWidth(c.projects.length) + SCREEN_W;
    });
    // Surface is 3 screens (start, pits, contact); rooms may run wider.
    const width = Math.max(3 * SCREEN_W, nextLeft);

    this.physics.world.setBounds(0, 0, width, WORLD_H);
    // The camera pivots on its top-left corner, so scroll is always the top-left
    // of the view at any zoom; the base zoom undoes the larger canvas.
    // (No camera bounds: Phaser's clamp assumes a centred pivot. Every camera
    // move here places the view itself.)
    this.cameras.main.setOrigin(0, 0).setZoom(RENDER_SCALE);
    this.solids = this.physics.add.staticGroup();
    const addSolid = (x: number, y: number, w: number, h: number) => this.addSolid(x, y, w, h);

    registerPlantAnims(this);
    drawEarth(this, width);
    const overworld = buildOverworld(this, categories, content.about.bio, width, addSolid);
    this.hallways = categories.map((c, i) => buildHallway(this, c, placements[i], addSolid));
    this.backdrops = [overworld.backdrop, ...this.hallways.map((h) => h.backdrop)];

    overworld.pits.forEach((pit) => this.connect(pit, this.hallways[pit.index]));

    this.player = createPlayer(this, PLAYER_START.x, PLAYER_START.y, this.solids);
    this.player.setDepth(Depth.player);
    this.dust = createDustPuffs(this);

    const contact = buildContact(this, overworld.contactScreenX, content.about.contact);
    this.physics.add.collider(this.player, contact.group, (p, b) =>
      contact.onCollide(p as Phaser.Physics.Arcade.Sprite, b as Phaser.Physics.Arcade.Sprite),
    );

    // Darkened screen edges, fixed to the camera.
    this.vignette = this.add.image(0, 0, SpriteKey.vignette).setDepth(Depth.vignette);

    this.sectionCam = new SectionCamera(this, this.cameras.main);
    this.sectionCam.snapTo(this.player.x, this.player.y);
    if (!gameState.started) this.showTitleView();

    this.keys = createPlayerKeys(this.input);
    this.promptText = this.add
      .text(0, 0, '', caveText(16, { bold: true, color: TextColour.title }))
      .setOrigin(0.5, 1)
      .setDepth(Depth.ui)
      .setVisible(false);

    // While zoomed into a screen: E or Esc closes it, 1-9 open its links.
    // Handled on the key event itself so opening a tab counts as a user action.
    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => this.onViewingKey(e));
    gameEvents.removeAllListeners(GameEvent.Start);
    gameEvents.on(GameEvent.Start, () => this.zoomIntoGame());
  }

  /**
   * While the title screen is up, the first screen is shown shrunk to exactly
   * the size of the TV's glass. Bounds are lifted so the camera can centre it.
   */
  private showTitleView() {
    this.setView(SCREEN_W / 2, SCREEN_H / 2, TITLE_ZOOM);
  }

  /**
   * Points the camera at a world point with a zoom where 1 = one whole
   * screen (960 x 480 world pixels) fills the canvas.
   */
  private setView(cx: number, cy: number, zoom: number) {
    const cam = this.cameras.main;
    cam.setZoom(zoom * RENDER_SCALE);
    cam.setScroll(cx - SCREEN_W / zoom / 2, cy - SCREEN_H / zoom / 2);
  }

  /** Where the camera is looking and how far in, in setView's terms. */
  private currentView() {
    const cam = this.cameras.main;
    const zoom = cam.zoom / RENDER_SCALE;
    return { cx: cam.scrollX + SCREEN_W / zoom / 2, cy: cam.scrollY + SCREEN_H / zoom / 2, zoom };
  }

  /** Eased move of centre and zoom together (replaces Phaser's pan + zoomTo). */
  private moveView(cx: number, cy: number, zoom: number, duration: number, onDone: () => void) {
    const from = this.currentView();
    const t = { p: 0 };
    this.tweens.add({
      targets: t,
      p: 1,
      duration,
      ease: 'Sine.easeInOut',
      onUpdate: () =>
        this.setView(
          Phaser.Math.Linear(from.cx, cx, t.p),
          Phaser.Math.Linear(from.cy, cy, t.p),
          Phaser.Math.Linear(from.zoom, zoom, t.p),
        ),
      onComplete: onDone,
    });
  }

  /** Runs in step with the TV's CSS zoom (same duration and easing) so the two stay pixel-matched. */
  private zoomIntoGame() {
    this.moveView(SCREEN_W / 2, SCREEN_H / 2, 1, TITLE_ZOOM_MS, () => {
      this.sectionCam.snapTo(this.player.x, this.player.y);
      this.locked = false;
    });
  }

  /** The vignette covers the view, but never more than one screen (so on the title it fits the TV glass). */
  private placeVignette() {
    const { cx, cy, zoom } = this.currentView();
    this.vignette.setPosition(cx, cy).setScale(Math.min(1, 1 / zoom));
  }

  private addSolid(x: number, y: number, w: number, h: number) {
    const solid = this.solids.create(x + w / 2, y + h / 2, SOLID_KEY) as Phaser.Physics.Arcade.Sprite;
    solid.setDisplaySize(w, h).refreshBody().setVisible(false);
  }

  /**
   * Wires a surface pit to its room. The two are not physically joined: the
   * pit drops into a short tunnel, the room has its own tunnel coming down
   * from above, and travel cuts from one to the other at matching depths
   * (see layout.ts).
   */
  private connect(pit: SurfacePit, hall: Hallway) {
    const half = PLAYER_HALF_H;

    // The pit's top stays visible (you can see into it). The deeper part only
    // shows while it's being ridden: pits sit close together, and the
    // neighbours would otherwise appear in the cut view.
    drawTunnel(this, [{ x: pit.x, y: SURFACE_GROUND_Y }, { x: pit.x, y: NETWORK_TOP }], SURFACE_CUT_Y);
    // Soften the pit: a round shadow where the fog meets the tunnel (no hard
    // line, no straight sides), and the bottom of the opening fades into the
    // same black as the ground either side.
    this.add
      .image(pit.x, SURFACE_GROUND_Y + 4, SpriteKey.glow)
      .setDisplaySize(PIT_W + 90, 90)
      .setTint(TUNNEL_BG)
      .setDepth(Depth.tunnel - 0.5);
    fadeRect(this, pit.x - TUNNEL_W / 2 - 20, SURFACE_GROUND_Y + 14, TUNNEL_W + 40, NETWORK_TOP - SURFACE_GROUND_Y - 14, 0x000000)
      .setAlpha(0.9)
      .setDepth(Depth.tunnel + 0.5);
    const shaft = drawTunnel(this, [{ x: pit.x, y: NETWORK_TOP }, { x: pit.x, y: SURFACE_SHAFT_END }], SURFACE_CUT_Y);
    const showShaft = (on: boolean) => shaft.forEach((part) => part.setVisible(on));
    showShaft(false);

    drawTunnel(this, [{ x: hall.entry.x, y: HALL_SHAFT_TOP }, { x: hall.entry.x, y: hall.entry.mouthY }], HALL_CUT_Y);
    const exitY = hall.exitStart.y;
    // The run through the wall is drawn over the wall, so it reads as a hole.
    drawTunnel(this, [{ x: hall.exitStart.x, y: exitY }, { x: hall.wallX, y: exitY }], HALL_CUT_Y, Depth.shell + 0.5);
    drawTunnel(this, [{ x: hall.wallX, y: exitY }, { x: hall.wallX, y: HALL_SHAFT_TOP }], HALL_CUT_Y);

    this.interactables.push({
      sensor: new Phaser.Geom.Rectangle(pit.x - PIT_W / 2 + 8, SURFACE_GROUND_Y + 8, PIT_W - 16, 40),
      prompt: '',
      promptX: pit.x,
      promptY: SURFACE_GROUND_Y,
      key: 'auto',
      needsGround: false,
      run: () =>
        this.ride(showShaft, [
          [
            { x: this.player.x, y: this.player.y },
            { x: pit.x, y: SURFACE_CUT_Y },
          ],
          [
            { x: hall.entry.x, y: HALL_CUT_Y },
            { x: hall.entry.x, y: hall.entry.mouthY + half },
          ],
        ]),
    });

    this.interactables.push(
      ...hallwayInteractables(
        hall,
        (exhibit) => this.zoomInto(hall, exhibit),
        () =>
          this.ride(showShaft, [
            [
              { x: this.player.x, y: this.player.y },
              { x: hall.wallX, y: exitY },
              { x: hall.wallX, y: HALL_CUT_Y },
            ],
            // Pop up out of the pit and land just to its right.
            [
              { x: pit.x, y: SURFACE_CUT_Y },
              { x: pit.x, y: SURFACE_GROUND_Y - 56 },
              { x: pit.x + PIT_W / 2 + half + 12, y: SURFACE_GROUND_Y - half - 2 },
            ],
          ]),
      ),
    );
  }

  private isOpenAir = (x: number, y: number) =>
    y < SURFACE_GROUND_Y || this.hallways.some((h) => contains(h.interior, x, y) || contains(h.exitAir, x, y));

  private ride(showShaft: (on: boolean) => void, legs: Point[][]) {
    showShaft(true);
    this.locked = true;
    this.promptText.setVisible(false);
    this.player.setVelocity(0, 0);
    travelThroughTunnel(this, this.player, legs, {
      camera: this.sectionCam,
      isOpenAir: this.isOpenAir,
      onArrive: () => {
        showShaft(false);
        this.locked = false;
      },
    });
  }

  update(_time: number, delta: number) {
    const camX = this.cameras.main.scrollX;
    this.backdrops.forEach((b) => b.update(camX, delta));
    this.placeVignette();

    // Read one-shot presses every frame so a stale press never fires later.
    const ePressed = Phaser.Input.Keyboard.JustDown(this.keys.keyE);

    updatePlayerMovement(this.player, this.keys, this.locked);
    this.puffOnJumpOrLand();
    if (this.locked) {
      this.promptText.setVisible(false);
      return;
    }
    this.sectionCam.update(this.player.x, this.player.y);

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const onGround = body.blocked.down || body.touching.down;
    const bounds = this.player.getBounds();
    const near = this.interactables.find(
      (i) => (!i.needsGround || onGround) && Phaser.Geom.Intersects.RectangleToRectangle(bounds, i.sensor),
    );

    if (!near) {
      this.promptText.setVisible(false);
      return;
    }
    if (near.key === 'auto') {
      near.run();
      return;
    }
    this.promptText.setText(near.prompt).setPosition(near.promptX, near.promptY).setVisible(true);

    const fire =
      (near.key === 'e' && ePressed) ||
      (near.key === 'right' && (this.keys.cursors.right.isDown || this.keys.keyD.isDown));
    if (fire) near.run();
  }

  /** A puff of spores at the feet when the player leaves or hits the ground. */
  private puffOnJumpOrLand() {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    if (!body.enable) return;
    const onGround = body.blocked.down || body.touching.down;
    const feetY = this.player.y + PLAYER_HALF_H;
    if (onGround && !this.wasOnGround) this.dust.land(this.player.x, feetY);
    else if (!onGround && this.wasOnGround && body.velocity.y < 0) this.dust.jump(this.player.x, feetY);
    this.wasOnGround = onGround;
  }

  /** Camera flies into the exhibit's screen, then the screen switches to the project's details. */
  private zoomInto(hall: Hallway, exhibit: Exhibit) {
    this.locked = true;
    this.promptText.setVisible(false);
    this.player.setVelocity(0, 0);
    this.sectionCam.pause();
    const zoom = Math.min(SCREEN_W / (exhibit.screen.width + 48), SCREEN_H / (exhibit.screen.height + 48));
    this.moveView(exhibit.screen.centerX, exhibit.screen.centerY, zoom, ZOOM_MS, () => {
      exhibit.display.showDetails();
      this.viewing = { hall, exhibit };
      gameEvents.emit(GameEvent.ProjectView, { project: exhibit.project, categoryTitle: hall.category.title });
    });
  }

  private onViewingKey(e: KeyboardEvent) {
    if (!this.viewing) return;
    const { exhibit } = this.viewing;
    if (e.key === 'Escape' || e.key.toLowerCase() === 'e') {
      this.viewing = null;
      exhibit.display.showPreview();
      gameEvents.emit(GameEvent.ProjectView, null);
      this.zoomOut();
      return;
    }
    const n = Number(e.key);
    const link = Number.isInteger(n) && n >= 1 ? exhibit.display.links[n - 1] : undefined;
    if (link) openLink(link.url);
  }

  private zoomOut() {
    const s = SectionCamera.scrollFor(this.player.x, this.player.y);
    this.moveView(s.x + SCREEN_W / 2, s.y + SCREEN_H / 2, 1, ZOOM_MS, () => {
      this.sectionCam.resume(this.player.x, this.player.y);
      this.locked = false;
    });
  }
}
