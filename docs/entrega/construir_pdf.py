"""Arma los 3 PDF de la entrega a partir de los Markdown de docs/.

    python3 docs/entrega/construir_pdf.py

Requisitos: Python 3 con `markdown` y `Pillow`, y Google Chrome instalado.
Si encuentra `puppeteer-core` (por ejemplo, en la caché de npx que deja
`npx @mermaid-js/mermaid-cli`), lo usa para poner número de página; si no,
imprime con Chrome sin numeración.

Los Markdown no se modifican: el script trabaja sobre copias en memoria y
adapta lo que solo tiene sentido dentro del repositorio (enlaces a archivos,
referencias a PROYECTO.md y CONTRATOS.md, numeración de secciones).
"""

import glob
import html
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

import markdown
from PIL import Image

AQUI = Path(__file__).resolve().parent
DOCS = AQUI.parent
RAIZ = DOCS.parent
CONSTRUCCION = AQUI / ".construccion"
SALIDA = AQUI / "pdf"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

PROYECTO = "AgendaKit"
CURSO = "Desarrollo Basado en Modelos (ITIS 600) · BUAP"
FECHA = "Noviembre de 2026"
# Agrega aquí los nombres del equipo para que aparezcan en la portada.
AUTORES: list[str] = []

DOCUMENTOS = [
    {
        "archivo": "AgendaKit-1-Analisis-y-modelado.pdf",
        "numero": 1,
        "titulo": "Análisis y modelado conceptual",
        "resumen": "CIM, modelo de dominio, modelo de tareas y el DSL (metamodelo, restricciones, sintaxis y semántica).",
        "capitulos": ["01-cim.md", "02-dominio.md", "03-tareas.md", "04-dsl.md"],
    },
    {
        "archivo": "AgendaKit-2-Transformaciones-e-interprete.pdf",
        "numero": 2,
        "titulo": "Transformaciones, intérprete e interacción",
        "resumen": "PIM de la interfaz, transformación M2M a PSM Web y Móvil, intérprete y render, y modelo de interacción y estados.",
        "capitulos": [
            "05-pim.md", "06-transformaciones.md", "07-interprete.md", "08-interaccion.md",
            "entrega/anexos/anexo-a-arquitectura.md", "entrega/anexos/anexo-b-bocetos.md", "CONTRATOS.md",
        ],
    },
    {
        "archivo": "AgendaKit-3-Validacion-y-conclusiones.pdf",
        "numero": 3,
        "titulo": "Trazabilidad, validación y conclusiones",
        "resumen": "Matriz de trazabilidad, resultados de las pruebas, validación (accesibilidad, consistencia, rendimiento) y conclusiones.",
        "capitulos": ["09-trazabilidad.md", "10-validacion.md", "11-conclusiones.md"],
    },
]

NOMBRES_CAPITULO = {
    1: "CIM", 2: "Modelo de dominio", 3: "Modelo de tareas", 4: "El DSL", 5: "PIM de interfaz",
    6: "Transformación M2M", 7: "Intérprete y render", 8: "Interacción y estados",
    9: "Trazabilidad", 10: "Validación", 11: "Conclusiones",
}
DOCUMENTO_DE_CAPITULO = {1: 1, 2: 1, 3: 1, 4: 1, 5: 2, 6: 2, 7: 2, 8: 2, 9: 3, 10: 3, 11: 3}

# Capítulos cuyo Markdown numera sus secciones desde 1 ("## 1. Alcance"):
# en el PDF pasan a la numeración global ("## 1.1 Alcance").
RENUMERAR = {1, 2, 3, 4, 9}

# PROYECTO.md era el plan del proyecto; no se entrega. Sus secciones se
# trasladan al capítulo o anexo donde quedó ese contenido.
SECCIONES_PROYECTO = {
    "0": "§1.1", "0 a §1": "capítulos 1.1 a 1.5",
    "1": "capítulo 1", "1.1": "§1.2", "1.2": "§1.3", "1.3": "§1.4", "1.4": "§1.5",
    "2": "capítulo 2", "2.1": "§2.4",
    "3": "capítulo 3",
    "4": "capítulo 4", "4.1": "§4.1", "4.2": "§4.2", "4.3": "§4.3", "4.4": "§4.5",
    "5": "capítulo 5", "5.1": "§5.2", "5.2": "§5.3",
    "6": "capítulo 6", "6.1": "§6.2", "6.2": "§6.4", "6.3": "§6.1",
    "7": "capítulo 7",
    "8": "capítulo 8", "8.1": "§8.1", "8.2": "§8.2", "8.3": "§8.3",
    "9": "capítulo 9",
    "10": "capítulo 10", "10.1": "§9.3", "10.2": "capítulo 10",
    "11": "Anexo A", "11.1": "§A.2", "11.2": "§A.3", "11.3": "§A.4", "11.4": "§A.5",
}

