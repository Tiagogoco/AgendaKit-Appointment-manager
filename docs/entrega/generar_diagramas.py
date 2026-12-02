"""Genera los diagramas SVG que no se dibujan con Mermaid.

- Árboles de tareas T1, T2 y T3 en notación CTT (ConcurTaskTrees): íconos por
  categoría de tarea y operadores temporales sobre la línea que une a las
  subtareas hermanas, como los dibuja CTTE.
- Mapa de las reglas R1–R12 de la transformación PIM → PSM Web / PSM Móvil.

Uso:  python3 docs/entrega/generar_diagramas.py
Salida: docs/diagramas/t{1,2,3}-*-ctt.svg y docs/diagramas/transformacion-psm.svg
"""

from pathlib import Path
from xml.sax.saxutils import escape

DIAGRAMAS = Path(__file__).resolve().parent.parent / "diagramas"
FUENTE = "Helvetica, Arial, sans-serif"

# ---------------------------------------------------------------------------
# Árboles CTT
# ---------------------------------------------------------------------------

ABSTRACTA, INTERACCION, SISTEMA = "abstracta", "interaccion", "sistema"


def t(nombre, categoria, op=None, hijos=(), opcional=False, iterativa=False):
    """Una tarea. `op` es el operador que la une con su hermana anterior."""
    return {
        "nombre": nombre, "categoria": categoria, "op": op, "hijos": list(hijos),
        "opcional": opcional, "iterativa": iterativa,
    }


T1 = t("Reservar cita", ABSTRACTA, hijos=[
    t("Elegir servicio", ABSTRACTA, hijos=[
        t("Consultar lista", INTERACCION),
        t("Seleccionar servicio", INTERACCION, ">>"),
    ]),
    t("Elegir empleado", ABSTRACTA, ">>", opcional=True, hijos=[
        t("Seleccionar empleado", INTERACCION),
        t("Cualquiera disponible", INTERACCION, "[]"),
    ]),
    t("Elegir fecha y hora", ABSTRACTA, ">>", hijos=[
        t("Seleccionar fecha", INTERACCION),
        t("Consultar horarios", SISTEMA, ">>"),
        t("Seleccionar hora", INTERACCION, ">>"),
    ]),
    t("Capturar datos", ABSTRACTA, ">>", hijos=[
        t("Capturar nombre", INTERACCION),
        t("Capturar teléfono", INTERACCION, ">>"),
        t("Capturar correo", INTERACCION, ">>", opcional=True),
    ]),
    t("Revisar resumen", INTERACCION, ">>"),
    t("Confirmar", ABSTRACTA, ">>", hijos=[
        t("Validar disponibilidad", SISTEMA),
        t("Registrar cita", SISTEMA, ">>"),
        t("Mostrar confirmación", SISTEMA, ">>"),
    ]),
])

T2 = t("Gestionar citas", ABSTRACTA, hijos=[
    t("Iniciar sesión", INTERACCION),
    t("Elegir vista", ABSTRACTA, ">>", hijos=[
        t("Ver día", INTERACCION),
        t("Ver semana", INTERACCION, "[]"),
    ]),
    t("Atender cita", ABSTRACTA, ">>", iterativa=True, hijos=[
        t("Seleccionar cita", INTERACCION),
        t("Elegir acción", ABSTRACTA, ">>", hijos=[
            t("Confirmar", INTERACCION),
            t("Cancelar", INTERACCION, "[]"),
            t("Completar", INTERACCION, "[]"),
        ]),
    ]),
])

T3 = t("Configurar negocio", ABSTRACTA, hijos=[
    t("Abrir editor", INTERACCION),
    t("Editar elemento", ABSTRACTA, ">>", iterativa=True, hijos=[
        t("Servicios", INTERACCION),
        t("Empleados", INTERACCION, "[]"),
        t("Horario", INTERACCION, "[]"),
        t("Reglas", INTERACCION, "[]"),
        t("Presentación", INTERACCION, "[]"),
    ]),
    t("Validar modelo", SISTEMA, ">>"),
    t("Revisar vista previa", ABSTRACTA, ">>", hijos=[
        t("Ver vista Web", INTERACCION),
        t("Ver vista Móvil", INTERACCION, "[]"),
    ]),
    t("Publicar", INTERACCION, ">>"),
])

ANCHO_NODO = 92      # ancho reservado para cada hoja
SEP = 26              # separación horizontal entre hermanas (ahí va el operador)
ALTO_NIVEL = 140      # distancia vertical entre niveles
ICONO = 34            # tamaño del ícono


