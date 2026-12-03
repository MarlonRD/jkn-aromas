"""
JKN AROMAS - Unifica marcas que vienen escritas de dos formas en el PDF.

En el catálogo original aparecen "Hermes" y "Hermés", "Jesus Del Pozo" y
"Jesús Del Pozo" como si fueran marcas distintas. Este script las une y vuelve a
escribir los datos del sitio (sin tocar las fotos).

    python tools/fix_marcas.py
"""

import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_JSON = os.path.join(ROOT, "assets", "data", "catalogo.json")
DATA_JS = os.path.join(ROOT, "assets", "data", "catalogo.js")

ALIASES = {
    "Hermes": "Hermès",
    "Hermés": "Hermès",
    "Jesus Del Pozo": "Jesús Del Pozo",
    "LO": "L’Orientale",
    "BondNo.9": "Bond No.9",
    "PacoRabanne": "Paco Rabanne",
    "Stephane Humber Lucas": "Stephane Humbert Lucas",
}


def main():
    with open(DATA_JSON, encoding="utf-8") as fh:
        data = json.load(fh)

    cambiados = 0
    for item in data["items"]:
        nuevo = ALIASES.get(item.get("brand", ""))
        if nuevo:
            item["brand"] = nuevo
            cambiados += 1

    marcas = sorted({i["brand"] for i in data["items"] if i["brand"]}, key=str.lower)
    data["brands"] = marcas
    data["count"] = len(data["items"])

    with open(DATA_JSON, "w", encoding="utf-8") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=1)
    with open(DATA_JS, "w", encoding="utf-8") as fh:
        fh.write("/* Generado por tools/build_catalogo.py - no editar a mano */\n")
        fh.write("window.JKN_DATA = ")
        json.dump(data, fh, ensure_ascii=False, separators=(",", ":"))
        fh.write(";\n")

    print("Perfumes con marca unificada:", cambiados)
    print("Marcas totales:", len(marcas))


if __name__ == "__main__":
    main()
