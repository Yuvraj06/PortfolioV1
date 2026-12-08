# info.md

Last updated: 2026-12-08

## What this is
A portfolio you play as a side-scrolling platformer in a mossy cave, at yuvrajbakshi.com.
You fall down pits into cave rooms where every project sits on a framed screen you can zoom into.

## Stack
- Phaser 4: 2D game engine, handles physics, camera and sprites.
- React 19: title screen and overlays (project details panel, skip link).
- TypeScript + Vite: type safety and a fast dev server.
- Python + Pillow/numpy/scipy (tools only): cuts the art pack into game sprites.

## Run it
```
npm install
npm run dev          # http://localhost:5173  (dev only: window.__game is the Phaser game, for profiling)
npm run build        # typecheck + production build

# art (only when changing it)
pip3 install pillow numpy scipy
python3 tools/build_mossy.py        # rebuild cave art from assets/ into public/sprites/mossy/
python3 tools/generate_sprites.py   # redraw the leftover pixel sprites (never overwrites)
```
The raw art pack goes in `assets/` (gitignored). Get "Mossy Cavern" by Maaot from itch.io and unzip `Mossy Assets.zip` there.

## Current state
- **Title screen**: CRT TV with scanlines, flicker and colour fringing. The live first screen of the level shows through the glass. Menu: Play (desktop only), Portfolio, Live Projects. Play zooms the TV and the game camera in together.
- Phones/tablets only see the title screen with the two links. The game never loads there.
- **Look**: painted mossy cave (Mossy Cavern pack), colour-matched to the pack's own screenshots: cyan haze glowing in the middle, far layers washed out to light teal, near layers darker, navy hanging leaves, soft out-of-focus light dots. Nine layers scroll at different speeds: two far cave walls, a thick cyan fog bank, a mid layer (with faded animated plants), dense ground fog, dark teal haze patches so the fog isn't all white, a thin mist in front of the ground, big dark plants (some animated) standing in front of it, and the hanging leaves. Fog drifts on its own. Navy vignette on the screen edges.
- **Ground**: bright moss edge behind the player and a strip of mixed grass blades in front, so the player walks through the grass; rocks and plants sit behind it so it hides their bases. Solid black underneath, with a lower row of mossy black mounds in front for depth (kept clear of the pit tunnels so the travel cut stays hidden).
- **One world, one scene.** No scene changes anywhere.
- **Fixed-screen camera**: sits on one 960x480 screen, slides to the next when the player crosses an edge.
- Surface is 3 screens: start + About board → a pit per category side by side → contact screen with flag. A wall past the flag ends the surface.
- **Travel**: walk into a pit and you fall. The camera follows fast down a moss tunnel, cuts to the room's own tunnel, and you drop out of a hole in the room's ceiling. The cut is invisible: both views are black earth + one tunnel with the texture lined up (see `src/shared/layout.ts`). Each pit's deeper tunnel only shows while it's ridden, so neighbours never appear in the cut view.
- **Rooms**: moss caves with the same parallax backdrop, one per category, each in its own stretch so it can grow. Projects are moss-framed screens on twisted posts with a soft glow in the category's accent colour. Exit = tunnel in the right wall; you pop back out of the same pit.
- Exhibits: press E, camera zooms into the screen, details panel opens. Esc zooms back out.
- Contact: jump into a block from below. It bumps, pops an icon and opens Email / LinkedIn / Resume.
- **Animated plants** (part 2), kept sparse: swaying grass, glowing blue flowers with a soft pulsing light, and the odd poison plant and blue jump plant, all on a loop with random start frames and speeds so nothing moves in sync, played at 70% of the pack's speed. Also in the back layer (faded, at the foot of the painted mid mounds and trunks, plus a few loose ones), the front layer (dark silhouettes), and hanging upside down from the room ceilings. Sheets are trimmed, every frame kept (half the frames looked choppy once slowed down), 256 colours (610 KB for all 13).
- Floor props (rocks, plants, tufts, animated plants) are scattered with a fixed seed, so the layout is the same every visit but never repeats screen to screen.

## In progress
- **Art pass: part 1 (environment) and part 2 (plant animations) done.** Part 3 = main character (BlueWizard).
- Themed room props: prompts written in `ai-prop-prompts.txt`, waiting on AI-generated images in `assets/ai/`.

## Next up
1. Part 3: replace the pixel player with the BlueWizard animations.
2. Replace the leftover pixel art (About board, contact blocks, flag, icons) with painted versions (prompts ready).
3. Fill in real content in `src/content/content.json`: projects, bio, contact, and the two site links.
4. Add a screenshot per project (`image` field) so the screens show real work.
5. Page meta: description, OG image, favicon check.
6. Delete the old Nintendo rips in `src/sprites/` and `tools/extract_world.py` (nothing uses them).

## Decisions
- 2026-12-08: Art from the Mossy Cavern pack (Maaot). License allows free and commercial use and changes, no credit needed, but no sharing the raw files. So the raw pack stays out of git and only the cut-down game sprites are committed. No credit shown, by choice.
- 2026-12-08: Solid colour blocks are a stretched 1x1 image (`src/shared/solid.ts`), never `scene.add.rectangle`. Phaser draws shapes through a different renderer, and switching between it and images every few objects dropped the game to ~35 fps. Measured: 33 rectangles off = back to 60.
- 2026-12-08: Plant animations as small sprite sheets (every other frame, 256-colour PNG) instead of separate frame files: 256-colour PNGs, all frames kept. Their sizes (and where the painted mounds, trunks and hills sit in the bands, so plants can grow on them) are written into `src/shared/mossyArt.ts` by the build script.
- 2026-12-08: Colours taken from the pack's itch.io screenshots (cyan atmosphere, not the dark green of the raw tiles).
- 2026-12-08: Option A "Mossy Cavern" (whole world is a cave) over a dusk forest or a bright daytime look.
- 2026-12-08: Pits (A1) instead of pipes, cave mouths or thorn gates. Falling in feels natural in a cave and keeps the hidden-cut travel.
- 2026-12-08: Rooms built from the pack's moss tiles now; themed props come later from AI images matched to the pack's style.
- 2026-12-08: Parallax layers are seamless repeating strips (tile sprites) shifted by the camera, not scattered objects. Works the same on the surface and inside rooms, clips to each room for free, and stays cheap.
- 2026-12-08: Game renders smooth (no pixel-art mode) for the painted art; the leftover pixel sprites switch to crisp filtering one by one.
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
- About board, contact blocks, flag and icons are still pixel art, so they don't match the painted cave yet.
- Site links are guesses: `portfolio.yuvrajbakshi.com` and `projects.yuvrajbakshi.com`. Change them in `content.json`.
- The travel cut happens mid-ride at full speed and hasn't been checked frame by frame by a person yet.
- Contact blocks open links shortly after a key press. Chrome allows that; Safari may block the new tab. Not yet tested by hand.
- Console shows "Cannot suspend a closed AudioContext" after hot reload. Comes from React dev mode creating the game twice. Harmless.
- Keyboard only. Touch devices get the title screen links instead of the game.
- Placeholder projects and bio are still in content.json.