# Imágenes demasiado altas para una página: se cortan en partes.
CORTAR = {"diagramas/bocetos/web-1440.png"}

# Medidas útiles de la página A4 (mm), descontando márgenes y pie.
VERTICAL = (174, 215)
HORIZONTAL = (259, 160)
PX_A_MM = 0.2646


def proteger(texto):
    """Marca una referencia ya resuelta para que la renumeración no la toque."""
    return texto.replace("§", "\u0000")


def capitulo_de_archivo(nombre):
    m = re.match(r"(?:docs/)?(\d\d)-[\w-]+\.md$", nombre)
    return int(m.group(1)) if m else None


def resolver_referencias(texto):
    # [texto](destino) que no son imágenes: en papel solo queda el texto.
    def enlace(m):
        etiqueta, destino = m.group(1), m.group(2)
        if destino.startswith("http"):
            return m.group(0)
        return etiqueta

    texto = re.sub(r"(?<!!)\[([^\]]+)\]\(([^)]+)\)", enlace, texto)

    # PROYECTO.md §X
    def proyecto(m):
        clave = m.group(2).rstrip(".")
        if clave not in SECCIONES_PROYECTO:
            raise ValueError(f"Sección de PROYECTO.md sin traducir: §{clave}")
        destino = SECCIONES_PROYECTO[clave]
        if not destino.startswith("§"):
            destino = "el " + destino
        return proteger(destino) + ("." if m.group(2).endswith(".") else "")

    texto = re.sub(r"`?(docs/)?PROYECTO\.md`? §(0 a §1|\d+(?:\.\d+)?\.?)", proyecto, texto)
    texto = re.sub(r"`?(docs/)?PROYECTO\.md`? (RD-\d+)", r"\2", texto)

    # CONTRATOS.md (Cn)
    texto = re.sub(r"`?(docs/)?CONTRATOS\.md`? \((C\d) y (C\d)\)", r"el Anexo C (\2 y \3)", texto)
    texto = re.sub(r"`?(docs/)?CONTRATOS\.md`? (C\d)", r"Anexo C, \2", texto)
    texto = re.sub(r"`?(docs/)?CONTRATOS\.md`?", "el Anexo C", texto)

    # docs/NN-nombre.md §X  →  §X (la numeración de los PDF es global)
    def archivo_con_seccion(m):
        return proteger(m.group(3))

    texto = re.sub(r"`?(docs/)?(\d\d-[\w-]+\.md)`? (§\d+(?:\.\d+)*)", archivo_con_seccion, texto)

    def archivo(m):
        n = capitulo_de_archivo(m.group(2))
        doc = DOCUMENTO_DE_CAPITULO[n]
        return f"el capítulo {n} ({NOMBRES_CAPITULO[n]}, documento {doc})"

    texto = re.sub(r"`?(docs/)?(\d\d-[\w-]+\.md)`?", archivo, texto)
    texto = re.sub(r"\b([Dd]e|[Aa]) el (capítulo|Anexo|capítulos)", lambda m: ("del " if m.group(1).lower() == "de" else "al ") + m.group(2), texto)
    texto = re.sub(r"\b(el|del|al|los) el ", r"\1 ", texto)
    return texto


def renumerar(texto, n):
    """'## 2. X' → '## n.2 X', '### 2.1 X' → '### n.2.1 X' y '§2.1' → '§n.2.1'."""
    texto = re.sub(r"^# 0?\d+ · ", f"# {n}. ", texto, count=1, flags=re.M)
    texto = re.sub(r"^## (\d+)\. ", lambda m: f"## {n}.{m.group(1)} ", texto, flags=re.M)
    texto = re.sub(r"^### (\d+)\.(\d+) ", lambda m: f"### {n}.{m.group(1)}.{m.group(2)} ", texto, flags=re.M)
    texto = re.sub(r"§(\d+(?:\.\d+)*)", lambda m: f"§{n}.{m.group(1)}", texto)
    return texto


