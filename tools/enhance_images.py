"""
JKN AROMAS - Mejora de las fotos del catálogo.

El PDF solo incluye miniaturas de 150 x 150 px. Este script las convierte en
imágenes de 1080 x 1080 px, nítidas y en WebP (mismo detalle, mucho menos peso
que un JPEG del mismo tamaño):

    assets/perfumes/<id>.jpg  ->  assets/perfumes/<id>.webp

Uso:
    python tools/enhance_images.py            # todas
    python tools/enhance_images.py --force    # vuelve a procesar aunque ya existan
"""

import json
import os
import sys

from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG_DIR = os.path.join(ROOT, "assets", "perfumes")
DATA_JSON = os.path.join(ROOT, "assets", "data", "catalogo.json")
DATA_JS = os.path.join(ROOT, "assets", "data", "catalogo.js")

SIZE = 1080
QUALITY = 86


def enhance(img: Image.Image, size: int = SIZE) -> Image.Image:
    """Reescala a `size` px con enfocado suave para quitar el aspecto borroso."""
    img = img.convert("RGB")
    if img.size != (size, size):
        img = img.resize((size, size), Image.LANCZOS)
    return img.filter(ImageFilter.UnsharpMask(radius=2.2, percent=85, threshold=3))


def save_webp(img: Image.Image, dest: str) -> None:
    img.save(dest, "WEBP", quality=QUALITY, method=6)


def process(item, force=False):
    path = item.get("img")
    if not path:
        return False
    source = os.path.join(ROOT, path.replace("/", os.sep))
    target = os.path.join(IMG_DIR, item["id"] + ".webp")
    if os.path.exists(target) and not force:
        item["img"] = "assets/perfumes/" + item["id"] + ".webp"
        return False
    if not os.path.exists(source):
        return False
    with Image.open(source) as im:
        save_webp(enhance(im), target)
    item["img"] = "assets/perfumes/" + item["id"] + ".webp"
    return True


def main():
    force = "--force" in sys.argv
    if not os.path.exists(DATA_JSON):
        sys.exit("Falta assets/data/catalogo.json. Ejecuta tools/build_catalogo.py primero.")

    with open(DATA_JSON, encoding="utf-8") as fh:
        data = json.load(fh)

    hechas = 0
    for numero, item in enumerate(data["items"], 1):
        if process(item, force):
            hechas += 1
        if numero % 100 == 0:
            print("  %d/%d..." % (numero, len(data["items"])))

    # borra los .jpg antiguos que ya tienen versión webp
    for item in data["items"]:
        viejo = os.path.join(IMG_DIR, item["id"] + ".jpg")
        nuevo = os.path.join(IMG_DIR, item["id"] + ".webp")
        if os.path.exists(viejo) and os.path.exists(nuevo):
            os.remove(viejo)

    with open(DATA_JSON, "w", encoding="utf-8") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=1)
    with open(DATA_JS, "w", encoding="utf-8") as fh:
        fh.write("/* Generado por tools/build_catalogo.py - no editar a mano */\n")
        fh.write("window.JKN_DATA = ")
        json.dump(data, fh, ensure_ascii=False, separators=(",", ":"))
        fh.write(";\n")

    total = sum(os.path.getsize(os.path.join(IMG_DIR, f)) for f in os.listdir(IMG_DIR))
    print("Imágenes mejoradas: %d | carpeta: %.1f MB" % (hechas, total / 1048576))


if __name__ == "__main__":
    main()
