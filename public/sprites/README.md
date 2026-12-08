# Sprites

Every image the game draws lives here. To change one, **replace the PNG and keep the same size**.
No code changes needed. Refresh the page to see it.

## Cave art (`mossy/`)

Painted art cut from the **Mossy Cavern** pack by Maaot. **Don't edit these by hand.**
They're rebuilt from the raw pack in `assets/` (not in git) by:

```
pip3 install pillow numpy scipy
python3 tools/build_mossy.py
```

Shown at 1x (already at game size), with smooth scaling.

| File | Size | Notes |
|---|---|---|
| `bg-far1.png`, `bg-far2.png`, `bg-mid.png` | 1920 x 480 | Background layers. Repeat sideways. Scroll slower the further back they are. |
| `fog-back.png`, `fog-front.png` | 1920 x 480 | Fog banks. Repeat sideways and drift slowly. |
| `fog-dark.png` | 1920 x 480 | Dark teal haze patches mixed into the fog. |
| `fog-near.png` | 1920 x 480 | Thin mist between the ground and the front plants. |
| `grass-front.png` | 2048 x 48 | Grass blades drawn in front of the player. Repeats sideways. |
| `fg-plants.png` | 1920 x 480 | Big dark plants standing in front of the ground. Scrolls a bit faster than the world. |
| `fg.png` | 1920 x 480 | Navy hanging leaves. Scrolls fastest. |
| `glow.png` | 96 x 96 | Soft round light, tinted on top of glowing flowers. |
| `plants/*.png` | various | Animated plant sprite sheets, 10 frames per row. Frame sizes are in `src/shared/mossyArt.ts` (generated). |
| `vignette.png` | 960 x 480 | Dark screen edges, fixed to the camera. |
| `moss-top.png` / `moss-bottom.png` | 256 x 64 | Floor edge / ceiling edge. Repeat sideways. |
| `moss-left.png` / `moss-right.png` | 64 x 128 | Wall edges. Repeat downwards. |
| `moss-corner-l.png` / `moss-corner-r.png` | 64 x 64 | Rounded lips on each side of a pit. |
| `tunnel-v.png` / `tunnel-h.png` | 128 x 128 | Moss tunnel, up-down and sideways. |
| `exhibit-frame.png` | 480 x 384 | Project screen frame, saved at 3x so it stays sharp when the camera zooms in. Shown at 160 x 128. |
| `props/*.png` | various | Rocks, still plants, moss tufts, lower-ground mounds and the exhibit post. |

## Pixel sprites

Drawn at **native size** and shown at **2x** with crisp pixels. Made by `tools/generate_sprites.py`.
These are the last pieces still in the old style; see `ai-prop-prompts.txt` for their painted replacements.

| File | Size | Notes |
|---|---|---|
| `player/player.png` | 80 x 16 | 5 frames of 16 x 16, left to right: idle, walk 1, walk 2, walk 3, jump. Face right. |
| `overworld/qblock.png` | 16 x 16 | Contact block on the last screen. Hit from below. |
| `overworld/board.png` | 24 x 24 | About-me board. **9-slice**: the outer 8 px on each side are the frame, the middle stretches. |
| `world/flagpole.png` | 18 x 96 | End-of-level flag. |
| `icons/email.png`, `icons/linkedin.png`, `icons/resume.png` | 16 x 16 | Pop out of the contact blocks. |