def etiqueta(tarea):
    nombre = tarea["nombre"]
    if tarea["iterativa"]:
        nombre += " *"
    if tarea["opcional"]:
        nombre = f"[{nombre}]"
    return nombre


def partir(texto, max_car=11):
    palabras, lineas, actual = texto.split(), [], ""
    for p in palabras:
        if actual and len(actual) + 1 + len(p) > max_car:
            lineas.append(actual)
            actual = p
        else:
            actual = f"{actual} {p}".strip()
    lineas.append(actual)
    return lineas


def medir(tarea):
    if not tarea["hijos"]:
        tarea["ancho"] = ANCHO_NODO
    else:
        for h in tarea["hijos"]:
            medir(h)
        suma = sum(h["ancho"] for h in tarea["hijos"]) + SEP * (len(tarea["hijos"]) - 1)
        tarea["ancho"] = max(ANCHO_NODO, suma)
    return tarea["ancho"]


def ubicar(tarea, x0, nivel):
    tarea["y"] = 30 + nivel * ALTO_NIVEL
    if not tarea["hijos"]:
        tarea["x"] = x0 + tarea["ancho"] / 2
        return
    suma = sum(h["ancho"] for h in tarea["hijos"]) + SEP * (len(tarea["hijos"]) - 1)
    x = x0 + (tarea["ancho"] - suma) / 2
    for h in tarea["hijos"]:
        ubicar(h, x, nivel + 1)
        x += h["ancho"] + SEP
    tarea["x"] = (tarea["hijos"][0]["x"] + tarea["hijos"][-1]["x"]) / 2


def profundidad(tarea):
    return 1 + max((profundidad(h) for h in tarea["hijos"]), default=0)


def icono(categoria, cx, cy):
    s = ICONO
    x, y = cx - s / 2, cy - s / 2
    if categoria == ABSTRACTA:
        # Nube: tarea abstracta
        return (
            f'<g fill="#F3F4F6" stroke="#4B5563" stroke-width="1.6">'
            f'<circle cx="{cx-9}" cy="{cy+3}" r="8"/><circle cx="{cx+9}" cy="{cy+3}" r="8"/>'
            f'<circle cx="{cx-2}" cy="{cy-5}" r="10"/>'
            f'<rect x="{cx-12}" y="{cy+1}" width="24" height="10" stroke="none"/>'
            f'<path d="M{cx-17} {cy+11} H{cx+17}" />'
            f'</g>'
        )
    pantalla = (
        f'<rect x="{x+3}" y="{y+4}" width="{s-6}" height="{s-14}" rx="2" fill="#fff" stroke="{{c}}" stroke-width="1.6"/>'
        f'<path d="M{cx} {y+s-10} V{y+s-5} M{cx-7} {y+s-4} H{cx+7}" stroke="{{c}}" stroke-width="1.6"/>'
    )
    if categoria == INTERACCION:
        # Pantalla + persona: el usuario interactúa con el sistema
        c = "#0369A1"
        return (
            f'<g>{pantalla.format(c=c)}'
            f'<circle cx="{cx}" cy="{cy-6}" r="3.6" fill="{c}"/>'
            f'<path d="M{cx-6.5} {cy+4} Q{cx} {cy-5} {cx+6.5} {cy+4} Z" fill="{c}"/></g>'
        )
    # Pantalla + engrane: la realiza el sistema
    c = "#B45309"
    return (
        f'<g>{pantalla.format(c=c)}'
        f'<circle cx="{cx}" cy="{cy-2}" r="5.5" fill="none" stroke="{c}" stroke-width="2.4" stroke-dasharray="2.6 1.7"/>'
        f'<circle cx="{cx}" cy="{cy-2}" r="2" fill="{c}"/></g>'
    )


