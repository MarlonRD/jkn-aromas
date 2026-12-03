"""
JKN AROMAS - Constructor del catálogo.

Convierte el PDF oficial del catálogo en datos listos para la web:

    catalogo.pdf  ->  assets/data/catalogo.json   (datos para APIs / consultas)
                      assets/data/catalogo.js     (datos que consume la web)
                      assets/perfumes/*.webp      (fotos de cada perfume, 1080 px)

Uso:
    python tools/build_catalogo.py                 # usa JKN_AROMAS_Catalogo_Completo_245_Paginas.pdf
    python tools/build_catalogo.py ruta/catalogo.pdf

Dependencias: Pillow (pip install pillow)
"""

import hashlib
import io
import json
import os
import re
import sys
import time
import zlib

from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_PDF = os.path.join(ROOT, "JKN_AROMAS_Catalogo_Completo_245_Paginas.pdf")
IMG_DIR = os.path.join(ROOT, "assets", "perfumes")
DATA_DIR = os.path.join(ROOT, "assets", "data")

# Las fotos del PDF vienen a 150 px: se reescalan a 1080 px con enfocado suave.
IMAGE_SIZE = 1080
IMAGE_QUALITY = 86


# --------------------------------------------------------------------------
# Lectura del PDF
# --------------------------------------------------------------------------
class PDF:
    def __init__(self, path):
        self.data = open(path, "rb").read()
        self.objs = {}
        for m in re.finditer(rb"(\d+)\s+0\s+obj\b", self.data):
            end = self.data.find(b"endobj", m.end())
            if end != -1:
                self.objs[int(m.group(1))] = self.data[m.end():end]

    @staticmethod
    def head(body):
        i = body.find(b"stream")
        return body[:i] if i != -1 else body

    @staticmethod
    def stream(body):
        i = body.find(b"stream")
        if i == -1:
            return None, b""
        j = i + 6
        if body[j:j + 2] == b"\r\n":
            j += 2
        elif body[j:j + 1] in (b"\n", b"\r"):
            j += 1
        raw = body[j:body.rfind(b"endstream")]
        if b"FlateDecode" in body[:i]:
            try:
                return zlib.decompressobj().decompress(raw), body[:i]
            except zlib.error:
                return None, body[:i]
        return raw, body[:i]

    def pages(self):
        found = []
        for num, body in self.objs.items():
            d = self.head(body)
            if re.search(rb"/Type\s*/Page[^s]", d) and b"/Contents" in d:
                m = re.search(rb"/StructParents\s+(\d+)", d)
                found.append((int(m.group(1)) if m else 10 ** 9, num, d))
        found.sort()
        return found

    def resources(self, d):
        fonts, xobjects = {}, {}
        fm = re.search(rb"/Font\s*<<(.*?)>>", d, re.S)
        if fm:
            for name, ref in re.findall(rb"/([A-Za-z0-9#]+)\s+(\d+)\s+0\s+R", fm.group(1)):
                fonts[name.decode()] = int(ref)
        xm = re.search(rb"/XObject\s*<<(.*?)>>", d, re.S)
        if xm:
            for name, ref in re.findall(rb"/([A-Za-z0-9#]+)\s+(\d+)\s+0\s+R", xm.group(1)):
                xobjects[name.decode()] = int(ref)
        return fonts, xobjects

    def cmaps(self):
        maps = {}
        for num, body in self.objs.items():
            d = self.head(body)
            if not re.search(rb"/Type\s*/Font", d):
                continue
            cmap = {}
            m = re.search(rb"/ToUnicode\s+(\d+)\s+0\s+R", d)
            if m and int(m.group(1)) in self.objs:
                raw, _ = self.stream(self.objs[int(m.group(1))])
                if raw:
                    for blk in re.findall(rb"beginbfchar(.*?)endbfchar", raw, re.S):
                        for src, dst in re.findall(rb"<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>", blk):
                            cmap[int(src, 16)] = "".join(
                                chr(int(dst[k:k + 4], 16)) for k in range(0, len(dst), 4)
                            )
                    for blk in re.findall(rb"beginbfrange(.*?)endbfrange", raw, re.S):
                        for lo, hi, dst in re.findall(
                            rb"<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>", blk
                        ):
                            a, b, base = int(lo, 16), int(hi, 16), int(dst, 16)
                            for c in range(a, b + 1):
                                cmap[c] = chr(base + (c - a))
            maps[num] = cmap
        return maps