def limpiar_encabezado(texto, nombre):
    """Quita del bloque inicial lo que remite a PROYECTO.md o a la organización del equipo."""
    lineas = texto.split("\n")
    for i, linea in enumerate(lineas[:6]):
        if not linea.startswith("> "):
            continue
        nueva = linea
        nueva = re.sub(r"Amplía `(docs/)?PROYECTO\.md` §[^.]*\.\s*", "", nueva)
        nueva = re.sub(r"Si algo aquí difiere de `PROYECTO\.md`, manda `PROYECTO\.md`(; ([^.]*))?\.",
                       lambda m: (m.group(2)[0].upper() + m.group(2)[1:] + ".") if m.group(2) else "", nueva)
        nueva = re.sub(r"Completa `docs/PROYECTO\.md` §9 con las rutas reales de cada archivo y los resultados "
                       r"de las pruebas \(`PROYECTO\.md` §10\.1\)\.",
                       "Relaciona cada requisito con las rutas reales de cada archivo y con los resultados de las pruebas.",
                       nueva)
        nueva = re.sub(r"Cierra la checklist de entrega de `PROYECTO\.md` §13 \([^)]*\)\.\s*", "", nueva)
        nueva = nueva.rstrip()
        lineas[i] = "" if nueva == ">" else nueva
        break
    texto = "\n".join(lineas)
    if nombre == "CONTRATOS.md":
        texto = texto.replace("# Contratos entre Dev A y Dev B", "# Anexo C. Contratos entre módulos", 1)
        texto = re.sub(r"\*\*Regla:\*\*[^\n]*\n", "", texto)
        texto = re.sub(r"^## (C\d) — ", r"## C.\1 ", texto, flags=re.M)
    return texto


def cortar_imagen(ruta_rel):
    ruta = DOCS / ruta_rel
    img = Image.open(ruta).convert("RGB")
    ancho, alto = img.size
    alto_max = int(ancho * 1.25)
    gris = img.convert("L")
    partes, y = [], 0
    while y < alto:
        fin = min(alto, y + alto_max)
        if fin < alto:
            # Cortar en la fila más clara cerca del límite, para no partir un elemento.
            mejor, mejor_valor = fin, -1
            for fila in range(fin - int(alto_max * 0.25), fin):
                valor = sum(gris.crop((0, fila, ancho, fila + 1)).getdata())
                if valor > mejor_valor:
                    mejor, mejor_valor = fila, valor
            fin = mejor
        destino = CONSTRUCCION / f"{ruta.stem}-parte{len(partes) + 1}.png"
        img.crop((0, y, ancho, fin)).save(destino)
        partes.append(destino)
        y = fin
    return partes


def medidas(ruta):
    if ruta.suffix == ".svg":
        cabecera = ruta.read_text(encoding="utf-8")[:3000]
        m = re.search(r'viewBox="([\d.\-]+)[ ,]+([\d.\-]+)[ ,]+([\d.]+)[ ,]+([\d.]+)"', cabecera)
        return float(m.group(3)), float(m.group(4))
    with Image.open(ruta) as img:
        w, h = img.size
    return w / 2, h / 2  # las capturas están a doble densidad


def figura(ruta, alt, numero):
    w, h = medidas(ruta)
    escala_v = min(VERTICAL[0] / (w * PX_A_MM), VERTICAL[1] / (h * PX_A_MM))
    escala_h = min(HORIZONTAL[0] / (w * PX_A_MM), HORIZONTAL[1] / (h * PX_A_MM))
    horizontal = escala_h > escala_v * 1.15 and escala_v < 0.6
    escala = min(escala_h if horizontal else escala_v, 0.7 if ruta.suffix == ".svg" else 0.85)
    ancho_mm = w * PX_A_MM * escala
    clase = "figura horizontal" if horizontal else "figura"
    return (
        f'<figure class="{clase}"><img src="{ruta.as_uri()}" alt="{html.escape(alt)}" '
        f'style="width:{ancho_mm:.1f}mm"><figcaption>Figura {numero}. {html.escape(alt)}</figcaption></figure>'
    )