def dibujar_tarea(tarea, partes):
    cx, cy = tarea["x"], tarea["y"] + ICONO / 2
    if tarea["hijos"]:
        hijos = tarea["hijos"]
        y_barra = tarea["y"] + ALTO_NIVEL - 30
        # Línea del padre al grupo de hijas
        inicio = tarea["y"] + ICONO + 8 + 17 * len(partir(etiqueta(tarea)))
        partes.append(f'<path d="M{cx} {inicio} V{y_barra}" stroke="#374151" stroke-width="1.3"/>')
        if len(hijos) > 1:
            partes.append(
                f'<path d="M{hijos[0]["x"]} {y_barra} H{hijos[-1]["x"]}" stroke="#374151" stroke-width="1.3"/>'
            )
        for i, h in enumerate(hijos):
            partes.append(f'<path d="M{h["x"]} {y_barra} V{h["y"]}" stroke="#374151" stroke-width="1.3"/>')
            if i > 0 and h["op"]:
                ox = (hijos[i - 1]["x"] + h["x"]) / 2
                ancho = 10 + 7.5 * len(h["op"])
                partes.append(
                    f'<rect x="{ox-ancho/2}" y="{y_barra-10}" width="{ancho}" height="20" rx="4" '
                    f'fill="#fff" stroke="#374151" stroke-width="1"/>'
                    f'<text x="{ox}" y="{y_barra+4.5}" text-anchor="middle" font-size="12.5" '
                    f'font-weight="bold" font-family="Menlo, monospace" fill="#111827">{escape(h["op"])}</text>'
                )
            dibujar_tarea(h, partes)
    partes.append(icono(tarea["categoria"], cx, cy))
    for j, linea in enumerate(partir(etiqueta(tarea))):
        partes.append(
            f'<text x="{cx}" y="{tarea["y"] + ICONO + 17 + j*17}" text-anchor="middle" '
            f'font-size="15" font-family="{FUENTE}" fill="#111827">{escape(linea)}</text>'
        )


def leyenda(x, y):
    elementos = [
        (ABSTRACTA, "Tarea abstracta"),
        (INTERACCION, "Interacción del usuario"),
        (SISTEMA, "Tarea del sistema"),
    ]
    partes, dx = [], x
    for cat, texto in elementos:
        partes.append(icono(cat, dx + 17, y))
        partes.append(
            f'<text x="{dx+40}" y="{y+4}" font-size="12" font-family="{FUENTE}" fill="#374151">{texto}</text>'
        )
        dx += 205
    ops = ">>  secuencia    []  elección    [T]  opcional    T *  iterativa"
    partes.append(
        f'<text x="{dx}" y="{y+4}" font-size="12" font-family="Menlo, monospace" fill="#374151" '
        f'xml:space="preserve">{escape(ops)}</text>'
    )
    return "".join(partes)


def arbol_svg(raiz):
    medir(raiz)
    ubicar(raiz, 20, 0)
    alto_arbol = 30 + (profundidad(raiz) - 1) * ALTO_NIVEL + ICONO + 50
    ancho = max(raiz["ancho"] + 40, 1080)
    partes = []
    dibujar_tarea(raiz, partes)
    y_ley = alto_arbol + 15
    alto = y_ley + 30
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {ancho} {alto}" width="{ancho}" height="{alto}">'
        f'<rect width="100%" height="100%" fill="#fff"/>'
        f'{"".join(partes)}'
        f'<path d="M20 {alto_arbol} H{ancho-20}" stroke="#E5E7EB"/>'
        f'{leyenda(24, y_ley)}</svg>'
    )


# ---------------------------------------------------------------------------
# Mapa de reglas PIM → PSM
# ---------------------------------------------------------------------------

REGLAS = [
    ("R1", "Flujo", "StepperHorizontal", "FlujoPorPantallas", "T"),
    ("R2", "SeleccionUnica", "RejillaTarjetas", "ListaVertical", "T"),
    ("R3", "SeleccionFecha", "CalendarioMensual", "TiraDias", "T"),
    ("R4", "SeleccionHorario", "RejillaChips", "ChipsDosColumnas", "T"),
    ("R5", "Formulario", "FormularioColumnas · 2 col.", "FormularioColumnas · 1 col.", "T"),
    ("R6", "Campo", "Campo (label + input)", "Campo (label + input)", "C"),
    ("R7", "Resumen", "PanelResumenLateral", "HojaResumen", "T"),
    ("R8", "Accion primaria", "BotonFinalPaso", "BotonFijoInferior", "T"),
    ("R9", "ListaDatos", "TablaDatos", "TarjetasApiladas", "T"),
    ("R10", "Navegacion", "BarraLateral", "PestanasInferiores", "T"),
    ("R11", "Confirmacion", "Modal (<dialog>)", "HojaPantallaCompleta", "T"),
    ("R12", "ListaDatos semanal", "RejillaSemana", "AgendaPorDia", "R"),
]

ESTILO = {
    "T": ("#DCFCE7", "#15803D", "#14532D", "Transformar"),
    "C": ("#F3F4F6", "#4B5563", "#111827", "Conservar"),
    "R": ("#FEF3C7", "#B45309", "#78350F", "Reemplazar (rediseño)"),
}


