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

# Corner covers for the rooms: big leafy clumps for where walls meet the floor,
# long hanging moss for where they meet the ceiling.
for i, im in enumerate([floating[3], floating[5]]):
    save(scaled(im, h=150), f'props/clump-{i}.png')
for i, im in enumerate([hanging[6], hanging[7]]):
    save(scaled(im, h=200), f'props/hang-{i}.png')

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



# ---------------------------------------------------------------- player (BlueWizard)
# Idle, walk and jump in one sheet, all frames cropped to the same box (the
# area the wizard covers across every frame) so the feet never jump around.
WIZ_SRC = os.path.join(ROOT, 'assets', 'BlueWizard')
WIZ_H = 56
wiz_anims = [('idle', '2BlueWizardIdle', 20), ('walk', '2BlueWizardWalk', 24), ('jump', '2BlueWizardJump', 20)]
wiz_frames, wiz_ranges = [], []
for name, folder, fps in wiz_anims:
    files = sorted(f for f in os.listdir(os.path.join(WIZ_SRC, folder)) if f.endswith('.png'))
    start = len(wiz_frames)
    wiz_frames += [Image.open(os.path.join(WIZ_SRC, folder, f)).convert('RGBA') for f in files]
    wiz_ranges.append((name, start, len(wiz_frames) - 1, fps))