TOKEN = re.compile(rb"""
    (?P<tf>/(?P<fname>[A-Za-z0-9#]+)\s+(?P<fsize>[\d.]+)\s+Tf)
  | (?P<tm>(?P<a>[-\d.]+)\s+(?P<b>[-\d.]+)\s+(?P<c>[-\d.]+)\s+(?P<d>[-\d.]+)\s+(?P<e>[-\d.]+)\s+(?P<f>[-\d.]+)\s+Tm)
  | (?P<td>(?P<tx>[-\d.]+)\s+(?P<ty>[-\d.]+)\s+(?:Td|TD))
  | (?P<tstar>T\*)
  | (?P<tj>\((?P<tj_s>(?:\\.|[^\\()])*)\)\s*Tj)
  | (?P<hexj><(?P<hex_s>[0-9A-Fa-f\s]*)>\s*Tj)
  | (?P<tjarr>\[(?P<arr>.*?)\]\s*TJ)
""", re.X | re.S)
ARRAY_ITEM = re.compile(rb"\((?P<s>(?:\\.|[^\\()])*)\)|<(?P<h>[0-9A-Fa-f\s]*)>")


def unescape(raw):
    out = bytearray()
    esc = {0x6E: 10, 0x72: 13, 0x74: 9, 0x62: 8, 0x66: 12, 0x28: 40, 0x29: 41, 0x5C: 92}
    i = 0
    while i < len(raw):
        c = raw[i]
        if c == 0x5C and i + 1 < len(raw):
            nxt = raw[i + 1]
            if nxt in esc:
                out.append(esc[nxt]); i += 2; continue
            if 0x30 <= nxt <= 0x37:
                j, num = 0, 0
                while j < 3 and i + 1 + j < len(raw) and 0x30 <= raw[i + 1 + j] <= 0x37:
                    num = num * 8 + (raw[i + 1 + j] - 0x30); j += 1
                out.append(num & 0xFF); i += 1 + j; continue
            if nxt in (0x0A, 0x0D):
                i += 2
                if nxt == 0x0D and i < len(raw) and raw[i] == 0x0A:
                    i += 1
                continue
            out.append(nxt); i += 2; continue
        out.append(c); i += 1
    return bytes(out)


def decode(raw, cmap):
    if cmap:
        return "".join(cmap.get(b, "") for b in raw)
    return raw.decode("cp1252", "ignore")


def page_runs(content, fonts, cmaps):
    """Devuelve las líneas de texto de una página con su altura (y)."""
    runs, cmap = [], {}
    x = y = 0.0
    for m in TOKEN.finditer(content):
        if m.group("tf"):
            cmap = cmaps.get(fonts.get(m.group("fname").decode(), -1), {})
        elif m.group("tm"):
            x, y = float(m.group("e")), float(m.group("f"))
        elif m.group("td"):
            x += float(m.group("tx")); y += float(m.group("ty"))
        elif m.group("tstar"):
            y -= 12
        elif m.group("tj") is not None:
            runs.append((x, y, decode(unescape(m.group("tj_s")), cmap)))
        elif m.group("hexj") is not None:
            h = re.sub(rb"\s", b"", m.group("hex_s"))
            runs.append((x, y, decode(bytes.fromhex(h.decode()) if len(h) % 2 == 0 else b"", cmap)))
        elif m.group("tjarr") is not None:
            text = []
            for item in ARRAY_ITEM.finditer(m.group("arr") or b""):
                if item.group("s") is not None:
                    text.append(decode(unescape(item.group("s")), cmap))
                elif item.group("h") is not None:
                    h = re.sub(rb"\s", b"", item.group("h"))
                    text.append(decode(bytes.fromhex(h.decode()) if len(h) % 2 == 0 else b"", cmap))
            runs.append((x, y, "".join(text)))

    lines = []
    for x, y, text in runs:
        if not text.strip():
            continue
        for line in lines:
            if abs(line["y"] - y) <= 3.0:
                line["parts"].append((x, text))
                break
        else:
            lines.append({"y": y, "parts": [(x, text)]})
    lines.sort(key=lambda l: -l["y"])
    result = []
    for line in lines:
        line["parts"].sort(key=lambda p: p[0])
        result.append((line["y"], "".join(p[1] for p in line["parts"]).strip()))
    return result