def caja(x, y, w, h, texto, relleno, borde, color, redondeada=4, negrita=False, discontinua=False):
    guion = ' stroke-dasharray="5 4"' if discontinua else ""
    peso = ' font-weight="bold"' if negrita else ""
    return (
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{redondeada}" fill="{relleno}" '
        f'stroke="{borde}" stroke-width="1.4"{guion}/>'
        f'<text x="{x+w/2}" y="{y+h/2+4.5}" text-anchor="middle" font-size="13" '
        f'font-family="{FUENTE}" fill="{color}"{peso}>{escape(texto)}</text>'
    )


def flecha(x1, y, x2, etiqueta_regla, discontinua=False):
    guion = ' stroke-dasharray="5 4"' if discontinua else ""
    medio = (x1 + x2) / 2
    return (
        f'<path d="M{x1} {y} H{x2-7}" stroke="#374151" stroke-width="1.3"{guion}/>'
        f'<path d="M{x2-8} {y-4.5} L{x2} {y} L{x2-8} {y+4.5} Z" fill="#374151"/>'
        f'<rect x="{medio-17}" y="{y-9}" width="34" height="18" rx="3" fill="#fff" stroke="#9CA3AF"/>'
        f'<text x="{medio}" y="{y+4}" text-anchor="middle" font-size="11" font-weight="bold" '
        f'font-family="{FUENTE}" fill="#374151">{etiqueta_regla}</text>'
    )


def flecha_izq(x1, y, x2, etiqueta_regla, discontinua=False):
    """Flecha que va de x1 (derecha) hacia x2 (izquierda)."""
    guion = ' stroke-dasharray="5 4"' if discontinua else ""
    medio = (x1 + x2) / 2
    return (
        f'<path d="M{x1} {y} H{x2+7}" stroke="#374151" stroke-width="1.3"{guion}/>'
        f'<path d="M{x2+8} {y-4.5} L{x2} {y} L{x2+8} {y+4.5} Z" fill="#374151"/>'
        f'<rect x="{medio-17}" y="{y-9}" width="34" height="18" rx="3" fill="#fff" stroke="#9CA3AF"/>'
        f'<text x="{medio}" y="{y+4}" text-anchor="middle" font-size="11" font-weight="bold" '
        f'font-family="{FUENTE}" fill="#374151">{etiqueta_regla}</text>'
    )


def mapa_psm_svg():
    w_caja, h_caja, fila = 215, 30, 42
    x_web, x_pim, x_mov = 20, 375, 730
    y0 = 70
    partes = []
    titulos = [
        (x_web, "PSM Web (≥ 768 px)", "#15803D"),
        (x_pim, "PIM · interactor abstracto", "#0369A1"),
        (x_mov, "PSM Móvil (< 768 px)", "#15803D"),
    ]
    for x, texto, color in titulos:
        partes.append(
            f'<text x="{x+w_caja/2}" y="40" text-anchor="middle" font-size="14" font-weight="bold" '
            f'font-family="{FUENTE}" fill="{color}">{escape(texto)}</text>'
        )
    for i, (regla, pim, web, movil, decision) in enumerate(REGLAS):
        y = y0 + i * fila
        relleno, borde, color, _ = ESTILO[decision]
        partes.append(caja(x_pim, y, w_caja, h_caja, pim, "#E0F2FE", "#0369A1", "#0C4A6E", 15, True))
        # R12 solo se rediseña en Móvil; en Web es una transformación normal
        rw, bw, cw, _ = ESTILO["T"] if decision == "R" else ESTILO[decision]
        partes.append(caja(x_web, y, w_caja, h_caja, web, rw, bw, cw))
        partes.append(caja(x_mov, y, w_caja, h_caja, movil, relleno, borde, color,
                           discontinua=decision == "R"))
        cy = y + h_caja / 2
        partes.append(flecha_izq(x_pim, cy, x_web + w_caja, regla))
        partes.append(flecha(x_pim + w_caja, cy, x_mov, regla, discontinua=decision == "R"))
    y_ley = y0 + len(REGLAS) * fila + 20
    dx = 20
    for clave in ("T", "C", "R"):
        relleno, borde, color, texto = ESTILO[clave]
        partes.append(
            f'<rect x="{dx}" y="{y_ley-11}" width="22" height="16" rx="3" fill="{relleno}" stroke="{borde}"/>'
            f'<text x="{dx+30}" y="{y_ley+2}" font-size="12" font-family="{FUENTE}" fill="#374151">{texto}</text>'
        )
        dx += 200
    ancho, alto = x_mov + w_caja + 20, y_ley + 25
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {ancho} {alto}" width="{ancho}" height="{alto}">'
        f'<rect width="100%" height="100%" fill="#fff"/>{"".join(partes)}</svg>'
    )