def preparar_capitulo(nombre, contador):
    ruta = DOCS / nombre
    texto = ruta.read_text(encoding="utf-8")
    texto = limpiar_encabezado(texto, Path(nombre).name)
    texto = resolver_referencias(texto)
    n = capitulo_de_archivo(Path(nombre).name)
    if n in RENUMERAR:
        texto = renumerar(texto, n)
    texto = texto.replace("\u0000", "§")

    # Rutas de imagen relativas al Markdown → absolutas
    base = ruta.parent if not nombre.startswith("entrega/") else DOCS

    def imagen_sola(m):
        alt, destino = m.group(1), m.group(2)
        destino_rel = os.path.relpath((base / destino).resolve(), DOCS)
        if destino_rel in CORTAR:
            partes = cortar_imagen(destino_rel)
            bloques = []
            for i, parte in enumerate(partes, 1):
                contador[0] += 1
                bloques.append(figura(parte, f"{alt} (parte {i} de {len(partes)})", contador[0]))
            return "\n\n".join(bloques)
        contador[0] += 1
        return figura((DOCS / destino_rel).resolve(), alt, contador[0])

    texto = re.sub(r"^!\[([^\]]*)\]\(([^)]+)\)\s*$", imagen_sola, texto, flags=re.M)
    texto = re.sub(
        r"!\[([^\]]*)\]\(([^)]+)\)",
        lambda m: f'<img class="en-tabla" src="{(base / m.group(2)).resolve().as_uri()}" alt="{html.escape(m.group(1))}">',
        texto,
    )
    # La línea "*Fuente: ...*" que sigue a una figura va como nota pequeña.
    def codigo(t):
        return re.sub(r"`([^`]+)`", lambda m: f"<code>{html.escape(m.group(1))}</code>", t)

    texto = re.sub(
        r"</figcaption></figure>\s*\n\s*\*Fuente: (.*)\*[ \t]*$",
        lambda m: f'</figcaption><p class="fuente">Fuente: {codigo(m.group(1))}</p></figure>',
        texto, flags=re.M,
    )
    texto = re.sub(r"^\*Fuente: (.*)\*\s*$", lambda m: f'<p class="fuente">Fuente: {codigo(m.group(1))}</p>', texto, flags=re.M)
    return texto


def a_html(texto_md):
    cuerpo = markdown.markdown(
        texto_md,
        extensions=["tables", "fenced_code", "sane_lists", "md_in_html", "toc"],
        extension_configs={"toc": {"permalink": False}},
    )
    return cuerpo


def indice(cuerpo):
    entradas = re.findall(r'<h([12]) id="([^"]+)">(.*?)</h\1>', cuerpo)
    items = []
    for nivel, ident, titulo in entradas:
        limpio = re.sub(r"<[^>]+>", "", titulo)
        items.append(f'<li class="nivel{nivel}"><a href="#{ident}">{limpio}</a></li>')
    return '<nav class="indice"><h2 class="sin-indice">Contenido</h2><ul>' + "".join(items) + "</ul></nav>"


def portada(doc):
    autores = "".join(f"<div>{html.escape(a)}</div>" for a in AUTORES)
    bloque_autores = f'<div class="autores">{autores}</div>' if AUTORES else ""
    otros = "".join(
        f'<li{" class=actual" if d["numero"] == doc["numero"] else ""}>Documento {d["numero"]}: {d["titulo"]}</li>'
        for d in DOCUMENTOS
    )
    return f"""
<section class="portada">
  <div class="curso">Proyecto final · {CURSO}</div>
  <h1 class="sin-indice">{PROYECTO}</h1>
  <div class="subtitulo">Generador de páginas de citas basado en modelos</div>
  <div class="documento">Documento {doc['numero']} de {len(DOCUMENTOS)}</div>
  <div class="titulo-doc">{doc['titulo']}</div>
  <p class="resumen">{doc['resumen']}</p>
  {bloque_autores}
  <div class="conjunto"><div>La documentación se entrega en tres documentos con numeración común de capítulos (1 a 11) y anexos (A a C):</div><ul>{otros}</ul></div>
  <div class="fecha">{FECHA}</div>
</section>"""