box = wiz_frames[0].getbbox()
for fr in wiz_frames[1:]:
    b = fr.getbbox()
    box = (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
k = WIZ_H / (box[3] - box[1])
wfw = round((box[2] - box[0]) * k)
cols = 10
rows = (len(wiz_frames) + cols - 1) // cols
wiz = Image.new('RGBA', (cols * wfw, rows * WIZ_H), (0, 0, 0, 0))
for i, fr in enumerate(wiz_frames):
    wiz.alpha_composite(fr.crop(box).resize((wfw, WIZ_H), Image.LANCZOS), ((i % cols) * wfw, (i // cols) * WIZ_H))
save(wiz, 'wizard.png')

# ---------------------------------------------------------------- themed room props
# AI-made props, one folder per room theme in assets/. Each goes through a
# matching pass so it sits in the cave: colours cooled toward the cave teal,
# saturation softened, base faded toward black like the pack's own art.
# Bright cyan bits (eyes, lanterns) are left alone and get a light in-game.
ROOM_SOURCES = {
    # theme: (folder in assets/, [(key, file, height in game px)])
    'workshop': ('RoboticsRoom', [
        ('workbench', 'Moss-Covered Robot Workbench.webp', 110),
        ('bot', 'Moss-Covered Robot with Glowing Eye.webp', 86),
        ('gears', 'Moss-Covered Abandoned Gears.webp', 70),
    ]),
    'server': ('ComputerScienceRoom', [
        ('monolith', 'Moss-Covered Neon Circuit Monolith.webp', 170),
        ('tablet', 'Enchanted Moss-Covered Rune Tablet.webp', 100),
        ('cables', 'Neon Moss-Covered Cable Tangle.webp', 44),
    ]),
    'arcade': ('GameDevRoom', [
        ('cabinet', 'Moss-Covered Arcade Relic.webp', 150),
        ('cartridges', 'Moss-Covered Retro Cartridge Relic.webp', 64),
        ('controller', 'Moss-Covered Neon Game Controller.webp', 60),
    ]),
}


def open_art(path):
    """Opens an AI image, cutting out a solid black background if it has one."""
    im = Image.open(path).convert('RGBA')
    a = np.array(im)
    if a[0, 0, 3] == 255 and a[:, :, :3].max(axis=2)[[0, -1], :].max() < 30:
        m = a[:, :, :3].max(axis=2).astype(np.int32)
        dark = m < 8
        lab, _ = ndimage.label(dark)
        border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
        # Pure black patches fully enclosed by the art (e.g. between hanging
        # chains) are background too, if they're big.
        sizes = np.bincount(lab.ravel())
        big = {i for i in range(1, len(sizes)) if sizes[i] > 0.004 * dark.size}
        bg = np.isin(lab, list(border | big))
        # Soft edge: pixels next to the background fade in with their brightness.
        near = ndimage.binary_dilation(bg, iterations=2) & ~bg
        alpha = np.where(bg, 0, 255).astype(np.int32)
        alpha[near] = np.clip(m[near] * 10, 0, 255)
        a[:, :, 3] = alpha.astype(np.uint8)
        im = Image.fromarray(a)
    return im.crop(im.getbbox())


def glow_mask(rgb):
    """Neon runes, screens and eyes (bright mint/cyan) and warm lantern light.
    Lime moss highlights are bright too but low in blue, so they're left out."""
    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    neon = (g > 200) & (b > 120) & (g - r > 50)
    warm = (r > 220) & (g > 150) & (r - b > 100) & (r >= g)
    return neon | warm


def glow_info(im, glow):
    a = np.array(im)
    gy, gx = np.nonzero(glow & (a[:, :, 3] > 200))
    # A real light covers a fair patch; a few bright highlights don't count.
    if len(gx) < max(150, 0.004 * np.count_nonzero(a[:, :, 3] > 200)):
        return None, None
    c = a[gy, gx, :3].mean(axis=0)
    c = c / max(c.max(), 1) * 255
    return (round(float(gx.mean()) / im.width, 3), round(float(gy.mean()) / im.height, 3)), int(c[0]) << 16 | int(c[1]) << 8 | int(c[2])


def match_pack(im, strength=1.0, fade_base=True, keep_glow=True):
    """strength 1 = props; higher pulls harder toward the cave (big flat
    surfaces like boards, where warm wood would stand out)."""
    a = np.array(im.convert('RGBA')).astype(np.float32)
    rgb, alpha = a[:, :, :3], a[:, :, 3:]
    glow = glow_mask(rgb)
    grey = rgb.mean(axis=2, keepdims=True)
    out = grey + (rgb - grey) * (0.8 / strength)                          # softer saturation
    cool = np.array([0.78, 0.9, 0.95]) ** strength
    out = out * cool                                                       # cooler, a touch darker
    mix = min(0.15 * strength, 0.45)
    out = out * (1 - mix) + np.array([14, 52, 56]) * mix                  # toward the cave teal
    if fade_base:
        h = a.shape[0]
        ys = np.arange(h, dtype=np.float32)[:, None, None] / h
        out = out * (1 - 0.75 * np.clip((ys - 0.55) / 0.45, 0, 1) ** 1.3)  # base fades to black
    if keep_glow:
        out[glow] = rgb[glow]
    res = np.concatenate([np.clip(out, 0, 255), alpha], axis=2).astype(np.uint8)
    return Image.fromarray(res), glow


room_entries = []
for theme, (folder, items) in ROOM_SOURCES.items():
    src_dir = os.path.join(ROOT, 'assets', folder)
    if not os.path.isdir(src_dir):
        continue
    for key, fname, height in items:
        im = open_art(os.path.join(src_dir, fname))
        matched, glow = match_pack(im)
        out = scaled(matched, h=height)
        save(out, f'rooms/{theme}/{key}.png')
        g, colour = glow_info(im, glow)
        room_entries.append((theme, key, out.width, out.height, g, colour))

# Surface pieces (assets/surface/), replacing the last pixel art.
SURF = os.path.join(ROOT, 'assets', 'surface')
surface_ts = []
if os.path.isdir(SURF):
    def surf(fname, key, height=None, width=None, scale=1, fade=True, strength=1.0, keep_glow=True):
        im = open_art(os.path.join(SURF, fname))
        matched, glow = match_pack(im, strength, fade, keep_glow)
        out = scaled(matched, h=height * scale if height else None, w=width * scale if width else None)
        save(out, f'surface/{key}.png')
        g, colour = glow_info(im, glow)
        return im, out, g, colour

    def frac_box(mask):
        ys, xs = np.nonzero(mask)
        h, w = mask.shape
        return [round(float(xs.min()) / w, 3), round(float(ys.min()) / h, 3), round(float(xs.max()) / w, 3), round(float(ys.max()) / h, 3)]

    # About board: text goes on the wooden planks.
    im, out, _, _ = surf('Mossy Woodland Notice Board.webp', 'board', width=520, strength=2.2, keep_glow=False)
    a = np.array(im).astype(np.int32)
    wood = (a[:, :, 0] > 110) & (a[:, :, 0] > a[:, :, 1] + 15) & (a[:, :, 1] > a[:, :, 2] + 10) & (a[:, :, 3] > 200)
    wood = ndimage.binary_opening(wood, iterations=4)
    lab, n = ndimage.label(wood)
    biggest = lab == (np.bincount(lab.ravel())[1:].argmax() + 1)
    surface_ts.append(f"  board: {{ width: {out.width}, height: {out.height}, text: {frac_box(biggest)} }},")

    # Contact stone (hit from below).
    im, out, g, colour = surf('Moss-Covered Neon Rune Monolith.webp', 'stone', width=60, fade=False)
    surface_ts.append(f"  stone: {{ width: {out.width}, height: {out.height}, glow: {list(g) if g else 'null'}, glowColor: {colour or 0} }},")

    # Lantern post marking the end of the level.
    im, out, g, colour = surf('Mossy Post Lantern Glow.webp', 'lantern', height=170)
    surface_ts.append(f"  lantern: {{ width: {out.width}, height: {out.height}, glow: {list(g) if g else 'null'}, glowColor: {colour or 0} }},")

    # Project screen frame: saved at 3x for the zoom-in; the dark window holds the project.
    im, out, _, _ = surf('Mossbound Cyan Rune Signboard.webp', 'frame', width=200, scale=3, fade=False, strength=1.8)
    a = np.array(im).astype(np.int32)
    darkwin = (a[:, :, :3].max(axis=2) < 70) & (a[:, :, 3] > 200)
    # Break the thin dark outlines so the window stands alone, then take the
    # biggest dark area that doesn't touch the image edge.
    darkwin = ndimage.binary_opening(darkwin, iterations=8)
    lab, n = ndimage.label(darkwin)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])))
    sizes = [(np.sum(lab == i), i) for i in range(1, n + 1) if i not in edge]
    biggest = lab == max(sizes)[1]
    surface_ts.append(f"  frame: {{ width: {round(out.width / 3)}, height: {round(out.height / 3)}, window: {frac_box(biggest)} }},")

    # Contact icons: one image with three icons side by side.
    im = open_art(os.path.join(SURF, 'Neon Stone Game HUD Icons.webp'))
    a = np.array(im)[:, :, 3] > 20
    cols_any = ndimage.binary_dilation(a.any(axis=0), iterations=8)
    lab, n = ndimage.label(cols_any)
    for i, name in enumerate(['email', 'linkedin', 'resume'][:n]):
        xs = np.nonzero(lab == i + 1)[0]
        icon = im.crop((xs.min(), 0, xs.max() + 1, im.height))
        save(scaled(icon.crop(icon.getbbox()), h=36), f'surface/icon-{name}.png')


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
       '/** The BlueWizard player sheet: frame size and each animation\'s frame range. */',
       'export const WIZARD = { frameWidth: %d, frameHeight: %d, anims: { %s } } as const;' % (wfw, WIZ_H, ', '.join('%s: { start: %d, end: %d, fps: %d }' % r for r in wiz_ranges)),
       '/** Themed room props (AI-made, matched to the pack): size and where their glow sits (0-1), if any. */',
       'export const ROOM_PROPS: Record<string, { key: string; width: number; height: number; glow: [number, number] | null; glowColor: number }[]> = {',
       *['  %s: [%s],' % (t, ', '.join("{ key: '%s', width: %d, height: %d, glow: %s, glowColor: %d }" % (k, w, h, ('[%s, %s]' % g) if g else 'null', c or 0) for (tt, k, w, h, g, c) in room_entries if tt == t)) for t in sorted({e[0] for e in room_entries})],
       '};',
       '/** Painted surface pieces (AI-made): sizes, the board\'s text area, the frame\'s window and glow points, all as 0-1 fractions. */',
       'export const SURFACE_ART = {',
       *surface_ts,
       '} as const;',
       f'/** Width the parallax bands repeat at. */',
       f'export const BAND_W = {BAND_W};', '']
