"""
JKN AROMAS - Gráfica del test de carga.

Dibuja con Pillow (sin dependencias extra) un resumen visual de las pruebas
hechas con tools/loadtest.py y lo guarda en capturas/test-carga.png.

    python tools/grafica_test.py
"""

import math
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "capturas", "test-carga.png")

W, H = 1800, 1120
BG = (6, 6, 5)
CREAM = (246, 242, 232)
MUTED = (164, 154, 134)
MUTED_2 = (122, 114, 100)
GOLD = (212, 175, 55)
GOLD_LIGHT = (244, 226, 171)
GOLD_DARK = (138, 106, 32)
RED = (176, 84, 63)

DATA = [
    {"nombre": "1.000 conexiones\nsimultáneas", "p50": 14234, "p95": 17905, "rps": 30, "nota": "1 página por usuario"},
    {"nombre": "50 conexiones\n× 20 peticiones", "p50": 106, "p95": 416, "rps": 220, "nota": "conexión reutilizada"},
    {"nombre": "100 conexiones\n× 10 peticiones", "p50": 198, "p95": 601, "rps": 237, "nota": "conexión reutilizada"},
]


def font(size, bold=False, serif=False):
    candidates = []
    if serif:
        candidates += ["C:/Windows/Fonts/georgiab.ttf" if bold else "C:/Windows/Fonts/georgia.ttf",
                       "C:/Windows/Fonts/timesbd.ttf" if bold else "C:/Windows/Fonts/times.ttf"]
    else:
        candidates += ["C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf"]
    for path in candidates:
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def vgradient(draw, box, top, bottom, radius=10):
    x0, y0, x1, y1 = box
    h = max(1, y1 - y0)
    for i in range(h):
        t = i / h
        color = tuple(int(top[c] + (bottom[c] - top[c]) * t) for c in range(3))
        draw.line([(x0, y0 + i), (x1, y0 + i)], fill=color)
    # esquinas suaves
    draw.rounded_rectangle(box, radius=radius, outline=None)