# --------------------------------------------------------------------------
# Texto -> productos
# --------------------------------------------------------------------------
def parse_items(pages_text):
    items, current, brand = [], None, ""
    for pageno, lines in pages_text:
        for text in lines:
            if text.startswith("Presentación:") or text.startswith("Presentacion:"):
                if current:
                    current["size"] = text.split(":", 1)[1].strip()
            elif text.startswith("Precio:"):
                if current:
                    price = re.sub(r"[^\d]", "", text.split(":", 1)[1])
                    current["price"] = int(price or 0)
                    items.append(current)
                    current = None
            else:
                if text.startswith("-"):
                    name = text[1:].strip()
                elif " -" in text:
                    brand_part, name = text.split(" -", 1)
                    brand = brand_part.strip()
                elif "-" in text and not re.search(r"\d", text.split("-")[0]):
                    brand_part, name = text.split("-", 1)
                    brand = brand_part.strip()
                else:
                    continue  # encabezados / portada
                current = {"brand": brand, "name": name.strip(), "page": pageno}
    return items


def slugify(text):
    text = (text.replace("’", "").replace("'", "")
                .replace("ñ", "n").replace("Ñ", "N"))
    text = re.sub(r"[^A-Za-z0-9]+", "-", text).strip("-").lower()
    return text


TAGS = [
    (r"\bset\b", "Set"),
    (r"\btester\b", "Tester"),
    (r"\bmini", "Miniatura"),
    (r"\bxl\b", "XL"),
    (r"nuevo empaque|new pack|nuevo envase", "Nuevo empaque"),
]


def decorate(items):
    seen = {}
    for it in items:
        base = slugify("%s %s %s" % (it["brand"], it["name"], it["size"]))
        count = seen.get(base, 0) + 1
        seen[base] = count
        it["id"] = base if count == 1 else "%s-%d" % (base, count)

        ml = re.search(r"(\d+)\s*ml", it["size"], re.I)
        it["ml"] = int(ml.group(1)) if ml else 0
        it["set"] = "set" in it["size"].lower() or "set" in it["name"].lower()
        tags = []
        for pattern, label in TAGS:
            if re.search(pattern, it["name"], re.I) or re.search(pattern, it["size"], re.I):
                if label not in tags:
                    tags.append(label)
        it["tags"] = tags
        it["sortname"] = slugify(it["name"])
    return items


# --------------------------------------------------------------------------
# Fotos
# --------------------------------------------------------------------------
IMAGE_CM = re.compile(r"([-\d.]+) [-\d.]+ [-\d.]+ ([-\d.]+) ([-\d.]+) ([-\d.]+) cm\s*/(\w+) Do")


def read_bytes(path, attempts=6):
    """OneDrive a veces bloquea un archivo recién escrito; reintenta."""
    last = None
    for _ in range(attempts):
        try:
            with open(path, "rb") as fh:
                return fh.read()
        except OSError as exc:
            last = exc
            time.sleep(0.4)
    raise last