CSS = """
@page { size: A4; margin: 18mm 18mm 20mm 18mm; }
@page horizontal { size: A4 landscape; margin: 15mm 18mm 18mm 18mm; }
@page portada { margin: 0; }
html { font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; font-size: 10pt; color: #1F2937; line-height: 1.45; }
body { margin: 0; }
h1, h2, h3, h4 { color: #0F172A; line-height: 1.25; break-after: avoid; }
h1 { font-size: 21pt; margin: 0 0 6mm; padding-bottom: 3mm; border-bottom: 2px solid #0369A1; break-before: page; }
h2 { font-size: 14pt; margin: 8mm 0 3mm; color: #0C4A6E; }
h3 { font-size: 11.5pt; margin: 6mm 0 2mm; }
h4 { font-size: 10.5pt; margin: 5mm 0 2mm; }
p, li { orphans: 3; widows: 3; }
a { color: inherit; text-decoration: none; }
code { font-family: Menlo, Consolas, monospace; font-size: 8.4pt; background: #F1F5F9; padding: 0.3mm 0.8mm; border-radius: 1mm; overflow-wrap: anywhere; }
pre { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 2mm; padding: 3mm; white-space: pre-wrap; overflow-wrap: anywhere; font-size: 8pt; line-height: 1.35; break-inside: avoid; }
pre code { background: none; padding: 0; font-size: inherit; }
blockquote { margin: 3mm 0; padding: 2mm 4mm; border-left: 3px solid #0369A1; background: #F0F9FF; color: #0C4A6E; }
blockquote p { margin: 1mm 0; }
table { border-collapse: collapse; width: 100%; margin: 3mm 0 4mm; font-size: 8.4pt; line-height: 1.35; }
thead { display: table-header-group; }
tr { break-inside: avoid; }
th, td { border: 1px solid #CBD5E1; padding: 1.4mm 1.8mm; vertical-align: top; text-align: left; }
th { background: #E2E8F0; color: #0F172A; }
tr:nth-child(even) td { background: #F8FAFC; }
td code, th code { font-size: 7.6pt; }
img.en-tabla { max-width: 100%; max-height: 80mm; display: block; margin: 0 auto; border: 1px solid #E2E8F0; }
figure { margin: 4mm 0 2mm; text-align: center; break-inside: avoid; }
figure img { max-width: 100%; max-height: 215mm; }
figure.horizontal { page: horizontal; break-before: page; break-after: page; margin: 0; }
figure.horizontal img { max-height: 160mm; }
figcaption { font-size: 8.6pt; color: #475569; margin-top: 2mm; font-style: italic; }
p.fuente { font-size: 7.8pt; color: #64748B; text-align: center; margin: 1mm 0 4mm; }
hr { border: none; border-top: 1px solid #E2E8F0; margin: 5mm 0; }
.portada { page: portada; height: 297mm; box-sizing: border-box; padding: 38mm 24mm 22mm; display: flex; flex-direction: column;
  background: linear-gradient(180deg, #0C4A6E 0, #0C4A6E 112mm, #fff 112mm); }
.portada .curso { color: #BAE6FD; font-size: 10.5pt; letter-spacing: 0.3px; }
.portada h1 { color: #fff; border: none; font-size: 40pt; margin: 6mm 0 2mm; padding: 0; break-before: avoid; }
.portada .subtitulo { color: #E0F2FE; font-size: 14pt; }
.portada .documento { margin-top: 48mm; color: #0369A1; font-weight: bold; text-transform: uppercase; letter-spacing: 1px; font-size: 10pt; }
.portada .titulo-doc { font-size: 24pt; font-weight: bold; color: #0F172A; margin-top: 2mm; }
.portada .resumen { font-size: 11pt; color: #334155; max-width: 140mm; }
.portada .autores { margin-top: 8mm; font-size: 11pt; }
.portada .conjunto { margin-top: auto; font-size: 9pt; color: #475569; border-top: 1px solid #CBD5E1; padding-top: 4mm; }
.portada .conjunto ul { margin: 2mm 0 0; padding-left: 5mm; }
.portada .conjunto li.actual { font-weight: bold; color: #0F172A; }
.portada .fecha { margin-top: 5mm; font-size: 10pt; color: #0F172A; }
.indice { break-before: page; }
.indice h2 { font-size: 16pt; margin-top: 0; }
.indice ul { list-style: none; padding: 0; }
.indice li.nivel1 { font-weight: bold; margin-top: 3mm; font-size: 10.5pt; }
.indice li.nivel2 { margin-left: 6mm; font-size: 9.5pt; }
"""


