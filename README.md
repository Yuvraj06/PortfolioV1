# Yuvraj Bakshi — portfolio you can walk through

A portfolio built as a small side-scrolling game set in a mossy cave. You walk a
wizard across the surface, drop into a pit for each area of work, and every project
hangs on a rune sign in its own room — walk up, press **E**, and the camera zooms
into the sign to show the project. A plain scrolling version, a live-projects page
and an admin panel sit alongside it.

**Live at [yuvrajbakshi.com](https://yuvrajbakshi.com)**

![Title screen: a CRT TV showing the live level behind a pixel-art menu](docs/images/title.jpg)

## A walk through

| | |
|---|---|
| ![The start screen with the About me notice board](docs/images/about.jpg) | ![The surface with one pit per category](docs/images/pits.jpg) |
| **The start.** Painted cave, fog, drifting spores, and an About board. | **One pit per category.** Jump in to ride a moss tunnel down to that room. |
| ![The Robotics room with its workbench and robot props](docs/images/room.jpg) | ![The Computer Science room with two hanging project signs](docs/images/signs.jpg) |
| **Themed rooms.** Each category has its own props and lights. | **Project signs.** One per project, hanging from the ceiling. |

![Zoomed into a sign: the project's title, description and tech on the screen](docs/images/screen.jpg)

**Zoom in** with **E**: the sign's own screen switches to the project's details,
links open with **1–9** or a click, and **E** / **Esc** zooms back out. A project can
also show a picture or play its YouTube video, muted and looping, right on the sign.

## The other pages

| `/mobile` and `/live` on a phone | `/live` |
|---|---|
| ![The mobile portfolio and the live projects page on phone-sized screens](docs/images/mobile.jpg) | ![Live projects as square rune-stone cards](docs/images/live.jpg) |

- **`/mobile`** — the whole portfolio as one quiet scrolling page. Phones get this
  (the game needs a keyboard), and it doubles as the regular portfolio.
- **`/live`** — projects that are online, as square stone cards. No picture? The card
  shows the project's name on a rune stone.
- **`/admin`** — edit everything without touching code (below).

## The admin panel

![The admin: sections, project list, editor and a live preview of the sign](docs/images/admin.jpg)

- Profile, bio, email, LinkedIn and resume (upload a PDF or paste a link).
- Rooms and projects: text, tech tags, links, a picture (upload, pick a built-in
  one, or none), a YouTube link, and what the in-game screen shows.
- Live projects for `/live`.
- A **live preview** of the sign, the `/mobile` row and the `/live` card as you type.
- Drag to reorder, nothing goes live until **Save**, and **History** restores any of
  the last 50 versions.
- Behind one password, checked only on the server against a salted hash, with
  lockouts after repeated wrong tries and an HttpOnly session cookie.

## How it works

- **One world, no scene changes.** Surface, tunnels and rooms all live in a single
  Phaser scene. The camera never follows the player: it rests on one 960 × 480
  screen and slides to the next when you cross an edge.
- **Pits with a hidden cut.** Falling into a pit rides a tunnel down, then jumps to
  the room's own tunnel at a point where both views are identical (black earth and
  one tunnel, textures lined up), so the cut can't be seen. Rooms can be any width
  without moving anything else.
- **Layered cave.** Nine parallax layers (far walls, cyan and dark fog, mid mounds,
  near mist, front plants, hanging leaves), animated plants, spores and fireflies,
  a vignette, and grass drawn in front of the player so they walk through it.
- **Sharp at any size.** The canvas is drawn at up to 2× with a matching camera zoom,
  text at 3×, and the frame keeps its shape in any window with the bars blended in.
- **Content from an API.** Everything the site shows is one JSON document from
  `/api/content` (Cloudflare D1). The site falls back to its bundled copy if the API
  is slow or down. Uploads live in Cloudflare R2.
- **60 fps.** Solid colour blocks are drawn as tinted images, never as Phaser shapes
  (mixing the two was costing ~25 fps), and each page is its own bundle so `/mobile`
  never downloads the game engine.

## Tech

| | |
|---|---|
| Game | [Phaser 4](https://phaser.io) (arcade physics, WebGL) |
| UI | React 19, TypeScript, Vite |
| Fonts | Alegreya SC and Alegreya Sans, bundled with `@fontsource` |
| Hosting and API | Cloudflare Pages + Functions, D1, R2 |
| Art pipeline | Python (Pillow, NumPy, SciPy) |

## Run it locally

```bash
npm install
npm run dev                     # http://localhost:5173 (uses the bundled content)
```

With the content API and admin:

```bash
cp .dev.vars.example .dev.vars  # once, then add your password hash (npm run admin:hash)
npm run db:migrate:local        # once: creates the local database
npm run dev:api                 # API on :8788 — leave it running
npm run dev                     # http://localhost:5173 and /admin
```

Other scripts: `npm run build`, `npm run lint`, `npm run deploy` (build and upload to
Cloudflare Pages). Going live from scratch is step by step in [DEPLOY.md](DEPLOY.md).

## Project layout

Code is grouped by feature, so each part can be worked on alone:

```
src/
  features/
    title/       CRT title screen
    overworld/   the surface: pits, About board
    cave/        parallax backdrop, fog, floors, plants, particles
    tunnels/     tunnels and the hidden-cut travel
    hallway/     rooms, project signs and screens, in-game video
    contact/     rune stones and the end lantern
    mobile/      /mobile
    live/        /live
    admin/       /admin
  shared/        small helpers used by several features
  game/          Phaser setup and the one world scene
  content/       content types, validation and the bundled copy
functions/       the Cloudflare API (/api/content, /api/admin/*, /media)
migrations/      database tables
tools/           the art pipeline
public/sprites/  all game art, ready to use
```

`info.md` holds the current state of the project and the reasoning behind decisions.

## Art

Game art is cut, colour-matched and baked by `tools/build_mossy.py` into
`public/sprites/mossy/`. Only these finished files are in the repo; the raw source
packs live in `assets/` locally and are not committed. The sizes and frame layouts
the code relies on are generated into `src/shared/mossyArt.ts` by the same script,
and `public/sprites/README.md` lists every file.
