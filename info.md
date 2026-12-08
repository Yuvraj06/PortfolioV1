# info.md

Last updated: 2026-12-08

## What this is
A portfolio you play as a side-scrolling platformer in a mossy cave, at yuvrajbakshi.com.
You fall down pits into cave rooms where every project sits on a framed screen you can zoom into.

## Stack
- Phaser 4: 2D game engine, handles physics, camera and sprites.
- React 19: title screen, skip link, and a screen-reader mirror of the project shown in-game.
- TypeScript + Vite: type safety and a fast dev server.
- Python + Pillow/numpy/scipy (tools only): cuts the art pack into game sprites.
- @fontsource (Alegreya SC, Alegreya Sans): fonts bundled with the site, so no requests go to Google.
- Cloudflare Pages + Functions, D1 (database), R2 (file storage): hosting, the content API and admin sign-in. Cheap, fast, videos handled as YouTube links.

## Run it
```
npm install
npm run dev          # http://localhost:5173  (dev only: window.__game is the Phaser game, for profiling)

# content API (optional locally; without it the site uses its bundled content)
cp .dev.vars.example .dev.vars   # once
npm run db:migrate:local         # once
npm run dev:api                  # http://localhost:8788, Vite forwards /api and /media to it
npm run build        # typecheck + production build

# art (only when changing it)
pip3 install pillow numpy scipy
python3 tools/build_mossy.py        # rebuild cave art from assets/ into public/sprites/mossy/
```
The raw art goes in `assets/` (gitignored): the "Mossy Cavern" pack by Maaot from itch.io (unzip its zips there), the AI-made room props in `assets/RoboticsRoom/`, `assets/ComputerScienceRoom/`, `assets/GameDevRoom/`, and the surface pieces in `assets/surface/`. Images with a solid black background get it cut out automatically.

## Current state
- **Title screen**: CRT TV with scanlines, flicker and colour fringing. The live first screen of the level shows through the glass. Menu: Play (desktop only), Portfolio, Live Projects. Play zooms the TV and the game camera in together.
- **Three pages, one site** (`src/Root.tsx` picks by path; each is its own bundle, so phones never download the game):
  - `/` the game (desktop). Phones/tablets see the title screen with links instead.
  - `/mobile` the whole portfolio as one quiet scrolling page (layout M3): name, bio, projects grouped by category as rows you tap to open (picture or muted YouTube loop, description, links), contact. Works at any width; the title screen's Portfolio item and the in-game skip link go here.
  - `/admin` edit everything (see below).
  - `/live` live projects as big square rune-stone cards (layout L2). Picture in the stone's window; with no picture, the rune stone and the project's name. Empty state until projects are added.