def save_image(pdf, objnum, dest):
    """Extrae la foto del PDF y la guarda a 1080 px en WebP (nítida y ligera)."""
    body = pdf.objs.get(objnum)
    if not body:
        return False
    raw, head = pdf.stream(body)
    if raw is None:
        return False
    try:
        if b"DCTDecode" in head:
            image = Image.open(io.BytesIO(raw)).convert("RGB")
        else:
            w = int((re.search(rb"/Width\s+(\d+)", head) or [None, 0])[1])
            h = int((re.search(rb"/Height\s+(\d+)", head) or [None, 0])[1])
            cs = (re.search(rb"/ColorSpace\s*/(\w+)", head) or [None, b"DeviceRGB"])[1]
            channels = 3 if b"RGB" in cs else (1 if b"Gray" in cs else 4)
            stride = w * channels
            if len(raw) == w * h * channels:
                pixels = raw
            else:
                pixels, prev = bytearray(), bytearray(stride)
                for row in range(h):
                    start = row * (stride + 1)
                    ftype = raw[start]
                    line = bytearray(raw[start + 1:start + 1 + stride])
                    if ftype == 1:
                        for i in range(channels, stride):
                            line[i] = (line[i] + line[i - channels]) & 0xFF
                    elif ftype == 2:
                        for i in range(stride):
                            line[i] = (line[i] + prev[i]) & 0xFF
                    elif ftype == 3:
                        for i in range(stride):
                            left = line[i - channels] if i >= channels else 0
                            line[i] = (line[i] + ((left + prev[i]) >> 1)) & 0xFF
                    elif ftype == 4:
                        for i in range(stride):
                            left = line[i - channels] if i >= channels else 0
                            up = prev[i]
                            corner = prev[i - channels] if i >= channels else 0
                            p = left + up - corner
                            pa, pb, pc = abs(p - left), abs(p - up), abs(p - corner)
                            pred = left if (pa <= pb and pa <= pc) else (up if pb <= pc else corner)
                            line[i] = (line[i] + pred) & 0xFF
                    pixels.extend(line)
                    prev = line
            mode = "RGB" if channels == 3 else ("L" if channels == 1 else "RGBA")
            image = Image.frombytes(mode, (w, h), bytes(pixels)).convert("RGB")

        if image.size != (IMAGE_SIZE, IMAGE_SIZE):
            image = image.resize((IMAGE_SIZE, IMAGE_SIZE), Image.LANCZOS)
        image = image.filter(ImageFilter.UnsharpMask(radius=2.2, percent=85, threshold=3))
        image.save(dest, "WEBP", quality=IMAGE_QUALITY, method=6)
        return True
    except Exception as exc:                                  # pragma: no cover
        print("  ! no se pudo convertir la imagen %s (%s)" % (objnum, exc))
        return False


def attach_images(pdf, items, pages):
    by_page = {}
    for it in items:
        by_page.setdefault(it["page"], []).append(it)

    fonts_cache, cmaps = None, pdf.cmaps()
    for index, (_, pnum, d) in enumerate(pages):
        pageno = index + 1
        page_items = by_page.get(pageno)
        if not page_items:
            continue
        refs = re.findall(rb"/Contents\s+(\d+)\s+0\s+R", d)
        if not refs:
            continue
        content = b""
        for ref in refs:
            raw, _ = pdf.stream(pdf.objs.get(int(ref), b""))
            if raw:
                content += raw + b"\n"
        fonts, xobjects = pdf.resources(d)

        placements = []
        for m in IMAGE_CM.finditer(content.decode("latin-1")):
            name = m.group(5)
            if name.lower().startswith("fzimg"):
                continue
            width, height = float(m.group(1)), float(m.group(2))
            placements.append((float(m.group(4)) + height, name))
        placements.sort(key=lambda p: -p[0])

        ordered = sorted(page_items, key=lambda i: i["_y"], reverse=True)
        if len(placements) != len(ordered):
            # respaldo: empareja por cercanía de la línea del nombre
            lines = page_runs(content, fonts, cmaps)
            names = [(y, t) for y, t in lines if " -" in t or t.startswith("-")]
            pairs = []
            for top, name in placements:
                above = [n for n in names if 0 <= n[0] - top < 60]
                if not above:
                    continue
                target = min(above, key=lambda n: n[0] - top)[1]
                for it in page_items:
                    if not it.get("img") and it["name"].replace("’", "'") in target.replace("’", "'"):
                        pairs.append((name, it))
                        break
            placements = pairs
            ordered = [p[1] for p in pairs]
        for (_, name), item in zip(placements, ordered):
            objnum = xobjects.get(name)
            if not objnum:
                continue
            dest = os.path.join(IMG_DIR, item["id"] + ".webp")
            if save_image(pdf, objnum, dest):
                item["img"] = "assets/perfumes/" + item["id"] + ".webp"

    # marca de agua / placeholders repetidos en varias páginas -> sin foto
    signatures = {}
    for it in items:
        if not it.get("img"):
            continue
        path = os.path.join(ROOT, it["img"].replace("/", os.sep))
        sig = hashlib.md5(read_bytes(path)).hexdigest()
        signatures.setdefault(sig, []).append(it)
    for group in signatures.values():
        if len({i["page"] for i in group}) > 1:
            for it in group:
                path = os.path.join(ROOT, it["img"].replace("/", os.sep))
                if os.path.exists(path):
                    os.remove(path)
                it.pop("img", None)


