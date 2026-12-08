"""Generates the starter pixel art in public/sprites/.

Every file is drawn at native scale (the game shows everything at 2x).
Existing files are SKIPPED so hand-edited sprites are never overwritten.
Pass --force to regenerate everything.

  python3 tools/generate_sprites.py [--force]
"""
import os
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'sprites')
FORCE = '--force' in sys.argv


def hexc(h):
    h = h.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255)


class Canvas:
    def __init__(self, w, h, fill=None):
        self.img = Image.new('RGBA', (w, h), hexc(fill) if fill else (0, 0, 0, 0))
        self.w, self.h = w, h

    def px(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.img.putpixel((x, y), hexc(c))

    def rect(self, x0, y0, x1, y1, c):
        """Fills [x0, x1) x [y0, y1)."""
        for y in range(y0, y1):
            for x in range(x0, x1):
                self.px(x, y, c)

    def outline(self, x0, y0, x1, y1, c):
        for x in range(x0, x1):
            self.px(x, y0, c)
            self.px(x, y1 - 1, c)
        for y in range(y0, y1):
            self.px(x0, y, c)
            self.px(x1 - 1, y, c)

    def save(self, rel):
        path = os.path.join(OUT, rel)
        if os.path.exists(path) and not FORCE:
            print(f'skip   {rel} (exists)')
            return
        os.makedirs(os.path.dirname(path), exist_ok=True)
        self.img.save(path)
        print(f'wrote  {rel}')


def hstack(frames):
    w = sum(f.w for f in frames)
    out = Canvas(w, frames[0].h)
    x = 0
    for f in frames:
        out.img.paste(f.img, (x, 0))
        x += f.w
    return out


# ---------------------------------------------------------------- workshop ---

def workshop():
    wall = Canvas(16, 16, '#4a5563')
    wall.rect(0, 0, 16, 1, '#343c47')
    wall.rect(0, 0, 1, 16, '#343c47')
    wall.rect(1, 1, 16, 2, '#5b6676')
    wall.rect(1, 1, 2, 16, '#5b6676')
    for x, y in [(3, 3), (12, 3), (3, 12), (12, 12)]:
        wall.px(x, y, '#8a94a3')
        wall.px(x + 1, y + 1, '#343c47')
    wall.save('hallways/workshop/wall.png')

    floor = Canvas(16, 32, '#2b3038')
    for y in range(0, 4):
        for x in range(16):
            floor.px(x, y, '#e0b030' if ((x + y) // 4) % 2 == 0 else '#222222')
    floor.rect(0, 4, 16, 5, '#12161b')
    for y in range(5, 32):
        for x in range(16):
            if x % 4 == 0 or y % 4 == 1:
                floor.px(x, y, '#3a414b')
    floor.save('hallways/workshop/floor.png')

    ceil = Canvas(16, 32, '#1f242b')
    ceil.rect(0, 18, 16, 24, '#6b7380')
    ceil.rect(0, 19, 16, 20, '#8d96a3')
    ceil.rect(0, 23, 16, 24, '#3f4650')
    ceil.rect(7, 24, 9, 31, '#3f4650')
    ceil.rect(0, 31, 16, 32, '#12161b')
    ceil.save('hallways/workshop/ceiling.png')

    # Monitor on a yellow robot-arm stand. Screen = (5, 5, 38, 24).
    ex = Canvas(48, 64)
    ex.rect(0, 0, 48, 34, '#2a2f36')
    ex.rect(2, 2, 46, 32, '#3a414b')
    ex.rect(5, 5, 43, 29, '#0b0f14')
    ex.rect(40, 30, 42, 31, '#ff6a3d')
    ex.outline(0, 0, 48, 34, '#12161b')
    ex.rect(21, 34, 27, 40, '#a67f1d')
    ex.rect(22, 34, 26, 40, '#e0b030')
    ex.rect(19, 40, 29, 46, '#555c66')
    ex.rect(21, 41, 27, 45, '#8a94a3')
    ex.rect(21, 46, 27, 56, '#a67f1d')
    ex.rect(22, 46, 26, 56, '#e0b030')
    ex.rect(10, 56, 38, 64, '#3a414b')
    ex.rect(10, 56, 38, 57, '#5b6676')
    ex.outline(10, 56, 38, 64, '#12161b')
    ex.save('hallways/workshop/exhibit.png')

    # Little parked robot with a blinking eye/antenna (2 frames, 32x48 each).
    frames = []
    for on in (True, False):
        f = Canvas(32, 48)
        light = '#ff6a3d' if on else '#6a2a1a'
        f.rect(15, 3, 17, 8, '#555c66')
        f.rect(14, 0, 18, 3, light)
        f.rect(9, 8, 23, 20, '#9aa3af')
        f.outline(9, 8, 23, 20, '#1f242b')
        f.rect(12, 11, 20, 16, '#1f242b')
        f.rect(14, 12, 18, 15, light)
        f.rect(7, 20, 25, 42, '#7d8794')
        f.outline(7, 20, 25, 42, '#1f242b')
        f.rect(10, 24, 22, 30, '#5b6676')
        f.rect(11, 25, 13, 26, '#3dbb6a')
        f.rect(14, 25, 16, 26, '#e0b030')
        f.rect(3, 22, 7, 34, '#5b6676')
        f.rect(25, 22, 29, 34, '#5b6676')
        f.rect(5, 42, 27, 48, '#2b3038')
        for x in range(6, 27, 3):
            f.px(x, 44, '#5b6676')
        frames.append(f)
    hstack(frames).save('hallways/workshop/prop.png')


# ------------------------------------------------------------------ server ---

def server():
    wall = Canvas(16, 16, '#1b2333')
    wall.rect(0, 0, 16, 1, '#222c40')
    wall.rect(0, 0, 1, 16, '#222c40')
    wall.px(8, 8, '#2c3850')
    wall.save('hallways/server/wall.png')

    floor = Canvas(16, 32, '#6c7586')
    floor.rect(0, 0, 16, 2, '#9aa3b2')
    floor.rect(0, 0, 1, 32, '#4b5363')
    floor.rect(0, 17, 16, 18, '#4b5363')
    for y in (6, 8, 10, 23, 25, 27):
        for x in range(4, 13, 2):
            floor.px(x, y, '#3d4452')
    floor.save('hallways/server/floor.png')

    ceil = Canvas(16, 32, '#11161f')
    ceil.rect(0, 20, 16, 26, '#2a3242')
    ceil.rect(0, 21, 16, 22, '#3d7dd8')
    ceil.rect(0, 22, 16, 23, '#d8a03d')
    ceil.rect(0, 23, 16, 24, '#3dbb6a')
    ceil.rect(0, 31, 16, 32, '#0a0d13')
    ceil.save('hallways/server/ceiling.png')

    # Monitor on a desk with a keyboard. Screen = (5, 5, 38, 24).
    ex = Canvas(48, 64)
    ex.rect(0, 0, 48, 34, '#2a3242')
    ex.rect(5, 5, 43, 29, '#05080d')
    ex.outline(0, 0, 48, 34, '#0a0d13')
    ex.rect(42, 30, 44, 31, '#3dbb6a')
    ex.rect(21, 34, 27, 46, '#3d4452')
    ex.rect(4, 46, 44, 64, '#2a3242')
    ex.rect(4, 46, 44, 47, '#4b5363')
    ex.outline(4, 46, 44, 64, '#0a0d13')
    ex.rect(10, 49, 38, 53, '#6c7586')
    for x in range(11, 37, 3):
        ex.px(x, 50, '#3d4452')
        ex.px(x + 1, 52, '#3d4452')
    ex.save('hallways/server/exhibit.png')

    # Server rack with blinking status LEDs (2 frames, 32x48 each).
    frames = []
    for frame in (0, 1):
        f = Canvas(32, 48)
        f.rect(2, 0, 30, 48, '#20283a')
        f.outline(2, 0, 30, 48, '#0a0d13')
        for i, y in enumerate(range(3, 45, 6)):
            f.rect(4, y, 28, y + 5, '#2e384f')
            f.rect(14, y + 2, 26, y + 3, '#151b28')
            on = (i + frame) % 2 == 0
            f.px(6, y + 2, '#3dbb6a' if on else '#1b3a28')
            f.px(9, y + 2, '#d8a03d' if not on else '#3a2e18')
        frames.append(f)
    hstack(frames).save('hallways/server/prop.png')


# ------------------------------------------------------------------ arcade ---

def arcade():
    wall = Canvas(16, 16, '#3a1e2e')
    for y in range(16):
        for x in range(16):
            if abs(x - 8) + abs(y - 8) == 7:
                wall.px(x, y, '#4d2a3e')
    wall.px(8, 8, '#6b3b52')
    wall.save('hallways/arcade/wall.png')

    floor = Canvas(16, 32, '#1d2240')
    floor.rect(0, 0, 16, 2, '#74502f')
    floor.rect(0, 2, 16, 3, '#3a2414')
    for y in range(3, 32):
        for x in range(16):
            # Sparse confetti pattern; repeats cleanly every 16 px.
            k = (x * 7 + y * 11) % 32
            if k == 0:
                floor.px(x, y, '#d8a03d')
            elif k == 13:
                floor.px(x, y, '#3d9bd8')
            elif k == 22:
                floor.px(x, y, '#c84a6a')
    floor.save('hallways/arcade/floor.png')

    ceil = Canvas(16, 32, '#24121c')
    ceil.rect(0, 18, 16, 26, '#5a3a22')
    ceil.rect(0, 18, 16, 19, '#74502f')
    ceil.rect(0, 25, 16, 26, '#3a2414')
    ceil.rect(0, 31, 16, 32, '#160a10')
    ceil.save('hallways/arcade/ceiling.png')

    # Arcade cabinet. Screen = (8, 13, 32, 24).
    ex = Canvas(48, 64)
    ex.rect(4, 0, 44, 64, '#c84a3a')
    ex.rect(4, 0, 7, 64, '#8f3226')
    ex.rect(41, 0, 44, 64, '#8f3226')
    ex.rect(6, 1, 42, 9, '#f2c14e')
    for x in range(8, 41, 4):
        ex.px(x, 5, '#c84a3a')
    ex.rect(6, 10, 42, 40, '#111111')
    ex.rect(8, 13, 40, 37, '#05080d')
    ex.rect(2, 40, 46, 46, '#2a2a33')
    ex.rect(2, 40, 46, 41, '#44444f')
    ex.rect(14, 36, 16, 41, '#888888')
    ex.rect(13, 35, 17, 37, '#e04a4a')
    for x, c in [(27, '#3d9bd8'), (31, '#f2c14e'), (35, '#3dbb6a')]:
        ex.rect(x, 42, x + 2, 44, c)
    ex.rect(22, 52, 26, 57, '#2a2a33')
    ex.rect(23, 53, 25, 56, '#f2c14e')
    ex.outline(4, 0, 44, 64, '#4a1a14')
    ex.save('hallways/arcade/exhibit.png')

    # Marquee light pillar with chasing bulbs (2 frames, 32x48 each).
    frames = []
    for frame in (0, 1):
        f = Canvas(32, 48)
        f.rect(11, 0, 21, 48, '#5a3a22')
        f.rect(11, 0, 12, 48, '#74502f')
        f.rect(20, 0, 21, 48, '#3a2414')
        f.rect(8, 44, 24, 48, '#3a2414')
        for i, y in enumerate(range(3, 42, 5)):
            on = (i + frame) % 2 == 0
            f.rect(14, y, 18, y + 3, '#f2c14e' if on else '#6b4a1e')
        frames.append(f)
    hstack(frames).save('hallways/arcade/prop.png')


# ------------------------------------------------------------------ shared ---

def shared():
    # Pipe cap 32x16 and body tile 28x16 (body repeats vertically).
    def shade(c, x, w):
        if x == 0 or x == w - 1:
            return '#0f3d0f'
        if x < 4:
            return '#8be06b'
        if x > w - 7:
            return '#1d7a1d'
        return '#3dbb3d'

    cap = Canvas(32, 16)
    for y in range(16):
        for x in range(32):
            cap.px(x, y, shade(cap, x, 32))
    cap.rect(0, 0, 32, 1, '#0f3d0f')
    cap.rect(0, 15, 32, 16, '#0f3d0f')
    cap.save('pipe/pipe-cap.png')

    body = Canvas(28, 16)
    for y in range(16):
        for x in range(28):
            body.px(x, y, shade(body, x, 28))
    body.save('pipe/pipe-body.png')

    flag = Canvas(18, 96)
    flag.rect(2, 0, 4, 96, '#aaaaaa')
    flag.rect(1, 0, 5, 3, '#3dbb3d')
    for y in range(10, 26):
        span = 13 - abs(y - 18) * 13 // 8
        flag.rect(4, y, 4 + max(span, 0), y + 1, '#e63946')
    flag.save('world/flagpole.png')

    # Player strip: idle, walk1, walk2, walk3, jump — 16x16 each, facing right.
    # An original explorer: teal beanie, orange hoodie, navy trousers.
    pal = {
        'b': '#2bb3a3', 'B': '#1d7f74', 'h': '#3b2412', 's': '#f2c19b',
        'e': '#1b1b1b', 'o': '#f08a3c', 'O': '#c4662a', 'p': '#2b3a55', 'w': '#f4f1e8',
    }
    top = [
        '......bbbb......',
        '.....bbbbbb.....',
        '....bbbbbbbb....',
        '....BBBBBBBB....',
        '....hsssssss....',
        '....hssssess....',
        '....hsssssss....',
        '.....sssss......',
    ]
    body = [
        '....oooooooo....',
        '...oOoooooooo...',
        '...sOooooooos...',
        '....oooooooo....',
    ]
    legs = {
        'idle':  ['....pppppppp....', '....ppp..ppp....', '....ppp..ppp....', '....www..www....'],
        'walk1': ['....pppppppp....', '...ppp....ppp...', '..ppp......pp...', '..www......www..'],
        'walk2': ['....pppppppp....', '.....pppppp.....', '.....pp.ppp.....', '.....ww.www.....'],
        'walk3': ['....pppppppp....', '....ppp..ppp....', '...ppp...ppp....', '...www....www...'],
    }
    jump_body = [
        '..s.oooooooo.s..',
        '..oOoooooooooo..',
        '....oooooooo....',
        '....oooooooo....',
    ]
    jump_legs = ['....pppppppp....', '...ppp....ppp...', '...www....www...', '................']

    def frame(rows):
        c = Canvas(16, 16)
        for y, row in enumerate(rows):
            for x, ch in enumerate(row):
                if ch in pal:
                    c.px(x, y, pal[ch])
        return c

    frames = [frame(top + body + legs[k]) for k in ('idle', 'walk1', 'walk2', 'walk3')]
    frames.append(frame(top + jump_body + jump_legs))
    player = hstack(frames)
    player.save('player/player.png')


# --------------------------------------------------------------- overworld ---

def overworld():
    ground = Canvas(16, 32, '#b5763a')
    ground.rect(0, 0, 16, 1, '#7ddb5a')
    ground.rect(0, 1, 16, 4, '#4caf3a')
    ground.rect(0, 4, 16, 5, '#2e7d24')
    for x in (2, 7, 12):
        ground.px(x, 5, '#2e7d24')
    for x, y in [(3, 10), (11, 13), (6, 19), (13, 23), (2, 27), (9, 29)]:
        ground.px(x, y, '#8c5528')
        ground.px(x + 1, y, '#8c5528')
    for x, y in [(8, 8), (4, 16), (12, 18), (7, 25)]:
        ground.px(x, y, '#d39a5c')
    ground.save('overworld/ground.png')

    earth = Canvas(16, 16, '#6b4423')
    for x, y in [(2, 3), (10, 6), (5, 12), (13, 13)]:
        earth.px(x, y, '#573519')
        earth.px(x + 1, y, '#573519')
    earth.rect(7, 1, 10, 3, '#8a6a4a')
    earth.px(7, 2, '#6b4423')
    earth.rect(1, 8, 3, 10, '#7d5d3f')
    earth.save('overworld/earth.png')

    brick = Canvas(16, 16, '#d08f4f')
    brick.rect(0, 0, 16, 1, '#f0b97f')
    brick.rect(0, 0, 1, 16, '#f0b97f')
    brick.rect(0, 15, 16, 16, '#7a4c22')
    brick.rect(15, 0, 16, 16, '#7a4c22')
    brick.outline(3, 3, 13, 13, '#a96a33')
    brick.save('overworld/brick.png')

    q = Canvas(16, 16, '#e0574f')
    q.rect(0, 0, 16, 1, '#ff9a86')
    q.rect(0, 0, 1, 16, '#ff9a86')
    q.rect(0, 15, 16, 16, '#7d2420')
    q.rect(15, 0, 16, 16, '#7d2420')
    for x, y in [(2, 2), (13, 2), (2, 13), (13, 13)]:
        q.px(x, y, '#7d2420')
    mark = ['.####.', '##..##', '....##', '...##.', '..##..', '......', '..##..']
    for dy, row in enumerate(mark):
        for dx, ch in enumerate(row):
            if ch == '#':
                q.px(5 + dx, 4 + dy, '#7d2420')
                q.px(4 + dx, 3 + dy, '#fff4e0')
    q.save('overworld/qblock.png')

    hill = Canvas(64, 32)
    for y in range(32):
        for x in range(64):
            d = ((x - 31.5) / 31.5) ** 2 + ((y - 32) / 30) ** 2
            if d <= 1:
                hill.px(x, y, '#2e7d24' if d > 0.86 else '#3f9e3a')
    for x, y in [(22, 12), (40, 16), (30, 22), (46, 24)]:
        hill.rect(x, y, x + 2, y + 3, '#2e7d24')
    hill.save('overworld/hill.png')

    def bumps(c, centers, r, fill, edge, shade=None):
        for y in range(c.h):
            for x in range(c.w):
                best = min(((x - cx) / r) ** 2 + ((y - cy) / r) ** 2 for cx, cy in centers)
                if best <= 1:
                    col = edge if best > 0.7 else fill
                    if shade and y >= c.h - 4 and best <= 0.7:
                        col = shade
                    c.px(x, y, col)

    bush = Canvas(32, 16)
    bumps(bush, [(8, 12), (16, 9), (24, 12)], 8, '#5cc24f', '#2e7d24')
    bush.rect(0, 15, 32, 16, '#2e7d24')
    bush.save('overworld/bush.png')

    cloud = Canvas(32, 16)
    bumps(cloud, [(9, 10), (16, 7), (23, 10)], 7, '#ffffff', '#cfefff', '#e4f6ff')
    cloud.save('overworld/cloud.png')

    # 24x24 nine-slice board: 8px border on each side.
    board = Canvas(24, 24, '#f5e6c8')
    board.rect(0, 0, 24, 8, '#a86b34')
    board.rect(0, 16, 24, 24, '#a86b34')
    board.rect(0, 0, 8, 24, '#a86b34')
    board.rect(16, 0, 24, 24, '#a86b34')
    board.outline(0, 0, 24, 24, '#3b2412')
    board.outline(7, 7, 17, 17, '#7a4c22')
    board.rect(8, 8, 16, 16, '#f5e6c8')
    for x, y in [(3, 3), (20, 3), (3, 20), (20, 20)]:
        board.px(x, y, '#3b2412')
    board.save('overworld/board.png')

    # Contact icons, 16x16.
    mail = Canvas(16, 16)
    mail.rect(1, 3, 15, 13, '#ffffff')
    mail.outline(1, 3, 15, 13, '#3b2412')
    for i in range(6):
        mail.px(2 + i, 4 + i, '#3b2412')
        mail.px(13 - i, 4 + i, '#3b2412')
    mail.save('icons/email.png')

    person = Canvas(16, 16)
    person.rect(1, 1, 15, 15, '#2f6fb3')
    person.outline(1, 1, 15, 15, '#163a5c')
    person.rect(6, 3, 10, 7, '#ffffff')
    person.rect(4, 9, 12, 13, '#ffffff')
    person.rect(5, 8, 11, 9, '#ffffff')
    person.save('icons/linkedin.png')

    doc = Canvas(16, 16)
    doc.rect(3, 1, 13, 15, '#ffffff')
    doc.outline(3, 1, 13, 15, '#3b2412')
    for y in (4, 7, 10):
        doc.rect(5, y, 11, y + 1, '#8a94a3')
    doc.rect(5, 12, 9, 13, '#8a94a3')
    doc.save('icons/resume.png')


def pipe_extras():
    def col(i, w):
        if i == 0 or i == w - 1:
            return '#0f3d0f'
        if i < 4:
            return '#8be06b'
        if i > w - 7:
            return '#1d7a1d'
        return '#3dbb3d'

    bh = Canvas(16, 28)
    for y in range(28):
        bh.rect(0, y, 16, y + 1, col(y, 28))
    bh.save('pipe/pipe-body-h.png')

    ch = Canvas(16, 32)
    for y in range(32):
        ch.rect(0, y, 16, y + 1, col(y, 32))
    ch.rect(0, 0, 1, 32, '#0f3d0f')
    ch.rect(15, 0, 16, 32, '#0f3d0f')
    ch.save('pipe/pipe-cap-h.png')

    joint = Canvas(32, 32, '#3dbb3d')
    joint.rect(0, 0, 32, 4, '#8be06b')
    joint.rect(0, 0, 4, 32, '#8be06b')
    joint.rect(0, 26, 32, 32, '#1d7a1d')
    joint.rect(26, 0, 32, 32, '#1d7a1d')
    joint.outline(0, 0, 32, 32, '#0f3d0f')
    for x, y in [(5, 5), (25, 5), (5, 25), (25, 25)]:
        joint.rect(x, y, x + 2, y + 2, '#0f3d0f')
    joint.save('pipe/pipe-joint.png')


if __name__ == '__main__':
    # Only the pixel sprites the game still uses. The painted cave art comes
    # from tools/build_mossy.py; the old hallway/pipe/scenery drawers above
    # are kept for reference but no longer run.
    shared()
    overworld()
    keep = {'player/player.png', 'world/flagpole.png', 'overworld/qblock.png', 'overworld/board.png',
            'icons/email.png', 'icons/linkedin.png', 'icons/resume.png'}
    for root, _, files in os.walk(OUT):
        for f in files:
            rel = os.path.relpath(os.path.join(root, f), OUT)
            if rel.endswith('.png') and not rel.startswith('mossy') and rel not in keep:
                os.remove(os.path.join(root, f))
