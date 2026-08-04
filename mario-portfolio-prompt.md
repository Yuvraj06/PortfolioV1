# Project Brief: Mario-Style Interactive Portfolio
  
Use this as a prompt for an AI coding assistant (Claude Code, Cursor, etc.) or as your own build spec.

## Concept
A playable, side-scrolling platformer portfolio inspired by the aesthetic of classic 8-bit Mario games (original-style, non-Nintendo assets — see Assets section). The player walks/runs/jumps through a level that doubles as portfolio navigation. Different areas of the level correspond to different sections of the portfolio.

## Tech Stack
- **Phaser 3** (JavaScript/TypeScript game framework) for the game engine, physics, tilemaps, and scene management
- **Tiled** (free map editor) for level design, exported as JSON and loaded into Phaser
- Static hosting: GitHub Pages, Netlify, or Vercel — no backend required
- Optional: React wrapper around the Phaser canvas if you want the surrounding page (nav, skip button, contact form) to be React-based

## Level Structure

### 1. Overworld (opening area)
- Classic ground-level platforming: player spawns, can run and jump
- Light decoration only (clouds, bushes, a few coin blocks) — this section exists purely to set tone, not gate content
- A visible **"Skip to full portfolio"** button/link present from the start (accessibility + recruiter-speed concern)

### 2. Tunnel Section (project categories)
- Player reaches 2–3 pipes, each leading to a themed sub-area or triggering an overlay:
  - **Pipe 1 — Robotics**: industrial/underground tileset, showcases robotics projects
  - **Pipe 2 — CS**: different palette (e.g. "castle/tech" tones), showcases CS projects
  - **Pipe 3 — Game Dev**: showcases game dev projects (this one can be the most playful/detailed since it's self-referential)
- Each pipe entry triggers either:
  - (Simpler) a modal/overlay over the canvas with project title, description, tech stack, screenshots, and GitHub/demo links
  - (More ambitious) a short separate mini-scene themed to that category

### 3. End Section (About / Contact)
- Flagpole or castle at the end of the level = About Me + Contact section
- Contact form, resume download link, social/GitHub links

## Core Mechanics Needed
- Player movement: left/right run, jump, gravity, ground collision
- Camera that follows the player horizontally
- Collision detection for pipe entry triggers
- Scene/overlay transition system (fade in/out is enough — no need for anything fancy)
- Mobile: on-screen D-pad + jump button (touch controls), since keyboard-only will lose mobile visitors
- A parallel plain-HTML/text version of your resume and project details (hidden or on a `/resume` route) for SEO and applicant tracking systems, since game canvases aren't crawlable

## Assets
- Do **not** use ripped Nintendo/Mario sprites directly — legal risk when tied to your name/job search
- Use itch.io "NES-style" or "retro platformer" tilesets that are original/CC-licensed but evoke the same aesthetic (search itch.io for terms like "8-bit platformer tileset," "retro pixel art pack," "NES-style tileset")
- Keep a consistent palette and tile size (16x16 or 32x32) across all custom sprites you add

## Suggested Build Order (MVP-first)
1. Set up Phaser project, get a player sprite moving and jumping on a flat test level
2. Build the overworld level in Tiled, import into Phaser
3. Add camera follow + basic decorations
4. Add pipe collision triggers → wire up simple modal overlays with placeholder project text
5. Fill in real project content (robotics / CS / game dev) into the modals
6. Add flagpole/end trigger → About/Contact section
7. Add mobile touch controls
8. Add "Skip to full portfolio" link and the parallel plain-HTML resume page
9. Polish: sound effects, coin collectibles, small animations
10. Deploy to GitHub Pages / Netlify

## Admin / Content Management
All portfolio content (categories, project entries, About/Contact text) should be editable without touching code, so the site can be updated anytime.

- **Data separation**: keep all editable content (category names, pipe→category mapping, project title/description/tech stack/links/screenshots, About/Contact text) in a single structured source — either a JSON/YAML file or a small database — never hardcoded into game logic. The game reads from this data to render modals/pipes.
- **Simple option (no backend)**: a JSON file (e.g. `content.json`) that the Phaser game fetches at load time. Editing content means editing this one file. Pair with a lightweight local "admin page" (a plain HTML form that reads/writes this JSON) if you want a UI instead of hand-editing JSON — this can run entirely client-side for personal use, exporting the updated JSON for you to commit and redeploy.
- **Full option (real admin panel + backend)**: use a small headless CMS (e.g. Sanity, Supabase, or a simple custom backend with a database) with an authenticated admin page where you can log in, add/edit/delete categories and projects, and the live site fetches this data via an API call on load. This lets you update content without redeploying code or touching Git at all.
- **Recommendation**: start with the JSON-file approach for v1 (fastest, zero backend cost) — it already satisfies "changeable without code changes." Upgrade to a headless CMS later only if you find yourself wanting to edit from your phone or want changes to go live instantly without a redeploy.
- Whichever option you pick, define a clear schema up front, e.g.:
  ```json
  {
    "categories": [
      { "id": "robotics", "pipeId": "pipe1", "title": "Robotics", "projects": [
        { "title": "...", "description": "...", "techStack": ["..."], "links": { "github": "...", "demo": "..." }, "image": "..." }
      ]}
    ],
    "about": { "bio": "...", "contact": { "email": "...", "linkedin": "...", "resume": "..." } }
  }
  ```

## Non-goals for v1 (avoid scope creep)
- Full separate playable levels per project category (a modal is enough)
- Enemies, combat, or complex level hazards
- Save/progress state — the level is short enough that a page reload is fine