# ---------------------------------------------------------------------------
# Arquitectura
# ---------------------------------------------------------------------------

COLORES = {
    "front": ("#E0F2FE", "#0369A1", "#0C4A6E"),
    "mod": ("#F3F4F6", "#4B5563", "#111827"),
    "back": ("#DCFCE7", "#15803D", "#14532D"),
    "db": ("#FEF3C7", "#B45309", "#78350F"),
}


def bloque(x, y, w, h, titulo, detalle, estilo):
    relleno, borde, color = COLORES[estilo]
    lineas = detalle.split("\n")
    alto_texto = 16 + 14 * len(lineas)
    y_txt = y + (h - alto_texto) / 2 + 13
    partes = [
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="5" fill="{relleno}" stroke="{borde}" stroke-width="1.4"/>',
        f'<text x="{x+w/2}" y="{y_txt}" text-anchor="middle" font-size="13" font-weight="bold" '
        f'font-family="{FUENTE}" fill="{color}">{escape(titulo)}</text>',
    ]
    for i, linea in enumerate(lineas):
        partes.append(
            f'<text x="{x+w/2}" y="{y_txt+17+i*14}" text-anchor="middle" font-size="11.5" '
            f'font-family="{FUENTE}" fill="{color}">{escape(linea)}</text>'
        )
    return "".join(partes)


def grupo(x, y, w, h, titulo, borde):
    return (
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="8" fill="none" stroke="{borde}" '
        f'stroke-width="1.3" stroke-dasharray="6 4"/>'
        f'<text x="{x+12}" y="{y+20}" font-size="13" font-weight="bold" font-family="{FUENTE}" '
        f'fill="{borde}">{escape(titulo)}</text>'
    )


def linea(puntos, etiqueta_txt=None, pos=None, discontinua=False, gruesa=False):
    d = "M" + " L".join(f"{x} {y}" for x, y in puntos)
    guion = ' stroke-dasharray="5 4"' if discontinua else ""
    ancho = 2.2 if gruesa else 1.3
    (x1, y1), (x2, y2) = puntos[-2], puntos[-1]
    if x1 == x2:
        s = 1 if y2 > y1 else -1
        punta = f"M{x2-5} {y2-9*s} L{x2} {y2} L{x2+5} {y2-9*s} Z"
    else:
        s = 1 if x2 > x1 else -1
        punta = f"M{x2-9*s} {y2-5} L{x2} {y2} L{x2-9*s} {y2+5} Z"
    partes = [
        f'<path d="{d}" fill="none" stroke="#374151" stroke-width="{ancho}"{guion}/>',
        f'<path d="{punta}" fill="#374151"/>',
    ]
    if etiqueta_txt:
        ex, ey = pos
        for i, t_ in enumerate(etiqueta_txt.split("\n")):
            partes.append(
                f'<text x="{ex}" y="{ey+i*13}" font-size="11" font-family="{FUENTE}" fill="#374151" '
                f'paint-order="stroke" stroke="#fff" stroke-width="4">{escape(t_)}</text>'
            )
    return "".join(partes)


