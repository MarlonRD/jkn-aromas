"""
JKN AROMAS - Genera una página por marca.

Toma index.html como plantilla y crea:

    marca/<slug>/index.html     (una por cada una de las 119 marcas)
    assets/data/marcas.js       (marca -> slug, para los enlaces)

    python tools/build_marcas.py
"""

import html
import json
import os
import re
import shutil
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INDEX = os.path.join(ROOT, "index.html")
DATA = os.path.join(ROOT, "assets", "data", "catalogo.json")
MARCAS_DIR = os.path.join(ROOT, "marca")
SITE = "https://marlonrd.github.io/jkn-aromas"


def slugify(name):
    text = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    text = text.replace("＆", "and")
    text = re.sub(r"[^a-zA-Z0-9]+", "-", text).strip("-").lower()
    return text


def entrega(marca, total, slug):
    marca_html = html.escape(marca)
    return {
        "titulo": "%s · Perfumes en JKN Aromas" % marca_html,
        "descripcion": "Catálogo de perfumes %s en JKN Aromas: %d fragancias con precios en pesos dominicanos. Consulta disponibilidad por WhatsApp." % (marca_html, total),
        "url": "%s/marca/%s/" % (SITE, slug),
        "hero": (
            '<section class="brand-hero">\n'
            '  <p class="eyebrow"><span class="eyebrow__line"></span>Marca</p>\n'
            '  <h1 class="section-title">%s</h1>\n'
            '  <p class="section-lead">%d %s disponible%s · precios en RD$</p>\n'
            '  <a class="btn btn--ghost" href="../../index.html#marcas">Ver todas las marcas</a>\n'
            "</section>\n\n" % (marca_html, total, "perfume" if total == 1 else "perfumes", "" if total == 1 else "s")
        ),
    }


def reemplazar_head(head, datos):
    head = re.sub(r"<title>.*?</title>", "<title>%s</title>" % datos["titulo"], head, flags=re.S)
    head = re.sub(r'<meta name="description" content="[^"]*">',
                  '<meta name="description" content="%s">' % datos["descripcion"], head)
    head = re.sub(r'<link rel="canonical" href="[^"]*">',
                  '<link rel="canonical" href="%s">' % datos["url"], head)
    head = re.sub(r'<meta property="og:title" content="[^"]*">',
                  '<meta property="og:title" content="%s">' % datos["titulo"], head)
    head = re.sub(r'<meta property="og:description" content="[^"]*">',
                  '<meta property="og:description" content="%s">' % datos["descripcion"], head)
    head = re.sub(r'<meta property="og:url" content="[^"]*">',
                  '<meta property="og:url" content="%s">' % datos["url"], head)
    return head


def prefijar(texto):
    """Convierte las rutas relativas para una página dentro de /marca/<slug>/."""
    texto = texto.replace('src="assets/', 'src="../../assets/')
    texto = texto.replace('href="assets/', 'href="../../assets/')
    texto = texto.replace('src="assets\\', 'src="../../assets\\')
    texto = texto.replace('href="index.html', 'href="../../index.html')
    texto = texto.replace('href="contacto.html', 'href="../../contacto.html')
    texto = texto.replace('href="#inicio"', 'href="../../index.html"')
    return texto


def bloque(texto, nombre):
    patron = r"<!--#%s-->(.*?)<!--/#%s-->" % (nombre, nombre)
    encontrado = re.search(patron, texto, flags=re.S)
    return encontrado.group(1) if encontrado else ""


def borrar(ruta):
    """Borra una carpeta aunque OneDrive/Windows deje algún archivo bloqueado."""
    try:
        shutil.rmtree(ruta)
    except PermissionError:
        for base, carpetas, archivos in os.walk(ruta, topdown=False):
            for nombre in archivos:
                try:
                    os.remove(os.path.join(base, nombre))
                except OSError:
                    pass
            for nombre in carpetas:
                try:
                    os.rmdir(os.path.join(base, nombre))
                except OSError:
                    pass
        try:
            os.rmdir(ruta)
        except OSError:
            pass


def main():
    plantilla = open(INDEX, encoding="utf-8").read()
    datos = json.load(open(DATA, encoding="utf-8"))
    items = datos["items"]

    por_marca = {}
    for item in items:
        if item.get("brand"):
            por_marca.setdefault(item["brand"], []).append(item)

    head_original = plantilla.split("<body", 1)[0]
    cuerpo = "<body" + plantilla.split("<body", 1)[1]

    header = re.search(r"(<!-- ============ HEADER ============ -->.*?</header>)", cuerpo, flags=re.S)
    header = header.group(1) if header else ""

    catalogo = bloque(plantilla, "CATALOGO")
    marcas_bloque = bloque(plantilla, "MARCAS")

    # el catálogo pierde su encabezado: lo reemplaza el hero de la marca
    catalogo = re.sub(r'\s*<div class="section-head">.*?</div>\s*\n', "\n", catalogo, count=1, flags=re.S)

    # pie + botones + modales: todo lo que va después de </main> en la plantilla
    cola = cuerpo.split("</main>", 1)[1]

    if os.path.isdir(MARCAS_DIR):
        borrar(MARCAS_DIR)

    mapa = {}
    generadas = 0
    for marca in sorted(por_marca, key=str.lower):
        slug = slugify(marca)
        if not slug:
            continue
        mapa[marca] = slug
        destino = os.path.join(MARCAS_DIR, slug)
        os.makedirs(destino, exist_ok=True)

        info = entrega(marca, len(por_marca[marca]), slug)

        head = reemplazar_head(head_original, info)
        head = prefijar(head)

        pagina = (
            head
            + '<body data-page="marca" data-brand="' + html.escape(marca, quote=True) + '">\n\n'
            + prefijar(header) + "\n\n"
            + "<main>\n\n"
            + info["hero"]
            + '<!--#CATALOGO-->\n'
            + prefijar(catalogo)
            + "\n<!--/#CATALOGO-->\n\n"
            + '<!--#MARCAS-->\n'
            + prefijar(marcas_bloque)
            + "\n<!--/#MARCAS-->\n\n"
            + "</main>\n"
            + prefijar(cola)
        )
        with open(os.path.join(destino, "index.html"), "w", encoding="utf-8", newline="\n") as fh:
            fh.write(pagina)
        generadas += 1

    # mapa marca -> slug para los enlaces del sitio
    salida = os.path.join(ROOT, "assets", "data", "marcas.js")
    with open(salida, "w", encoding="utf-8", newline="\n") as fh:
        fh.write("/* Generado por tools/build_marcas.py - no editar a mano */\n")
        fh.write("window.JKN_MARCAS = ")
        json.dump(mapa, fh, ensure_ascii=False, separators=(",", ":"))
        fh.write(";\n")

    # sitemap con todas las páginas
    lineas = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        "  <url><loc>%s/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>" % SITE,
        "  <url><loc>%s/contacto.html</loc><changefreq>monthly</changefreq><priority>0.6</priority></url>" % SITE,
    ]
    for marca in sorted(mapa, key=str.lower):
        lineas.append("  <url><loc>%s/marca/%s/</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>"
                      % (SITE, mapa[marca]))
    lineas.append("</urlset>")
    with open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8", newline="\n") as fh:
        fh.write("\n".join(lineas) + "\n")

    print("Páginas de marca generadas:", generadas)
    print("Mapa de marcas ->", salida)
    ejemplo = sorted(mapa.items())[0]
    print("Ejemplo: marca/%s/  (%s)" % (ejemplo[1], ejemplo[0]))


if __name__ == "__main__":
    main()
