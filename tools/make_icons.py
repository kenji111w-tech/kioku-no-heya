"""アイコン画像を作る（オリジナルの図形）: python3 tools/make_icons.py"""
from PIL import Image, ImageDraw
import os
S = 2048
img = Image.new("RGB", (S, S), "#5b3f6e")
d = ImageDraw.Draw(img)
m = 230
# へや：かべと ゆか
d.rounded_rectangle([m, m, S - m, S - m], radius=200, fill="#f3e3cf", outline="#2b1d14", width=40)
d.rectangle([m + 20, S // 2 + 60, S - m - 20, S - m - 20], fill="#d9a86c")
d.rounded_rectangle([m, m, S - m, S - m], radius=200, outline="#2b1d14", width=40)
d.line([m + 20, S // 2 + 60, S - m - 20, S // 2 + 60], fill="#8c5a2b", width=30)
ol = "#2b2b2b"; w = 34
# とけい（かべ）
cx, cy, r = 700, 720, 230
d.ellipse([cx - r, cy - r, cx + r, cy + r], fill="#0072B2", outline=ol, width=w)
d.ellipse([cx - r * .7, cy - r * .7, cx + r * .7, cy + r * .7], fill="#fffdf6", outline=ol, width=20)
d.line([cx, cy, cx, cy - 120], fill=ol, width=36); d.line([cx, cy, cx + 90, cy + 50], fill=ol, width=36)
# え（かべ）
d.rectangle([1150, 520, 1560, 880], fill="#CC79A7", outline=ol, width=w)
d.rectangle([1210, 580, 1500, 820], fill="#fffdf6", outline=ol, width=16)
d.polygon([(1220, 810), (1320, 670), (1390, 750), (1430, 710), (1495, 810)], fill="#6a7fa8")
# ねこ（ゆか）
x0, y0 = 520, 1180
d.polygon([(x0, y0 + 560), (x0 + 30, y0 + 250), (x0 + 120, y0 + 160), (x0 + 80, y0), (x0 + 200, y0 + 110), (x0 + 300, y0 + 110), (x0 + 420, y0), (x0 + 380, y0 + 160), (x0 + 470, y0 + 250), (x0 + 500, y0 + 560)], fill="#E69F00", outline=ol)
d.line([(x0, y0 + 560), (x0 + 30, y0 + 250), (x0 + 120, y0 + 160), (x0 + 80, y0), (x0 + 200, y0 + 110), (x0 + 300, y0 + 110), (x0 + 420, y0), (x0 + 380, y0 + 160), (x0 + 470, y0 + 250), (x0 + 500, y0 + 560), (x0, y0 + 560)], fill=ol, width=w, joint="curve")
d.ellipse([x0 + 150, y0 + 230, x0 + 200, y0 + 280], fill=ol); d.ellipse([x0 + 300, y0 + 230, x0 + 350, y0 + 280], fill=ol)
# ？マーク（さがす）
cx, cy = 1400, 1420
d.ellipse([cx - 260, cy - 260, cx + 260, cy + 260], fill="#fffdf6", outline=ol, width=w)
d.arc([cx - 120, cy - 170, cx + 120, cy + 40], 180, 400, fill="#5b3f6e", width=70)
d.line([cx + 60, cy + 20, cx, cy + 70, cx, cy + 110], fill="#5b3f6e", width=70)
d.ellipse([cx - 40, cy + 150, cx + 40, cy + 230], fill="#5b3f6e")
out = os.path.join(os.path.dirname(__file__), "..", "icons")
os.makedirs(out, exist_ok=True)
for n in (180, 192, 512):
    img.resize((n, n), Image.LANCZOS).save(os.path.join(out, f"icon-{n}.png"), optimize=True)
print("ok")
