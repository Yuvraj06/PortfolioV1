# Sprites

Every image the game draws lives here. To change one, **replace the PNG and keep the same size**.
No code changes needed. Refresh the page to see it.

## Cave art (`mossy/`)

Painted art cut from the **Mossy Cavern** pack by Maaot, plus AI-made props run through a colour-matching pass. **Don't edit these by hand.**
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
| `wizard.png` | 320 x 280 | The player: 32 x 56 frames, 10 per row. Idle 0-19, walk 20-39, jump 40-47 (ranges also in `src/shared/mossyArt.ts`). |
| `surface/*.png` | various | AI-made, colour-matched: notice board (About me), rune stone (contact blocks), lantern post (end of level), contact icons, and `frame.png`, the project signboard (saved at 3x for the zoom-in, shown at 200 x 147). Sizes, text area and window in `src/shared/mossyArt.ts`. |
| `rooms/<theme>/*.png` | various | Themed room props (AI-made, colour-matched by the build script). Sizes and glow points in `src/shared/mossyArt.ts`. |
| `plants/*.png` | various | Animated plant sprite sheets, 10 frames per row. Frame sizes are in `src/shared/mossyArt.ts` (generated). |
| `vignette.png` | 960 x 480 | Dark screen edges, fixed to the camera. |
| `moss-top.png` / `moss-bottom.png` | 256 x 64 | Floor edge / ceiling edge. Repeat sideways. |
| `moss-left.png` / `moss-right.png` | 64 x 128 | Wall edges. Repeat downwards. |
| `moss-corner-l.png` / `moss-corner-r.png` | 64 x 64 | Rounded lips on each side of a pit. |
| `tunnel-v.png` / `tunnel-h.png` | 128 x 128 | Moss tunnel, up-down and sideways. |
| `props/*.png` | various | Rocks, still plants, moss tufts, lower-ground mounds, room corner clumps and hanging moss, and the exhibit post. |