def arquitectura_svg():
    W, bw, bh = 960, 200, 70
    p = []
    # Frontend
    p.append(grupo(20, 20, W - 40, 130, "Navegador · frontend/ (React + Vite)", "#0369A1"))
    xs = [40, 270, 500, 730]
    p.append(bloque(xs[0], 55, bw, bh, "api/cliente.js", "HTTP al backend\n(api/mock.js con VITE_USAR_MOCK)", "front"))
    p.append(bloque(xs[1], 55, bw, bh, "Páginas", "/n/:slug · /panel/login\n/panel · /panel/editor", "front"))
    p.append(bloque(xs[2], 55, bw, bh, "Cadena del intérprete", "aPIM → aPSM → Renderer\n(reservacion/, editor/, panel/)", "front"))
    p.append(bloque(xs[3], 55, bw, bh, "Catálogos", "render/web · render/movil\nrender/comun", "front"))
    p.append(linea([(xs[1], 90), (xs[0] + bw, 90)]))
    p.append(linea([(xs[1] + bw, 90), (xs[2], 90)]))
    p.append(linea([(xs[2] + bw, 90), (xs[3], 90)]))
    # Modelado
    p.append(grupo(250, 205, W - 270, 130, "modelado/ · código compartido por frontend y backend", "#4B5563"))
    p.append(bloque(270, 240, 150, bh, "metamodelo", "agendakit-1.0\n.schema.json", "mod"))
    p.append(bloque(440, 240, 150, bh, "validacion", "validarModelo\nrestricciones", "mod"))
    p.append(bloque(610, 240, 150, bh, "transformaciones", "aPIM · aPIMPanel\naPSM · reglas", "mod"))
    p.append(bloque(780, 240, 150, bh, "ejemplos", "barberia.json\nconsultorio.json", "mod"))
    p.append(linea([(440, 275), (420, 275)]))
    # Backend
    p.append(grupo(20, 390, W - 40, 230, "Servidor · backend/ (Node + Express)", "#15803D"))
    p.append(bloque(40, 425, bw, bh, "rutas", "/api/auth · /api/n/:slug\n/api/panel · /api/salud", "back"))
    p.append(bloque(270, 425, bw, bh, "middleware", "auth (JWT)\nerrores (formato C6)", "back"))
    p.append(bloque(500, 425, bw, bh, "controladores", "auth · publico\npanel · salud", "back"))
    p.append(bloque(500, 525, bw, 80, "servicios", "disponibilidad · reservas\npanelCitas · panelModelo\ntransiciones · autenticacion", "back"))
    p.append(bloque(270, 530, bw, bh, "modelos", "negocios · citas\nusuarios", "back"))
    p.append(linea([(40 + bw, 460), (270, 460)]))
    p.append(linea([(270 + bw, 460), (500, 460)]))
    p.append(linea([(600, 495), (600, 525)]))
    p.append(linea([(500, 565), (270 + bw, 565)]))
    # Base de datos
    p.append(
        f'<g fill="{COLORES["db"][0]}" stroke="{COLORES["db"][1]}" stroke-width="1.4">'
        f'<path d="M760 525 V600 A90 14 0 0 0 940 600 V525"/>'
        f'<ellipse cx="850" cy="525" rx="90" ry="14"/></g>'
        f'<text x="850" y="557" text-anchor="middle" font-size="13" font-weight="bold" font-family="{FUENTE}" fill="{COLORES["db"][2]}">PostgreSQL</text>'
        f'<text x="850" y="574" text-anchor="middle" font-size="11.5" font-family="{FUENTE}" fill="{COLORES["db"][2]}">usuarios · negocios (JSONB)</text>'
        f'<text x="850" y="589" text-anchor="middle" font-size="11.5" font-family="{FUENTE}" fill="{COLORES["db"][2]}">citas (EXCLUDE: RD-03)</text>'
    )
    p.append(linea([(370, 600), (370, 640), (850, 640), (850, 616)], "consultas SQL (pg)", (520, 634)))
    # Relaciones entre capas
    p.append(linea([(140, 125), (140, 425)], "HTTP JSON\n(contrato C5)", (148, 260), gruesa=True))
    p.append(linea([(660, 125), (660, 240)], "importa", (666, 190), discontinua=True))
    p.append(linea([(370, 125), (370, 180), (515, 180), (515, 240)], "el editor valida en el navegador", (380, 172), discontinua=True))
    p.append(linea([(700, 525), (700, 370), (540, 370), (540, 310)], "valida al publicar (PUT /api/panel/modelo)", (548, 362), discontinua=True))
    p.append(linea([(855, 310), (855, 511)], "seed", (862, 420), discontinua=True))
    alto = 660
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {alto}" width="{W}" height="{alto}">'
        f'<rect width="100%" height="100%" fill="#fff"/>{"".join(p)}</svg>'
    )


if __name__ == "__main__":
    salidas = {
        "arquitectura.svg": arquitectura_svg(),
        "t1-reservar-cita-ctt.svg": arbol_svg(T1),
        "t2-gestionar-citas-ctt.svg": arbol_svg(T2),
        "t3-configurar-negocio-ctt.svg": arbol_svg(T3),
        "transformacion-psm.svg": mapa_psm_svg(),
    }
    for nombre, svg in salidas.items():
        (DIAGRAMAS / nombre).write_text(svg, encoding="utf-8")
        print("escrito", DIAGRAMAS / nombre)
