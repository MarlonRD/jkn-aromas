import os, json, shutil
from PIL import Image, ImageDraw, ImageFont

ROOT = r"C:\Users\Marlon\OneDrive\Desktop\JKN web"
SRC_LOGO = os.path.join(ROOT, "7251722f-3361-4203-b7e4-440009ecdf52.jpg")
OUT = os.path.join(ROOT, "assets")
os.makedirs(OUT, exist_ok=True)

# logo: main + nav size + apple touch
logo = Image.open(SRC_LOGO).convert("RGB")
logo.save(os.path.join(OUT, "logo.jpg"), quality=90, optimize=True)

nav = logo.resize((320, 320), Image.LANCZOS)
nav.save(os.path.join(OUT, "logo-nav.jpg"), quality=88, optimize=True)

# favicon: square crop of the emblem, 64px
fav = logo.resize((64, 64), Image.LANCZOS)
fav.save(os.path.join(OUT, "favicon.png"), optimize=True)

# OG image 1200x630
og = Image.new("RGB", (1200, 630), (5, 5, 5))
d = ImageDraw.Draw(og)
for i in range(630):
    shade = 5 + int(10 * (1 - i / 630))
    d.line([(0, i), (1200, i)], fill=(shade, shade, shade))
glow = Image.open(SRC_LOGO).convert("RGB").resize((520, 520), Image.LANCZOS)
og.paste(glow, (60, 55))
try:
    f1 = ImageFont.truetype("C:/Windows/Fonts/georgia.ttf", 68)
    f2 = ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf", 30)
    f3 = ImageFont.truetype("C:/Windows/Fonts/georgia.ttf", 26)
except Exception:
    f1 = f2 = f3 = ImageFont.load_default()
d.text((640, 210), "JKN AROMAS", font=f1, fill=(212, 175, 55))
d.text((646, 300), "Catálogo de perfumes", font=f2, fill=(245, 242, 234))
d.text((646, 350), "Hombres & Unisex · 735 fragancias", font=f3, fill=(163, 154, 134))
og.save(os.path.join(OUT, "og-image.jpg"), quality=88, optimize=True)

print("assets ready")