# --------------------------------------------------------------------------
# Salida
# --------------------------------------------------------------------------
def build(pdf_path):
    print("Leyendo", os.path.basename(pdf_path))
    pdf = PDF(pdf_path)
    pages = pdf.pages()
    cmaps = pdf.cmaps()

    pages_text = []
    for index, (_, _, d) in enumerate(pages):
        refs = [int(r) for r in re.findall(rb"/Contents\s+(\d+)\s+0\s+R", d)]
        content = b""
        for ref in refs:
            raw, _ = pdf.stream(pdf.objs.get(ref, b""))
            if raw:
                content += raw + b"\n"
        fonts, _ = pdf.resources(d)
        lines = page_runs(content, fonts, cmaps)
        pages_text.append((index + 1, lines))

    items = parse_items([(p, [t for _, t in lines]) for p, lines in pages_text])
    print("  %d perfumes en %d páginas" % (len(items), len(pages)))

    # Altura (y) del nombre de cada producto: se usan las líneas de nombre de la
    # página, de arriba abajo, en el mismo orden en que aparecen los productos.
    for pageno, lines in pages_text:
        name_lines = [y for y, text in lines if " -" in text or text.startswith("-")]
        page_items = [it for it in items if it["page"] == pageno]
        if len(name_lines) == len(page_items):
            for item, y in zip(page_items, name_lines):
                item["_y"] = y
        else:
            for item in page_items:
                target = (item["brand"] + " -" + item["name"]).strip()
                match = [y for y, text in lines
                         if item["name"].replace("’", "'") in text.replace("’", "'")]
                item["_y"] = match[0] if match else 0.0

    items = decorate(items)
    os.makedirs(IMG_DIR, exist_ok=True)
    for name in os.listdir(IMG_DIR):
        os.remove(os.path.join(IMG_DIR, name))

    attach_images(pdf, items, pages)
    print("  %d fotos extraídas" % sum(1 for i in items if i.get("img")))

    items.sort(key=lambda i: (i["brand"].lower(), i["sortname"]))
    brands = sorted({i["brand"] for i in items if i["brand"]}, key=str.lower)
    payload = {
        "generated": __import__("datetime").date.today().isoformat(),
        "currency": "RD$",
        "count": len(items),
        "brands": brands,
        "items": [
            {k: v for k, v in it.items() if not k.startswith("_")}
            for it in items
        ],
    }

    os.makedirs(DATA_DIR, exist_ok=True)
    with open(os.path.join(DATA_DIR, "catalogo.json"), "w", encoding="utf-8") as fh:
        json.dump(payload, fh, ensure_ascii=False, indent=1)
    with open(os.path.join(DATA_DIR, "catalogo.js"), "w", encoding="utf-8") as fh:
        fh.write("/* Generado por tools/build_catalogo.py - no editar a mano */\n")
        fh.write("window.JKN_DATA = ")
        json.dump(payload, fh, ensure_ascii=False, separators=(",", ":"))
        fh.write(";\n")

    prices = [i["price"] for i in items]
    print("  marcas: %d | precios: RD$%s - RD$%s" % (
        len(brands),
        format(min(prices), ","),
        format(max(prices), ","),
    ))
    print("Listo -> assets/data/catalogo.js")


if __name__ == "__main__":
    path = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_PDF
    if not os.path.exists(path):
        sys.exit("No encuentro el PDF: " + path)
    build(path)