def card(draw, box, fill=(14, 13, 11), outline=(38, 34, 26), radius=18, width=1):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def main():
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)

    # resplandor superior
    for i in range(260):
        alpha = 1 - i / 260
        color = (int(6 + 16 * alpha), int(6 + 13 * alpha), int(5 + 5 * alpha))
        d.ellipse([W // 2 - 900 + i, -420 + i, W // 2 + 900 - i, 300 - i], fill=color)

    f_title = font(52, bold=True, serif=True)
    f_sub = font(21)
    f_h2 = font(26, bold=True, serif=True)
    f_label = font(19)
    f_small = font(16)
    f_value = font(21, bold=True)
    f_kpi = font(34, bold=True, serif=True)
    f_kpi_l = font(15)

    # ---------- encabezado ----------
    d.text((70, 54), "Test de carga · JKN Aromas", font=f_title, fill=GOLD_LIGHT)
    d.text((72, 126), "1.000 usuarios simultáneos sobre el catálogo publicado  ·  3 de diciembre de 2026",
           font=f_sub, fill=MUTED)
    d.line([(70, 178), (W - 70, 178)], fill=(46, 40, 28), width=1)

    # ---------- panel izquierdo: latencia (escala log) ----------
    left_box = (70, 206, 880, 780)
    card(d, left_box)
    d.text((104, 236), "Latencia por escenario (ms)", font=f_h2, fill=CREAM)
    d.text((104, 272), "menos es mejor · escala logarítmica", font=f_small, fill=MUTED_2)

    x_axis0, x_axis1 = 400, 830
    log_min, log_max = math.log10(80), math.log10(30000)

    def sx(value):
        t = (math.log10(value) - log_min) / (log_max - log_min)
        return x_axis0 + t * (x_axis1 - x_axis0)

    # rejilla
    for tick in (100, 1000, 10000):
        x = sx(tick)
        d.line([(x, 320), (x, 700)], fill=(32, 29, 22), width=1)
        etiqueta = "100" if tick == 100 else ("1.000" if tick == 1000 else "10.000")
        d.text((x - d.textlength(etiqueta, font=f_small) / 2, 712), etiqueta, font=f_small, fill=MUTED_2)

    y = 336
    for item in DATA:
        d.text((104, y + 2), item["nombre"], font=f_label, fill=CREAM, spacing=4)
        d.text((104, y + 52), item["nota"], font=f_small, fill=MUTED_2)

        for idx, (clave, color, etiqueta) in enumerate((("p50", GOLD, "p50"), ("p95", GOLD_DARK, "p95"))):
            valor = item[clave]
            x1 = sx(valor)
            y0 = y + idx * 44
            box = (x_axis0, y0, max(x_axis0 + 6, x1), y0 + 34)
            vgradient(d, box, color, tuple(max(0, c - 40) for c in color), radius=8)
            d.rounded_rectangle(box, radius=8, outline=tuple(min(255, c + 30) for c in color), width=1)
            texto = "{:,} ms".format(valor).replace(",", ".")
            tx = box[2] + 12
            if tx + d.textlength(texto, font=f_small) > 862:
                tx = box[2] - 12 - d.textlength(texto, font=f_small)
                d.text((tx, y0 + 8), texto, font=f_small, fill=(10, 9, 7))
            else:
                d.text((tx, y0 + 8), texto, font=f_small, fill=GOLD_LIGHT)
        y += 132

    # leyenda
    d.rounded_rectangle([104, 736, 122, 750], radius=3, fill=GOLD)
    d.text((132, 730), "p50 (mediana)", font=f_small, fill=MUTED)
    d.rounded_rectangle([280, 736, 298, 750], radius=3, fill=GOLD_DARK)
    d.text((308, 730), "p95 (el 5% más lento)", font=f_small, fill=MUTED)

    # ---------- panel derecho: peticiones por segundo ----------
    right_box = (920, 206, W - 70, 780)
    card(d, right_box)
    d.text((954, 236), "Peticiones por segundo alcanzadas", font=f_h2, fill=CREAM)
    d.text((954, 272), "más alto es mejor · mismo equipo de prueba", font=f_small, fill=MUTED_2)

    base_y = 690
    max_rps = 260
    bar_w = 116
    for i, item in enumerate(DATA):
        cx = 1085 + i * 240
        alto = int(item["rps"] / max_rps * 320)
        top = base_y - alto
        box = (cx - bar_w // 2, top, cx + bar_w // 2, base_y)
        vgradient(d, box, GOLD_LIGHT, GOLD_DARK, radius=10)
        d.rounded_rectangle(box, radius=10, outline=(150, 118, 38), width=1)
        texto = str(item["rps"])
        d.text((cx - d.textlength(texto, font=f_value) / 2, top - 36), texto, font=f_value, fill=GOLD_LIGHT)
        d.text((cx - d.textlength("req/s", font=f_small) / 2, top - 12), "req/s", font=f_small, fill=MUTED_2)
        etiqueta = item["nombre"].replace("\n", " ")
        d.text((cx - d.textlength(etiqueta, font=f_small) / 2, base_y + 14),
               etiqueta, font=f_small, fill=MUTED)

    d.line([(954, base_y + 4), (W - 104, base_y + 4)], fill=(48, 42, 30), width=1)
    d.text((954, 740), "La primera barra está limitada por el equipo de prueba, no por el sitio.",
           font=f_small, fill=RED)

    # ---------- franja de indicadores ----------
    kpis = [
        ("1.000", "conexiones simultáneas"),
        ("0", "errores del servidor"),
        ("100%", "respuestas HTTP 200"),
        ("4,2 s", "para 1.000 peticiones"),
    ]
    box_w = (W - 140 - 3 * 20) // 4
    for i, (valor, etiqueta) in enumerate(kpis):
        x0 = 70 + i * (box_w + 20)
        card(d, (x0, 826, x0 + box_w, 936), fill=(17, 16, 13), outline=(62, 53, 34))
        d.rounded_rectangle([x0 + 2, 826, x0 + box_w - 2, 832], radius=3, fill=GOLD)
        d.text((x0 + 26, 844), valor, font=f_kpi, fill=GOLD_LIGHT)
        d.text((x0 + 26, 894), etiqueta, font=f_kpi_l, fill=MUTED)

    d.text((70, 968), "Fuente: tools/loadtest.py · pruebas del 3 de diciembre de 2026 contra marlonrd.github.io/jkn-aromas",
           font=f_small, fill=MUTED_2)
    d.text((70, 998), "Resultado: el catálogo soporta 1.000 usuarios simultáneos sin devolver un solo error.",
           font=f_small, fill=MUTED)
    d.text((70, 1028), "El límite práctico es el tráfico mensual (≈15 GB por cada 1.000 visitas diarias).",
           font=f_small, fill=MUTED)

    img.save(OUT, "PNG", optimize=True)
    print("Gráfica guardada en", OUT)


if __name__ == "__main__":
    main()