- **Fallback pictures**: each room's props on a teal glow (`public/sprites/mossy/art/`, 9 of them). Projects with no screenshot get one from their room on /mobile; any project can pick one as `image: 'art:<key>'`.
- **Look**: painted mossy cave (Mossy Cavern pack), colour-matched to the pack's own screenshots: cyan haze glowing in the middle, far layers washed out to light teal, near layers darker, navy hanging leaves, soft out-of-focus light dots. Nine layers scroll at different speeds: two far cave walls, a thick cyan fog bank, a mid layer (with faded animated plants), dense ground fog, dark teal haze patches so the fog isn't all white, a thin mist in front of the ground, big dark plants (some animated) standing in front of it, and the hanging leaves. Fog drifts on its own. Navy vignette on the screen edges.
- **Player**: the BlueWizard from the pack, 56 px tall, with idle, walk and jump (jump plays once and holds until landing). Collision box is narrower than the art (18 x 44) and level with the feet. Rides tunnels in a mid-jump pose.
- **Pits**: a soft round shadow where the fog meets the tunnel and a fade to black at the bottom, so there are no straight cut lines. The ground fades into black below instead of meeting a hard black block (`fadeRect` in `src/shared/solid.ts`).
- **Ground**: bright moss edge behind the player and a strip of mixed grass blades in front, so the player walks through the grass; rocks and plants sit behind it so it hides their bases. Solid black underneath, with a lower row of mossy black mounds in front for depth (kept clear of the pit tunnels so the travel cut stays hidden).
- **One world, one scene.** No scene changes anywhere.
- **Fixed-screen camera**: sits on one 960x480 screen, slides to the next when the player crosses an edge.
- **Sharp at any size**: the canvas is drawn at up to 2x (`RENDER_SCALE` in `src/game/constants.ts`, picked from window size and pixel density) and the camera zooms in to match. The camera pivots on its top-left corner and has no Phaser bounds; every move goes through `setView` / `moveView` in WorldScene. In-game text is rendered at 3x.
- **Any aspect ratio**: the game keeps its 2:1 frame; bars around it use the vignette's dark navy so they blend in. The title screen's lettering is sized as a share of the TV (CSS container units), so it scales with the TV in any window shape instead of being cut off.
- **Particles**: glowing spores drifting up behind the player and a few fireflies in front, in every cave area (pre-filled so areas never start empty), plus a spore puff at the feet on jumping and landing (`src/features/cave/particles.ts`).
- Surface is 3 screens: start + About board → a pit per category side by side → contact screen with flag. A wall past the flag ends the surface.
- **Travel**: walk into a pit and you fall. The camera follows fast down a moss tunnel, cuts to the room's own tunnel, and you drop out of a hole in the room's ceiling. The cut is invisible: both views are black earth + one tunnel with the texture lined up (see `src/shared/layout.ts`). Each pit's deeper tunnel only shows while it's ridden, so neighbours never appear in the cut view.
- **Rooms**: moss caves with the same parallax backdrop, one per category, each in its own stretch so it can grow. Projects are mossy rune signboards hanging from the ceiling on two vines, the project in the sign's window, with a soft glow in the category's accent colour. Exit = tunnel in the right wall; you pop back out of the same pit. Themed props (AI-made, run through a matching pass: cooled to the cave teal, softer colour, base faded to black) stand in the widest free stretches of floor; glowing bits (eyes, lanterns) get a soft pulsing light. The hard right-angle seams (wall to floor, wall to ceiling, around the ceiling hole and the exit mouth) are hidden behind big moss clumps and hanging moss.
- Exhibits: press E, the camera zooms into the sign and its screen switches to the project's details (title, description, tech, links). Press 1-9 or click to open a link; E or Esc switches back and zooms out. No popup. A hidden on-page region repeats the details for screen readers.
- Start screen: painted notice board with the About me text.
- **Fonts**: Alegreya SC for titles, Alegreya Sans for text, bundled with the site (`@fontsource`, Latin only). In the game, text is tinted toward the cave with a soft dark-teal halo instead of a hard outline, so it blends in (`src/shared/fonts.ts`, `caveText()`). The title screen's pixel lettering is unchanged on purpose.
- Contact: jump into a glowing rune stone from below. It bumps, pops an icon and opens Email / LinkedIn / Resume. A lantern post marks the end of the level.
- **Animated plants** (part 2), kept sparse: swaying grass, glowing blue flowers with a soft pulsing light, and the odd poison plant and blue jump plant, all on a loop with random start frames and speeds so nothing moves in sync, played at 70% of the pack's speed. Also in the back layer (faded, at the foot of the painted mid mounds and trunks, plus a few loose ones), the front layer (dark silhouettes), and hanging upside down from the room ceilings. Sheets are trimmed, every frame kept (half the frames looked choppy once slowed down), 256 colours (610 KB for all 13).
- Floor props (rocks, plants, tufts, animated plants) are scattered with a fixed seed, so the layout is the same every visit but never repeats screen to screen.

