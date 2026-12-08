"""
Builds the game's final art from the Mossy Cavern pack (by Maaot).

The raw pack lives in assets/ and is never committed (its license forbids
sharing the files). This script cuts, scales and bakes only what the game
uses into public/sprites/mossy/.

    pip3 install pillow numpy scipy
    python3 tools/build_mossy.py

Re-running overwrites public/sprites/mossy/. Placement is seeded, so the
output only changes when this script changes.
"""
import os, random
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
import numpy as np
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets', 'Mossy Tileset')
OUT = os.path.join(ROOT, 'public', 'sprites', 'mossy')

BAND_W, BAND_H = 1920, 480   # parallax bands tile horizontally
GROUND = 416                 # walkable line inside a 480-tall band
K = 0.25                     # tile sheet (256px tiles) → game pixels (64px)


# ---------------------------------------------------------------- helpers
def sheet(name):
    return Image.open(os.path.join(SRC, f'Mossy - {name}.png')).convert('RGBA')


def slice_sheet(name):
    """Cuts a sheet into its separate drawings, ordered top-to-bottom, left-to-right."""
    im = sheet(name)
    a = np.array(im)[:, :, 3] > 8
    small = ndimage.binary_dilation(a[::4, ::4], iterations=3)
    lab, _ = ndimage.label(small)
    boxes = []
    for sl in ndimage.find_objects(lab):
        y0, y1, x0, x1 = sl[0].start * 4, sl[0].stop * 4, sl[1].start * 4, sl[1].stop * 4
        if (y1 - y0) * (x1 - x0) >= 64 * 64:
            boxes.append((x0, y0, x1, y1))
    boxes.sort(key=lambda b: (b[1] // 200, b[0]))
    return [im.crop(b) for b in boxes]


def scaled(im, h=None, w=None):
    if h:
        w = max(1, round(im.width * h / im.height))
    else:
        h = max(1, round(im.height * w / im.width))
    return im.resize((w, h), Image.LANCZOS)


def tint(im, rgb, amount):
    mixed = Image.blend(im, Image.new('RGBA', im.size, rgb + (255,)), amount)
    mixed.putalpha(im.getchannel('A'))
    return mixed


def band():
    return Image.new('RGBA', (BAND_W, BAND_H), (0, 0, 0, 0))


def wrap_paste(L, im, x, y):
    """Pastes so the band tiles seamlessly left-to-right."""
    for dx in (-BAND_W, 0, BAND_W):
        L.alpha_composite(im, (int(x - im.width / 2 + dx), int(y)))


def scatter(L, rng, pieces, count, h, bottom=None, look=None, hang=False, jitter=0.25, ybump=0):
    """Places pieces across the band. Returns (x, width, top y) of each, in band pixels."""
    placed = []
    step = BAND_W / count
    for i in range(count):
        x = step * i + rng.uniform(0, step * 0.8)
        im = scaled(rng.choice(pieces), h=round(h * (1 + rng.uniform(-jitter, jitter))))
        if rng.random() < 0.5:
            im = im.transpose(Image.FLIP_LEFT_RIGHT)
        if look:
            im = tint(im, *look)
        y = -rng.uniform(4, 30) if hang else bottom + rng.uniform(0, ybump) - im.height
        wrap_paste(L, im, x, y)
        placed.append((round(x), im.width, round(y + im.getbbox()[1])))
    return placed


def blobs(L, rng, n, rgb, rmin, rmax, alpha, ymin, ymax, blur):
    g = Image.new('RGBA', (BAND_W * 3, BAND_H), (0, 0, 0, 0))
    d = ImageDraw.Draw(g)
    for _ in range(n):
        x, y, r = rng.uniform(0, BAND_W), rng.uniform(ymin, ymax), rng.uniform(rmin, rmax)
        for dx in (0, BAND_W, BAND_W * 2):
            d.ellipse([x + dx - r, y - r * 0.45, x + dx + r, y + r * 0.45], fill=rgb + (alpha,))
    g = g.filter(ImageFilter.GaussianBlur(blur)).crop((BAND_W, 0, BAND_W * 2, BAND_H))
    L.alpha_composite(g)


def save(im, name):
    path = os.path.join(OUT, name)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path, optimize=True)


# ---------------------------------------------------------------- pieces
bgdeco = slice_sheet('BackgroundDecoration')
deco = slice_sheet('Decorations&Hazards')
floating = slice_sheet('FloatingPlatforms')
hanging = slice_sheet('Hanging Plants')
hills = slice_sheet('MossyHills')
tiles = sheet('TileSet')

pillars = [bgdeco[0], bgdeco[1], bgdeco[4]]
mounds = [bgdeco[2], bgdeco[3], bgdeco[5], hills[1], hills[5], hills[6]]
trunks = deco[9:13]
rocks = deco[0:3]
plants = deco[13:27]
tufts = [hills[0], hills[2], hills[4], floating[0]]
vines = [hanging[i] for i in (0, 1, 2, 3, 6, 7)]
leaves = [hanging[i] for i in (4, 5, 8, 9)]
bushes = [floating[3], floating[5], hills[0], hills[4], deco[21], deco[26]]


def tile(x0, y0, x1, y1, k=K):
    im = tiles.crop((x0, y0, x1, y1)).resize((round((x1 - x0) * k), round((y1 - y0) * k)), Image.LANCZOS)
    # The pack's screenshots show the moss edges brighter than the raw tiles.
    lit = ImageEnhance.Color(ImageEnhance.Brightness(im).enhance(1.3)).enhance(1.15)
    lit.putalpha(im.getchannel('A'))
    return lit


# ---------------------------------------------------------------- tiles
# All cut from the big moss block in the top-left of the tile sheet (256px grid).
save(tile(256, 0, 1280, 256), 'moss-top.png')          # ground / floor edge, 256x64
save(tile(256, 1216, 1280, 1472), 'moss-bottom.png')   # ceiling edge, 256x64
save(tile(0, 256, 256, 768), 'moss-left.png')          # moss facing left, 64x128
save(tile(1248, 256, 1504, 768), 'moss-right.png')     # moss facing right, 64x128
save(tile(0, 0, 256, 256), 'moss-corner-l.png')        # top-left lip, 64x64
save(tile(1248, 0, 1504, 256), 'moss-corner-r.png')    # top-right lip, 64x64

# Tunnel: dark-teal shaft with moss on both walls. 128 wide, repeats every 128.
TUNNEL_BG = (14, 40, 34, 255)
left_wall, right_wall = tile(1248, 256, 1504, 768), tile(0, 256, 256, 768)
tv = Image.new('RGBA', (128, 128), TUNNEL_BG)
tv.alpha_composite(left_wall, (-20, 0))
tv.alpha_composite(right_wall, (84, 0))
save(tv, 'tunnel-v.png')
save(tv.rotate(90, expand=True), 'tunnel-h.png')

# Exhibit frame: nine-slice of the moss block, 5x4 tiles, saved at 3x for the zoom-in.
cols, rows = [0, 1, 2, 3, 5], [0, 1, 2, 5]
frame = Image.new('RGBA', (len(cols) * 256, len(rows) * 256), (0, 0, 0, 0))
for j, r in enumerate(rows):
    for i, c in enumerate(cols):
        frame.alpha_composite(tiles.crop((c * 256, r * 256, c * 256 + 256, r * 256 + 256)), (i * 256, j * 256))
save(frame.resize((480, 384), Image.LANCZOS), 'exhibit-frame.png')  # shown at 160x128

# ---------------------------------------------------------------- props
# Floor props sit behind the moss edge, so their bases get hidden by it.
# Slightly lifted and cooled toward mint to match the pack's screenshots.
mint = ((150, 235, 205), 0.12)
for i, im in enumerate(rocks):
    save(tint(scaled(im, h=64), *mint), f'props/rock-{i}.png')
for i, im in enumerate(plants):
    save(tint(scaled(im, h=52), *mint), f'props/plant-{i}.png')
for i, im in enumerate(tufts):
    save(tint(scaled(im, h=40), *mint), f'props/tuft-{i}.png')
save(scaled(trunks[3], h=120), 'props/post.png')

# Ground-front mounds: black domes with moss rims, set just below the walkable
# line in front of everything for a second, lower ground layer.
# Cropped short: below the rim it's solid black on black earth anyway, and a
# short piece can't reach down into the travel-cut view.
for i, im in enumerate([bgdeco[2], bgdeco[3], bgdeco[5]]):
    m = scaled(im, w=400)
    save(m.crop((0, 0, m.width, 120)), f'props/mound-{i}.png')

# ---------------------------------------------------------------- parallax bands
# Colour follows the pack's screenshots: cyan haze glowing in the middle,
# far layers washed out toward light teal, near layers darker and greener,
# foreground in deep navy.
rng = random.Random(11)
CYAN_HAZE = (125, 215, 215)
FAR = (70, 150, 160)
NEAR = (28, 92, 104)
NAVY = (2, 10, 30)


def bokeh(L, rng, n, rmin, rmax, amin, amax):
    """Soft out-of-focus light dots."""
    g = Image.new('RGBA', (BAND_W * 3, BAND_H), (0, 0, 0, 0))
    d = ImageDraw.Draw(g)
    for _ in range(n):
        x, y, r = rng.uniform(0, BAND_W), rng.uniform(10, GROUND - 20), rng.uniform(rmin, rmax)
        a = rng.randint(amin, amax)
        for dx in (0, BAND_W, BAND_W * 2):
            d.ellipse([x + dx - r, y - r, x + dx + r, y + r], fill=(220, 255, 245, a))
    L.alpha_composite(g.filter(ImageFilter.GaussianBlur(rmax * 0.35)).crop((BAND_W, 0, BAND_W * 2, BAND_H)))


# far1: the glowing back of the cave with pale columns
far1 = band()
blobs(far1, rng, 10, CYAN_HAZE, 160, 300, 150, 120, 380, 90)
scatter(far1, rng, pillars, 7, 520, bottom=BAND_H + 60, look=(FAR, 0.8))
bokeh(far1, rng, 18, 6, 14, 40, 90)
save(far1, 'bg-far1.png')

# fog-back: thick cyan bank between the far walls
fog_back = band()
blobs(fog_back, rng, 30, (150, 230, 225), 140, 280, 150, 150, 470, 45)
save(fog_back, 'fog-back.png')

# far2: nearer columns, tall fern clumps, hanging vines, spores
far2 = band()
scatter(far2, rng, pillars, 5, 470, bottom=BAND_H + 40, look=((48, 125, 138), 0.78))
scatter(far2, rng, [floating[3], floating[5], hills[4], hills[0]], 6, 230, bottom=GROUND + 20, look=((55, 140, 150), 0.6))
scatter(far2, rng, vines, 9, 150, look=((40, 115, 128), 0.65), hang=True)
bokeh(far2, rng, 26, 2, 6, 90, 200)
save(far2, 'bg-far2.png')

# mid: mossy mounds, twisted trunks, vines; closer so darker and greener
mid = band()
mid_anchors = scatter(mid, rng, mounds, 8, 190, bottom=GROUND + 10, look=(NEAR, 0.5), ybump=8)
mid_trunks = scatter(mid, rng, trunks, 4, 300, bottom=GROUND + 6, look=(NEAR, 0.45))
scatter(mid, rng, vines + leaves, 7, 190, look=((14, 60, 76), 0.4), hang=True)
bokeh(mid, rng, 14, 2, 4, 140, 230)
save(mid, 'bg-mid.png')

# fog-front: dense glowing mist hugging the ground, in front of the mid layer
fog_front = band()
blobs(fog_front, rng, 34, (165, 240, 228), 100, 220, 170, 300, 460, 32)
save(fog_front, 'fog-front.png')

# fg-plants: big dark plants standing at the bottom edge, between the ground and
# the hanging leaves. Sparse, so they only cover bits of the ground.
fg_plants = band()
big = [deco[21], deco[26], floating[3], floating[5], hills[4], deco[13], deco[19], deco[14]]
scatter(fg_plants, rng, big, 4, 120, bottom=BAND_H + 40, look=((4, 18, 34), 0.78), jitter=0.3, ybump=16)
save(fg_plants, 'fg-plants.png')

# fog-dark: deep teal haze patches, so the fog isn't all white. Own seed, so it
# doesn't reshuffle the layers made after it.
fog_dark = band()
blobs(fog_dark, random.Random(41), 22, (6, 28, 38), 120, 260, 150, 180, 480, 50)
save(fog_dark, 'fog-dark.png')

# fog-near: thin mist between the ground and the front plants. Kept low and
# light so the player stays readable through it.
fog_near = band()
blobs(fog_near, rng, 24, (170, 240, 230), 70, 160, 120, 360, 490, 28)
save(fog_near, 'fog-near.png')

# grass-front: a strip of mixed grass blades drawn in front of the player, so
# they walk through the grass rather than on top of it. 2048 wide, tiles sideways.
GRASS_W, GRASS_H = 2048, 48
grass = Image.new('RGBA', (GRASS_W, GRASS_H), (0, 0, 0, 0))
blades = [(deco[16], 20), (deco[22], 28), (deco[23], 28), (deco[24], 26), (deco[25], 26),
          (hills[0], 22), (hills[2], 20), (hills[4], 18), (deco[21], 30), (deco[26], 30)]
x = 0.0
while x < GRASS_W:
    piece_im, h = rng.choice(blades)
    im = scaled(piece_im, h=round(h * rng.uniform(0.75, 1.2)))
    if rng.random() < 0.5:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    im = tint(im, (24, 80, 66), 0.22)
    for dx in (-GRASS_W, 0, GRASS_W):
        grass.alpha_composite(im, (int(x - im.width / 2 + dx), GRASS_H + 6 - im.height))
    # Clumps with gaps between, so it reads as grass and not a hedge.
    x += rng.uniform(8, 22) if rng.random() < 0.7 else rng.uniform(40, 90)
save(grass, 'grass-front.png')

# fg: deep navy leaves hanging from the top (the ground's own front layer is placed in-game)
fg = band()
scatter(fg, rng, vines + leaves, 7, 160, look=(NAVY, 0.9), hang=True)
save(fg, 'fg.png')

# vignette: darkens the screen edges in deep navy, fixed to the camera
w, h = 960, 480
yy, xx = np.mgrid[0:h, 0:w]
dist = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
alpha = np.clip((dist - 0.5) / 0.8, 0, 1) ** 1.5 * 240
vig = np.zeros((h, w, 4), dtype=np.uint8)
vig[:, :, :3] = NAVY
vig[:, :, 3] = alpha.astype(np.uint8)
save(Image.fromarray(vig), 'vignette.png')

# ---------------------------------------------------------------- animated plants
# Each animation becomes one sprite sheet: frames cropped to the area the plant
# ever covers, scaled to game size. Every frame is kept: the game plays them
# slower than the pack, and dropping frames made that look choppy. The sizes are written to src/shared/mossyArt.ts.
ANIM_SRC = os.path.join(ROOT, 'assets', 'Plant Animations')
PLANTS = [
    # key, folder, height in game px, keep every Nth frame
    ('sway-1', 'Plant 1', 58, 1),
    ('sway-2', 'Plant 2', 58, 1),
    ('sway-3', 'Plant 3', 62, 1),
    ('sway-4', 'Plant 4', 66, 1),
    ('sway-5', 'Plant 5', 66, 1),
    ('sway-6', 'Plant 6', 66, 1),
    ('sway-7', 'Plant 7', 60, 1),
    ('sway-wind', 'Plant Wind 1', 58, 1),
    ('poison', 'Plant 8 Poison', 76, 1),
    ('flower-1', 'BlueFlower1', 92, 1),
    ('flower-2', 'BlueFlower2', 92, 1),
    ('jumper-1', 'PlantJump', 46, 1),
    ('jumper-2', 'PlantJump2', 46, 1),
]
SOURCE_FPS = 30
COLS = 10
entries = []
for key, folder, height, step in PLANTS:
    files = sorted(f for f in os.listdir(os.path.join(ANIM_SRC, folder)) if f.endswith('.png'))[::step]
    frames = [Image.open(os.path.join(ANIM_SRC, folder, f)).convert('RGBA') for f in files]
    box = frames[0].getbbox()
    for fr in frames[1:]:
        b = fr.getbbox()
        box = (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
    k = height / (box[3] - box[1])
    fw, fh = max(1, round((box[2] - box[0]) * k)), height
    cols = min(COLS, len(frames))
    rows = (len(frames) + cols - 1) // cols
    sheet_im = Image.new('RGBA', (cols * fw, rows * fh), (0, 0, 0, 0))
    for i, fr in enumerate(frames):
        cell = tint(fr.crop(box).resize((fw, fh), Image.LANCZOS), *mint)
        sheet_im.alpha_composite(cell, ((i % cols) * fw, (i // cols) * fh))
    # 256-colour palette: a third of the size, no visible change on these shapes.
    save(sheet_im.quantize(256, method=Image.Quantize.FASTOCTREE), f'plants/{key}.png')
    entries.append((key, fw, fh, len(frames), round(SOURCE_FPS / step)))

ts = ['// Generated by tools/build_mossy.py. Do not edit by hand.',
      '',
      '/** Animated plant sprite sheets in public/sprites/mossy/plants/. */',
      'export const PLANT_SHEETS = {']
for key, fw, fh, n, fps in entries:
    ts.append(f"  '{key}': {{ frameWidth: {fw}, frameHeight: {fh}, frames: {n}, fps: {fps} }},")
ts += ['} as const;', '', 'export type PlantKey = keyof typeof PLANT_SHEETS;', '',
       '/** Shapes painted into the bands, as [x, width, top y] in band pixels. Plants grow on and beside them. */',
       f'export const MID_MOUNDS: [number, number, number][] = {[list(a) for a in sorted(mid_anchors)]};',
       f'export const MID_TRUNKS: [number, number, number][] = {[list(a) for a in sorted(mid_trunks)]};',
       f'/** Width the parallax bands repeat at. */',
       f'export const BAND_W = {BAND_W};', '']
with open(os.path.join(ROOT, 'src', 'shared', 'mossyArt.ts'), 'w') as f:
    f.write('\n'.join(ts))

# Soft round light, tinted and added on top of glowing flowers.
g = np.mgrid[0:96, 0:96]
r = np.sqrt((g[0] - 47.5) ** 2 + (g[1] - 47.5) ** 2) / 48
light = np.zeros((96, 96, 4), dtype=np.uint8)
light[:, :, :3] = 255
light[:, :, 3] = (np.clip(1 - r, 0, 1) ** 2 * 255).astype(np.uint8)
save(Image.fromarray(light), 'glow.png')

print('wrote', OUT)