with open(os.path.join(ROOT, 'src', 'shared', 'mossyArt.ts'), 'w') as f:
    f.write('\n'.join(ts))

# ---------------------------------------------------------------- fallback project art
# When a project has no screenshot, the /mobile and /live pages (and the admin
# picker) can use one of these: a room prop (from the full-size original,
# colour-matched) standing in a soft teal glow, moss along the bottom.
ART = 512
os.makedirs(os.path.join(OUT, 'art'), exist_ok=True)
yy, xx = np.mgrid[0:ART, 0:ART]
glow = np.clip(1 - np.sqrt(((xx - ART / 2) / (ART * 0.6)) ** 2 + ((yy - ART * 0.45) / (ART * 0.6)) ** 2), 0, 1) ** 1.5
backdrop = (np.array([14, 46, 52]) + glow[..., None] * np.array([70, 130, 125])).clip(0, 255)
moss = Image.open(os.path.join(OUT, 'moss-top.png')).convert('RGBA')
for theme, (folder, items) in ROOM_SOURCES.items():
    src_dir = os.path.join(ROOT, 'assets', folder)
    if not os.path.isdir(src_dir):
        continue
    for key, fname, _ in items:
        matched, _ = match_pack(open_art(os.path.join(src_dir, fname)), fade_base=False)
        card = Image.fromarray(np.dstack([backdrop, np.full((ART, ART), 255)]).astype(np.uint8))
        k = min(ART * 0.82 / matched.width, ART * 0.7 / matched.height)
        prop = matched.resize((round(matched.width * k), round(matched.height * k)), Image.LANCZOS)
        card.alpha_composite(prop, ((ART - prop.width) // 2, ART - 30 - prop.height))
        for x in range(0, ART, moss.width):
            card.alpha_composite(moss, (x, ART - 44))
        card.convert('RGB').save(os.path.join(OUT, 'art', f'{key}.jpg'), quality=82)

# Soft round light, tinted and added on top of glowing flowers.
g = np.mgrid[0:96, 0:96]
r = np.sqrt((g[0] - 47.5) ** 2 + (g[1] - 47.5) ** 2) / 48
light = np.zeros((96, 96, 4), dtype=np.uint8)
light[:, :, :3] = 255
light[:, :, 3] = (np.clip(1 - r, 0, 1) ** 2 * 255).astype(np.uint8)
save(Image.fromarray(light), 'glow.png')

print('wrote', OUT)