## Content and API
- Site content (bio, contact, categories and projects, live projects) is one JSON document in D1, served at `GET /api/content` (re-checked on every page load, 304 when unchanged). The site loads it before showing anything and falls back to `src/content/content.json` if the API is down or slow (3 s).
- Admin API (`/api/admin/*`): `GET/PUT content` (checked by `src/content/validate.ts`, shared with the site; a save based on an old version is refused), `revisions` (last 50 saves, restore), `media` (upload PNG/JPG/WebP/GIF up to 8 MB or PDF up to 15 MB to R2, served at `/media/<random>.ext`).
- Only the admin can use it: one password (`functions/_lib/auth.ts`). Only a salted PBKDF2 hash is stored, as the `ADMIN_PASSWORD_HASH` secret (`npm run admin:hash`); nothing about it reaches the browser. Signing in sets a 12-hour HttpOnly, SameSite=Strict session cookie (only its hash is stored). Brute force: 5 wrong tries per IP locks that IP for 15 minutes, 30 per hour pauses all sign-in, every wrong try is slowed down, the check is constant-time. Changes must come from the site's own origin. `/admin` can't be framed (`public/_headers`).
- Each project can set what its in-game screen shows: title card, picture, or video. Video screens show the YouTube thumbnail with a play mark; zooming in plays the video muted and looping over the screen, with the title and links along the bottom.
- Going live: step-by-step in `DEPLOY.md` (Cloudflare account, D1 and R2, Pages, admin password).

## Admin (/admin)
- Layout: sections on the left (Profile & contact, Live projects, each room, + New room), the list in the middle, the editor, and a live preview on the right (the in-game sign, the /mobile row, the /live card) that updates as you type. Uses the real /mobile and /live components, so it can't drift from the site.
- Edit: name, bio, email, LinkedIn, resume (upload a PDF or paste a link); rooms (name, look, add, delete); projects (title, description, tech tags, GitHub, demo, picture = upload / built-in / none, YouTube link, what the in-game screen shows); live projects (title, link, picture).
- Reorder by dragging or the arrow buttons. Delete asks first. Nothing goes live until Save (also Cmd/Ctrl+S). Unsaved changes are marked and leaving the page warns you. History restores any of the last 50 versions (then Save to make it live).
- Signed out, /admin is a blank page with one password box. Log out is in the top bar.
- Problems are checked before saving and listed in plain words. Its own small bundle (23 KB), no game code.

## In progress
- **Art pass done.** Environment, plant animations, the BlueWizard player, themed props in all three rooms, and painted surface pieces. No pixel art left.

## Next up
1. Make the site sturdier: responsive layout, bug sweep.
2. Go live on Cloudflare (DEPLOY.md), then fill in real projects through /admin.
3. Add a screenshot per project (`image` field) so the screens show real work.
4. Page meta: description, OG image, favicon check.
5. Delete the old Nintendo rips in `src/sprites/` and `tools/extract_world.py` (nothing uses them).

