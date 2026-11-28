"""הלוגו של «חלקי בתורה» מן התמונה שמסר הבעלים (build/logo-source-2.webp, 22.11).
1. הרקע — משבצות אפור־לבן שצוירו בתמונה — מוסר בהצפה מן השוליים: פיקסל בהיר ונטול גוון
   המחובר לשוליים נעשה שקוף (דפי הקלף, שיש להם גוון חם, נשמרים).
2. הזהב מכוונן לזהב־החום של התוסף (#7A4F19 · #8A5A1C · #B8862F, כבכותרת): לכל פיקסל רווי —
   מפת מעבר לפי הבהירות, מעורבת במקור כדי לשמור על הברק והפרטים.
3. שני גדלים: src/assets/mark.png לפס העליון, src/icon/icon.png ‏(64×64) לסמל התוסף."""
import colorsys
from collections import deque
from pathlib import Path
from PIL import Image

here = Path(__file__).resolve().parent
im = Image.open(here / 'logo-source-2.webp').convert('RGBA')
w, h = im.size
px = im.load()

def neutral_light(p):
    r, g, b = p[:3]
    return max(r, g, b) - min(r, g, b) <= 14 and min(r, g, b) >= 205

bg = bytearray(w * h)
q = deque()
for x in range(w):
    q += [(x, 0), (x, h - 1)]
for y in range(h):
    q += [(0, y), (w - 1, y)]
while q:
    x, y = q.popleft()
    i = y * w + x
    if bg[i] or not neutral_light(px[x, y]):
        continue
    bg[i] = 1
    if x > 0: q.append((x - 1, y))
    if x < w - 1: q.append((x + 1, y))
    if y > 0: q.append((x, y - 1))
    if y < h - 1: q.append((x, y + 1))

# מפת הזהב: מכהה לבהיר
STOPS = [(0.00, (0x4A, 0x2E, 0x0C)), (0.35, (0x7A, 0x4F, 0x19)), (0.55, (0x8A, 0x5A, 0x1C)),
         (0.78, (0xB8, 0x86, 0x2F)), (1.00, (0xF2, 0xDC, 0xA6))]
def ramp(t):
    for (a, ca), (b, cb) in zip(STOPS, STOPS[1:]):
        if t <= b:
            k = (t - a) / (b - a) if b > a else 0
            return tuple(round(ca[j] + (cb[j] - ca[j]) * k) for j in range(3))
    return STOPS[-1][1]

out = Image.new('RGBA', (w, h))
op = out.load()
for y in range(h):
    for x in range(w):
        i = y * w + x
        if bg[i]:
            op[x, y] = (0, 0, 0, 0)
            continue
        r, g, b, _ = px[x, y]
        hh, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        # שוליים רכים: פיקסל בהיר ונטול גוון הסמוך לרקע — שקוף בחלקו
        edge = any(0 <= x + dx < w and 0 <= y + dy < h and bg[(y + dy) * w + (x + dx)] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        alpha = 255
        if edge and s < 0.12 and v > 0.8:
            alpha = 90
        if s > 0.28:  # זהב (ולא דפי הקלף)
            lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255
            tr, tg, tb = ramp(min(1, lum * 1.02))
            mix = min(1, (s - 0.28) / 0.25) * 0.82
            r = round(r * (1 - mix) + tr * mix)
            g = round(g * (1 - mix) + tg * mix)
            b = round(b * (1 - mix) + tb * mix)
        op[x, y] = (r, g, b, alpha)

alpha = out.getchannel('A')
box = alpha.point(lambda a: 255 if a > 40 else 0).getbbox()
out = out.crop(box)
mark_h = 200
mark = out.resize((round(out.width * mark_h / out.height), mark_h), Image.LANCZOS)
mark.save(here.parent / 'src' / 'assets' / 'mark.png', optimize=True)
side = max(out.size)
sq = Image.new('RGBA', (side, side), (0, 0, 0, 0))
sq.paste(out, ((side - out.width) // 2, (side - out.height) // 2))
sq.resize((64, 64), Image.LANCZOS).save(here.parent / 'src' / 'icon' / 'icon.png', optimize=True)
out.resize((round(out.width * 400 / out.height), 400), Image.LANCZOS).save(here / 'mark-preview.png')
print('bbox', box, 'mark', mark.size, 'background px', sum(bg))