def documento_html(doc):
    contador = [0]
    partes = [preparar_capitulo(c, contador) for c in doc["capitulos"]]
    cuerpo = a_html("\n\n".join(partes))
    return f"""<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>{PROYECTO} · Documento {doc['numero']}: {doc['titulo']}</title>
<style>{CSS}</style></head>
<body>{portada(doc)}{indice(cuerpo)}{cuerpo}</body></html>"""


def buscar_puppeteer():
    candidatos = sorted(glob.glob(os.path.expanduser("~/.npm/_npx/*/node_modules/puppeteer-core")))
    return candidatos[-1] if candidatos else None


def imprimir(html_ruta, pdf_ruta, doc):
    puppeteer = buscar_puppeteer()
    if puppeteer and shutil.which("node"):
        pie = (
            '<div style="font-family:Helvetica,Arial,sans-serif;font-size:7.5pt;color:#64748B;width:100%;'
            'padding:0 18mm;display:flex;justify-content:space-between;">'
            f'<span>{PROYECTO} · Documento {doc["numero"]}: {html.escape(doc["titulo"])}</span>'
            '<span>Página <span class="pageNumber"></span> de <span class="totalPages"></span></span></div>'
        )
        script = f"""
const puppeteer = require({json.dumps(puppeteer)});
(async () => {{
  const navegador = await puppeteer.launch({{ executablePath: {json.dumps(CHROME)}, args: ['--allow-file-access-from-files'] }});
  const pagina = await navegador.newPage();
  await pagina.goto({json.dumps(html_ruta.as_uri())}, {{ waitUntil: 'networkidle0' }});
  await pagina.pdf({{
    path: {json.dumps(str(pdf_ruta))}, format: 'A4', printBackground: true, preferCSSPageSize: true,
    displayHeaderFooter: true, headerTemplate: '<div></div>', footerTemplate: {json.dumps(pie)},
  }});
  await navegador.close();
}})().catch((e) => {{ console.error(e); process.exit(1); }});
"""
        guion = CONSTRUCCION / "imprimir.cjs"
        guion.write_text(script, encoding="utf-8")
        subprocess.run(["node", str(guion)], check=True)
    else:
        print("Aviso: no se encontró puppeteer-core; el PDF sale sin número de página.", file=sys.stderr)
        subprocess.run(
            [CHROME, "--headless", "--disable-gpu", "--allow-file-access-from-files", "--no-pdf-header-footer",
             f"--print-to-pdf={pdf_ruta}", html_ruta.as_uri()],
            check=True, capture_output=True,
        )


def revisar(html_texto, nombre):
    """Avisa de restos que no deberían llegar al PDF."""
    texto = re.sub(r"<[^>]+>", " ", html_texto)
    for patron in [r"PROYECTO\.md", r"CONTRATOS\.md", r"\b\d\d-[\w-]+\.md", r"por llenar", r"\(pendiente\)"]:
        for m in re.finditer(patron, texto):
            contexto = texto[max(0, m.start() - 60): m.end() + 40].replace("\n", " ")
            print(f"  [{nombre}] revisar «{patron}»: …{contexto}…")


def main():
    CONSTRUCCION.mkdir(exist_ok=True)
    SALIDA.mkdir(exist_ok=True)
    for doc in DOCUMENTOS:
        contenido = documento_html(doc)
        html_ruta = CONSTRUCCION / doc["archivo"].replace(".pdf", ".html")
        html_ruta.write_text(contenido, encoding="utf-8")
        revisar(contenido, doc["archivo"])
        pdf_ruta = SALIDA / doc["archivo"]
        imprimir(html_ruta, pdf_ruta, doc)
        print("escrito", pdf_ruta.relative_to(RAIZ))


if __name__ == "__main__":
    main()