## Decisions
- 2026-12-08: Art from the Mossy Cavern pack (Maaot). License allows free and commercial use and changes, no credit needed, but no sharing the raw files. So the raw pack stays out of git and only the cut-down game sprites are committed. No credit shown, by choice.
- 2026-12-08: Admin sign-in is a password checked by our own API instead of Cloudflare Zero Trust Access: simpler to set up and use, with lockouts against guessing.
- 2026-12-08: Admin layout: A1's sidebar and list with A2's live preview.
- 2026-12-08: Content stored as one JSON document (plus revisions) rather than tables: it's small, always edited together, saved atomically, and easy to undo.
- 2026-12-08: Videos on in-game screens are a page element laid over the canvas while zoomed in (a YouTube embed can't be drawn into the canvas).
- 2026-12-08: Sharpness by drawing the canvas at 2x with a matching camera zoom, instead of a bigger world: no game coordinates changed. Phaser's camera bounds and pan/zoom effects assume a centred pivot, so the camera is driven directly instead.
- 2026-12-08: Kept the fixed 2:1 frame (with blended bars) rather than stretching the view to fill wide windows: the fixed screens and the hidden travel cut depend on every view being exactly one screen.
- 2026-12-08: /mobile layout M3 (minimal rows) and /live layout L2 (rune stones), picked from three options each. /mobile doubles as the regular portfolio, replacing the guessed portfolio subdomain.
- 2026-12-08: Resume link left empty until the admin can set it; empty contact links are hidden everywhere (the game shows two stones instead of three).
- 2026-12-08: Project details show on the in-game screen itself (zoomed in) instead of a popup panel, so you never leave the game world.
- 2026-12-08: Font option A "Storybook" (Alegreya SC + Alegreya Sans) over rounded, fantasy and modern options: suits the painted art and stays readable. Main menu keeps its pixel lettering as a retro contrast.
- 2026-12-08: The boards get a stronger colour match than props (wood pulled to slate teal) so big flat surfaces don't stand out warm against the cave.
- 2026-12-08: The rune signboard became the project frame (hung from the ceiling) instead of the moss frame on a post. It holds a bigger screen and reads as a sign.
- 2026-12-08: AI-made room props go through a colour-matching pass in the build script instead of being used as-is, so they sit in the pack's palette. Placement is automatic (widest free floor), so adding a project never needs props moved by hand.
- 2026-12-08: Player is the pack's BlueWizard instead of the old pixel character, so the hero matches the world. All its frames are cropped to one shared box so the feet never shift between animations.
- 2026-12-08: Solid colour blocks are a stretched 1x1 image (`src/shared/solid.ts`), never `scene.add.rectangle`. Phaser draws shapes through a different renderer, and switching between it and images every few objects dropped the game to ~35 fps. Measured: 33 rectangles off = back to 60.
- 2026-12-08: Plant animations as small sprite sheets (every other frame, 256-colour PNG) instead of separate frame files: 256-colour PNGs, all frames kept. Their sizes (and where the painted mounds, trunks and hills sit in the bands, so plants can grow on them) are written into `src/shared/mossyArt.ts` by the build script.
- 2026-12-08: Colours taken from the pack's itch.io screenshots (cyan atmosphere, not the dark green of the raw tiles).
- 2026-12-08: Option A "Mossy Cavern" (whole world is a cave) over a dusk forest or a bright daytime look.
- 2026-12-08: Pits (A1) instead of pipes, cave mouths or thorn gates. Falling in feels natural in a cave and keeps the hidden-cut travel.
- 2026-12-08: Rooms built from the pack's moss tiles now; themed props come later from AI images matched to the pack's style.
- 2026-12-08: Parallax layers are seamless repeating strips (tile sprites) shifted by the camera, not scattered objects. Works the same on the surface and inside rooms, clips to each room for free, and stays cheap.
- 2026-12-08: Game renders smooth (no pixel-art mode) for the painted art.
- 2026-12-04: One world instead of separate scenes, so moving around is only ever camera movement. Everything is static images and colliders, so it stays light on weak PCs.
- 2026-12-04: Fixed-screen camera instead of follow-cam. Each stop gets a clean, composed screen.
- 2026-12-04: Travel uses a hidden cut instead of one long winding tunnel. Shorter, cleaner, and rooms don't have to sit under their entrances.
- 2026-12-04: Title zoom is done by Phaser's camera, not a CSS transform on the game (Phaser measures its container with getBoundingClientRect, which a transform would break).
- 2026-12-04: Original title screen instead of copying Super Mario Bros.
- 2026-12-04: Title screen in React/CSS, not Phaser. Crisp text, real links, keyboard and screen-reader friendly.
- 2026-12-04: Exhibits are screens with a camera zoom (redesign options B + D).
- 2026-12-04: All sprites load through one manifest (`src/shared/sprites.ts`), so art can be swapped by replacing files.
- 2026-12-04: Code is grouped by feature in `src/features/<name>/` (title, overworld, cave, tunnels, hallway, contact). Shared helpers in `src/shared/`. `src/game/` holds only the engine setup and the one scene.
- 2026-12-04: All categories on one surface screen instead of one screen each. Less walking, and you see every section at once.

## Known issues
- The pack's dash animations aren't used (no dash move yet).
- The travel cut happens mid-ride at full speed and hasn't been checked frame by frame by a person yet.
- Contact blocks open links shortly after a key press. Chrome allows that; Safari may block the new tab. Not yet tested by hand.
- Console shows "Cannot suspend a closed AudioContext" after hot reload. Comes from React dev mode creating the game twice. Harmless.
- Keyboard only. Touch devices get the title screen links instead of the game.
- Placeholder projects are still in content.json and the resume isn't set (bio, email and LinkedIn are real). No live projects yet.
