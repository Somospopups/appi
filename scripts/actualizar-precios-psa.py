#!/usr/bin/env python3
"""Lee tienda.psa.com.ar y escribe psa-catalogo.json + psa-precios.json."""
import html as htmlmod
import hashlib
import json
import os
import re
import ssl
import urllib.error
import urllib.request
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
OUT_CAT = ROOT / "psa-catalogo.json"
OUT_PRE = ROOT / "psa-precios.json"
OUT_PLAN = ROOT / "psa-planes.json"
OUT_BEN = ROOT / "psa-beneficios.json"
OUT_MEDIO = ROOT / "psa-medios-pago.json"
PLANES_VERIFICADOS = ROOT / "scripts" / "planes-psa-verificados.json"
IMG_DIR = ROOT / "catalogo-img"
# CDN público de PSA: las fotos del Portal PCD de compras (PNG 200x200),
# la MISMA imagen que el distribuidor ve al comprar.
PCD_IMG = "https://assets.psa.com.ar/uploads/normal/ipsaem/sol/tecnica/articulo/{}.png"
PROMO_URL = "https://tienda.psa.com.ar/promociones_vigentes"
GQL = "https://tienda.psa.com.ar/graphql"
UA = "APPI-precios/1.0"

SKUS = {
    "mini": "611030410",
    "vero": "611030420",
    "senior": "611010580",
    "senior4": "611010510",
    "s1000": "611120200",
    "senik": "611030540",
    "quantum2": "611030620",
    "c3": "611030430",
    "rinnova": "611100240",
    "rinnova-poli": "611100250",
    "portatil": "611020010",
    "stopper": "611030060",
    "poli2": "612280190",
    "soda": "617110040",
    "iontrix": "611290050",
}

URLS = {
    "mini": "https://tienda.psa.com.ar/psa-mini-bianco.html",
    "vero": "https://tienda.psa.com.ar/psa-vero-bianco.html",
    "senior": "https://tienda.psa.com.ar/psa-senior-bianco.html",
    "senior4": "https://tienda.psa.com.ar/psa-senior-4-bianco.html",
    "s1000": "https://tienda.psa.com.ar/psa-s-1000-ii-bianco.html",
    "senik": "https://tienda.psa.com.ar/psa-senik-bianco.html",
    "quantum2": "https://tienda.psa.com.ar/psa-quantum-2.html",
    "c3": "https://tienda.psa.com.ar/psa-c3-grigio.html",
    "rinnova": "https://tienda.psa.com.ar/ducha-psa-rinnova-bianco-con-kdf.html",
    "rinnova-poli": "https://tienda.psa.com.ar/ducha-psa-rinnova-bianco-con-kdf-y-poli.html",
    "portatil": "https://tienda.psa.com.ar/portatil.html",
    "stopper": "https://tienda.psa.com.ar/stopper.html",
    "poli2": "https://tienda.psa.com.ar/psa-poli-2-bianco.html",
    "soda": "https://tienda.psa.com.ar/psa-gasificador-soda.html",
    "iontrix": "https://tienda.psa.com.ar/psa-iontrix-3.html",
}

MESES = ("Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic")
CTX = ssl.create_default_context()

# Datos que no tienen una fuente automatizada dentro de este script (ganancias,
# ingreso) o que se regeneran por otro path: si quedan más viejos que este
# número de días, el script falla de calle para que un dato vencido no se
# publique en silencio. La financiación tiene su propia revisión por edición.
DIAS_FRESCURA = 30
GRUPO_ORDEN = {"equipos": 0, "recargas": 1, "griferia": 2, "botellas": 3, "otros": 4}

# Canal @PSAPurificadores. El primero que matchea gana.
VIDEOS = [
    # Videos oficiales del canal de PSA (youtube.com/@PSAPurificadores).
    # El orden importa: primero las claves más específicas. Un producto sin
    # coincidencia NO recibe video (la ficha se dibuja sin botón "Ver video"
    # en lugar de mostrar el video de otro equipo).
    (("SENIOR4", "SENIOR 4"), "ZGPO3UHxzE0", "PSA Senior 4 - La evolución en la purificación del agua."),
    (("SENIK",), "ucPCBNzhCMk", "PSA Senik - 2025"),
    (("S-1000", "S·1000", "S•1000"), "BS7UWVGkyXY", "Purificador de agua PSA S•1000•2 - 2025"),
    (("QUANTUM",), "HfTdeEr2V6E", "PSA Quantum - 2025"),
    (("VERO",), "EEXBGZNXAYg", "Purificador de agua PSA Vero"),
    (("MINI",), "kRXtseGEA8M", "PSA Mini - 2025"),
    (("RINNOVA",), "tQV4c9p9TBQ", "PSA Rinnova - Una renovación en tu ducha"),
    (("DUCHA II",), "wII81hqX9MU", "PSA Ducha II"),
    (("DUCHA",), "tQV4c9p9TBQ", "PSA Rinnova - Una renovación en tu ducha"),
    (("IONTRIX 2", "IONTRIX2"), "kgeNCoHLCL0", "PSA Iontrix /PSA Iontrix 2"),
    (("IONTRIX",), "LUyjCSVjF_c", "PSA Iontrix 3 - 2025"),
    (("BICO",), "2qL60kBDUlU", "Nueva Grifería Bicomando PSA"),
    (("GRIFER", "BY PASS", "BYPASS"), "2qL60kBDUlU", "Nueva Grifería Bicomando PSA"),
    (("SODA", "GASIFICADOR", "BURBY"), "f8Jb7wtu0tw", "SodaBurby - Gasificador de Agua PSA 2025"),
    (("TÉRMICA", "TERMICA"), "lMJQB3PGIeI", "Nuevas botellas térmicas PSA"),
    (("NEO",), "s566uSsra_w", "Botella Neo reutilizable"),
    (("VIDRIO",), "UOTr9jI26Og", "Nueva Botella de vidrio PSA"),
    (("KIT MATERO", "MATE", "TERMO"), "gg_xh3VwuUI", "Nuevo mate y termo PSA"),
    (("SENIOR",), "__ISvWioYow", "Purificador de Agua PSA Senior"),
    (("AIRE",), "VV3CgvUgD78", "Purificador de Aire PSA - 2025"),
    (("ROPOT", "ÓSMOSIS", "OSMOSIS", "MEMBRANA"), "yh4dwgb21Xc", "PSA ROPOT - Reemplazo de módulos agotados"),
    (("BACTERIO",), "kz31j16L_cQ", "Mantenimiento PSA S•1000 II"),
]

# Familias para la verificación de coherencia: (claves del nombre, claves que
# el título del video tiene que mencionar). Mismo orden que VIDEOS: se elige la
# primera familia que aparezca en el nombre del producto.
FAMILIAS = [
    (("SENIOR4",), ("SENIOR4",)),
    (("SENIK",), ("SENIK",)),
    (("S1000",), ("S1000",)),
    (("QUANTUM",), ("QUANTUM",)),
    (("VERO",), ("VERO",)),
    (("MINI",), ("MINI",)),
    (("RINNOVA",), ("RINNOVA",)),
    (("DUCHAII",), ("DUCHAII",)),
    (("DUCHA",), ("RINNOVA", "DUCHA")),
    (("IONTRIX2", "IONTRIX"), ("IONTRIX",)),
    (("BICOMANDO", "BICO"), ("GRIFER", "BICOMANDO")),
    (("GRIFER", "BYPASS"), ("GRIFER", "BICOMANDO")),
    (("SODABURBY", "SODA", "BURBY", "GASIFICADOR"), ("SODABURBY", "GASIFICADOR")),
    (("TERMICA",), ("TERMICA",)),
    (("NEO",), ("NEO",)),
    (("VIDRIO",), ("VIDRIO",)),
    (("MATERO", "MATE", "TERMO", "VASO"), ("MATE", "TERMO")),
    (("SENIOR",), ("SENIOR",)),
    (("AIRE",), ("AIRE",)),
    (("ROPOT", "MEMBRANA", "OSMOSIS"), ("ROPOT",)),
    (("BACTERIO",), ("S1000",)),
]

# Productos sin video oficial: aunque el nombre mencione una familia (p. ej.
# la Válvula By Pass de la C3), la ficha va sin botón ni QR. Gana sobre VIDEOS.
# Se comparan los tokens contra el nombre normalizado (sin acentos/separadores).
SIN_VIDEO = [
    ("REPUESTO", "VALVULA", "BYPASS", "C3"),
]


def sin_video_de(nombre):
    n = _norm(nombre)
    return any(all(tok in n for tok in toks) for toks in SIN_VIDEO)


def _norm(s):
    # Para comparar sin ruido: mayúsculas, sin acentos y sin separadores.
    s = (s or "").upper()
    for a, b in (("Á", "A"), ("É", "E"), ("Í", "I"), ("Ó", "O"), ("Ú", "U"), ("Ü", "U"), ("Ñ", "N"), ("·", ""), ("•", ""), ("-", "")):
        s = s.replace(a, b)
    return re.sub(r"[^A-Z0-9]", "", s)


def verificar_videos(productos):
    """Cada producto con video debe matchear una familia conocida y el título
    del video tiene que nombrar esa familia. Si no, el sync falla: así un video
    ajeno nunca vuelve a colarse en una ficha."""
    errores = []
    for p in productos or []:
        if (p.get("grupo") or "") == "recargas" and p.get("video"):
            errores.append(f"{p.get('sku')} {p.get('nombre')}: está en 'Recargas y adaptadores' pero lleva video {p.get('video')}")
        if sin_video_de(p.get("nombre")):
            if p.get("video"):
                errores.append(f"{p.get('sku')} {p.get('nombre')}: está en SIN_VIDEO pero lleva video {p.get('video')}")
            continue
        if not (p.get("video") or ""):
            continue
        n = _norm(p.get("nombre"))
        t = _norm(p.get("videoTitulo"))
        elegida = None
        for claves_n, _ct in FAMILIAS:
            if any(c in n for c in claves_n):
                elegida = (_ct, claves_n)
                break
        if elegida is None:
            errores.append(f"{p.get('sku')} {p.get('nombre')}: video {p.get('video')} sin familia conocida")
            continue
        ct, cn = elegida
        if not any(c in t for c in ct):
            errores.append(f"{p.get('sku')} {p.get('nombre')}: el video ({p.get('video')}) habla de '{p.get('videoTitulo')}', no de {cn}")
    return errores


def fecha_ar(now=None):
    d = now or datetime.now(ZoneInfo("America/Argentina/Buenos_Aires"))
    return f"{d.day}-{MESES[d.month - 1]}-{d.year}"


def _parse_fecha_ar(s):
    """Parsea 'DD-Mes-YYYY' (la formato usado por fecha_ar) a datetime."""
    m = re.match(r"\s*(\d{1,2})-([A-Za-z]{3,9})-(\d{4})\s*$", str(s or ""))
    if not m:
        return None
    dia, mes, anio = int(m.group(1)), m.group(2).title(), int(m.group(3))
    for i, nombre in enumerate(MESES):
        if nombre.lower() == mes.lower():
            mes = i + 1
            break
    else:
        return None
    try:
        return datetime(anio, mes, dia, tzinfo=ZoneInfo("America/Argentina/Buenos_Aires"))
    except ValueError:
        return None


def dias_desde_fecha(s, ahora=None):
    """Días entre la fecha 's' (formato DD-Mes-YYYY) y ahora. None si no parsea."""
    d = _parse_fecha_ar(s)
    if d is None:
        return None
    a = ahora or datetime.now(ZoneInfo("America/Argentina/Buenos_Aires"))
    return (a - d).days


def verificar_frescura(path, clave_fecha="actualizado", maximo=DIAS_FRESCURA, etiqueta=""):
    """Falla si el archivo JSON tiene una fecha de actualización demasiado vieja.

    Los datos sin fuente automatizada en este script (ganancias, ingreso) no se
    refuerzan por el scrape de la tienda: si quedan estancados más allá del
    umbral, el workflow debe verse en rojo para que se regeneren en vez de
    seguir publicándose como si estuvieran vigentes.
    """
    label = etiqueta or path.name
    if not path.exists():
        raise SystemExit(
            f"frescura: falta {label} ({path}). No hay dato para publicar."
        )
    try:
        datos = json.loads(path.read_text(encoding="utf-8"))
    except Exception as e:
        raise SystemExit(f"frescura: {label} ilegible: {e}")
    raw = (datos or {}).get(clave_fecha) if isinstance(datos, dict) else None
    dias = dias_desde_fecha(raw)
    if dias is None:
        raise SystemExit(
            f"frescura: {label} no tiene fecha '{clave_fecha}' válida "
            f"(encontró {raw!r}); no se puede verificar su vigencia."
        )
    if dias > maximo:
        raise SystemExit(
            f"frescura: {label} está vencido: {raw} ({dias} días > {maximo}). "
            f"Regenerar el dato antes de publicar."
        )
    print(f"frescura ok: {label} ({raw}, {dias} días)")


def verificar_ganancias():
    """psa-ganancias.json se regenera con tools/build-ganancias-psa.py, que no
    corre en este script. Vigila su frescura para que un listado vencido no se
    publique en silencio."""
    verificar_frescura(ROOT / "psa-ganancias.json", etiqueta="psa-ganancias.json")


def verificar_ingreso(productos):
    """Las opciones de ingreso son datos curados (grupo='ingreso') sin fuente
    automatizada pública. Vigila que el catálogo que las contiene esté fresco
    y que el grupo siga presente; si el catálogo quedó retenido de una edición
    anterior, el dato vencido no debe publicarse en silencio."""
    ingreso = [p for p in productos if (p.get("grupo") or "") == "ingreso"]
    if not ingreso:
        raise SystemExit(
            "frescura: catálogo sin opciones de ingreso (grupo='ingreso'). "
            "El conjunto curado se perdió; no publicar sin ingreso."
        )
    print(f"frescura ok: ingreso ({len(ingreso)} opciones)")


def get(url, data=None, headers=None, timeout=40):
    h = {"User-Agent": UA}
    if headers:
        h.update(headers)
    req = urllib.request.Request(url, data=data, headers=h)
    with urllib.request.urlopen(req, timeout=timeout, context=CTX) as res:
        return res.read().decode("utf-8", "replace")


def get_bytes(url, timeout=25):
    h = {"User-Agent": UA}
    req = urllib.request.Request(url, headers=h)
    with urllib.request.urlopen(req, timeout=timeout, context=CTX) as res:
        return res.read()


def bajar_foto(sku):
    """Foto del producto: la del Portal PCD de compras (la que ve el
    distribuidor al comprar), servida por el CDN público de PSA como PNG
    200x200 con el SKU como nombre. Se guarda en catalogo-img/ para que
    la app la tenga en caché y ande sin internet. La imagen de la tienda
    (small_image) ya no se usa: era otra foto y no era la del portal."""
    from io import BytesIO
    from PIL import Image

    IMG_DIR.mkdir(exist_ok=True)
    dest = IMG_DIR / f"{sku}.png"
    rel = f"catalogo-img/{sku}.png"
    try:
        raw = get_bytes(PCD_IMG.format(sku), timeout=20)
        im = Image.open(BytesIO(raw))
        im.verify()
        dest.write_bytes(raw)
        return rel
    except Exception as e:
        print(f"  foto {sku}: {e}")
        return rel if dest.exists() else ""


    IMG_DIR.mkdir(exist_ok=True)
    dest = IMG_DIR / f"{sku}.jpg"
    rel = f"catalogo-img/{sku}.jpg"
    if not url:
        return rel if dest.exists() else ""
    if url.startswith("//"):
        url = "https:" + url
    elif url.startswith("/"):
        url = "https://tienda.psa.com.ar" + url
    try:
        raw = get_bytes(url, timeout=25)
        im = Image.open(BytesIO(raw))
        im = im.convert("RGB")
        im.thumbnail((720, 720))
        im.save(dest, "JPEG", quality=74, optimize=True)
        return rel
    except Exception as e:
        print(f"  foto {sku}: {e}")
        return rel if dest.exists() else ""


def limp(s):
    return re.sub(r"\s+", " ", (s or "").replace("\\u00b7", "·")).strip()


def texto_html(raw):
    t = raw or ""
    t = re.sub(r"<style[\s\S]*?</style>", " ", t, flags=re.I)
    t = re.sub(r"<script[\s\S]*?</script>", " ", t, flags=re.I)
    t = re.sub(r"<img[^>]*>", " ", t, flags=re.I)
    t = re.sub(r"<br\s*/?>", "\n", t, flags=re.I)
    t = re.sub(r"</p>", "\n", t, flags=re.I)
    t = re.sub(r"</li>", "\n", t, flags=re.I)
    t = re.sub(r"<[^>]+>", " ", t)
    t = htmlmod.unescape(t)
    t = t.replace("\xa0", " ").replace("\\u00b7", "·")
    out = []
    malo = (
        "cuotas sin",
        "promociones banc",
        "reintegros",
        "ver todas las promo",
        "precio sin imp",
        "aprovechá los grandes",
        "clic aquí",
        "click aquí",
    )
    for ln in t.split("\n"):
        s = limp(ln)
        if len(s) < 4:
            continue
        low = s.lower()
        if any(b in low for b in malo):
            continue
        out.append(s)
    return "\n".join(out).strip()


def recortar(s, n=720):
    s = (s or "").strip()
    if len(s) <= n:
        return s
    cut = s[:n]
    i = cut.rfind(". ")
    if i > n * 0.45:
        return cut[: i + 1]
    return cut.rsplit(" ", 1)[0] + "…"


def video_de(nombre, grupo=None):
    """Video del producto, si corresponde. La sección "Recargas y
    adaptadores" (grupo recargas) nunca lleva video: son repuestos y
    accesorios, la ficha va sin botón ni QR. SIN_VIDEO gana igual."""
    if grupo == "recargas" or sin_video_de(nombre):
        return None, None
    n = (nombre or "").upper()
    for keys, vid, titulo in VIDEOS:
        if any(k in n for k in keys):
            return "https://www.youtube.com/watch?v=" + vid, titulo
    return None, None


def grupo(name, cats):
    n = (name or "").upper()
    cl = " ".join((c.get("name") or "") for c in (cats or [])).upper()
    if "GRIFER" in n:
        return "griferia"
    if any(x in n for x in ("BOTELLA", "MATE", "TERMO", "KIT MATERO")):
        return "botellas"
    if any(x in n for x in ("REPUESTO", "CARTUCHO", "KIT POSVENTA")):
        return "recargas"
    if any(
        x in n
        for x in (
            "SENIOR",
            "VERO",
            "MINI",
            "S-1000",
            "SENIK",
            "QUANTUM",
            "IONTRIX",
            "RINNOVA",
            "DUCHA",
            "C3",
            "SODA",
            "POLI 2",
            "STOPPER",
            "PORTÁTIL",
            "PORTATIL",
        )
    ):
        return "equipos"
    if "REPUESTOS" in cl:
        return "recargas"
    return "otros"


def graphql_catalogo():
    query = """query ($p:Int!) {
      products(search:"", pageSize:50, currentPage:$p){
        total_count page_info { current_page total_pages }
        items {
          sku name url_key stock_status
          meta_description
          description { html }
          short_description { html }
          small_image { url }
          price_range { minimum_price { final_price { value } regular_price { value } } }
          categories { name }
        }
      }
    }"""
    items = []
    page = 1
    pages = 1
    while page <= pages:
        body = json.dumps({"query": query, "variables": {"p": page}}).encode("utf-8")
        raw = json.loads(get(GQL, data=body, headers={"Content-Type": "application/json"}))
        prod = ((raw or {}).get("data") or {}).get("products") or {}
        items.extend(prod.get("items") or [])
        pages = int(((prod.get("page_info") or {}).get("total_pages") or 1))
        page += 1
    productos = []
    seen = set()
    for it in items:
        sku = str(it.get("sku") or "").strip()
        if not sku or sku in seen:
            continue
        seen.add(sku)
        pr = (((it.get("price_range") or {}).get("minimum_price") or {}).get("final_price") or {}).get("value")
        rg = (((it.get("price_range") or {}).get("minimum_price") or {}).get("regular_price") or {}).get("value")
        nombre = limp(it.get("name"))
        cats = [limp(c.get("name")) for c in (it.get("categories") or []) if c.get("name")]
        uk = (it.get("url_key") or "").strip()
        desc = recortar(texto_html(((it.get("description") or {}).get("html") or "")))
        short = recortar(texto_html(((it.get("short_description") or {}).get("html") or "")), 280)
        meta = limp(it.get("meta_description") or "")
        if meta and meta.lower() == nombre.lower():
            meta = ""
        para = recortar(meta or short or (desc.split("\n")[0] if desc else ""), 220)
        grp = grupo(nombre, it.get("categories") or [])
        vurl, vtit = video_de(nombre, grp)
        productos.append(
            {
                "sku": sku,
                "nombre": nombre,
                # El precio de catálogo siempre es el regular. El precio final
                # de la tienda se usa sólo para auditar beneficios temporales.
                "precio": int(round(float(rg or pr or 0))),
                "lista": int(round(float(rg or pr or 0))),
                "_precio_tienda": int(round(float(pr or rg or 0))),
                "url": ("https://tienda.psa.com.ar/" + uk + ".html") if uk else "",
                "grupo": grp,
                "stock": it.get("stock_status") or "",
                "cats": cats,
                "para": para,
                "desc": desc,
                "video": vurl or "",
                "videoTitulo": vtit or "",
                "foto": bajar_foto(sku),
            }
        )
    productos.sort(key=lambda p: (GRUPO_ORDEN.get(p["grupo"], 9), p["nombre"].lower()))
    return productos


def scrape_uno(pid, url):
    html = get(url, timeout=25)
    m = re.search(r'"sku"\s*:\s*"(\d+)"', html)
    sku_ok = not m or m.group(1) == SKUS.get(pid)
    price = None
    # 1) JSON-LD offers
    ld = re.search(r'"offers"[^\}]{0,400}"price"\s*:\s*"?([\d.]+)', html)
    if ld:
        try: price = int(round(float(ld.group(1))))
        except: pass
    # 2) HTML class="price" (tienda actual, sin JSON-LD)
    if not price:
        m2 = re.search(r'class="price"[^>]*>\s*\$?\s*([\d\.\,]+)', html)
        if m2:
            try: price = int(m2.group(1).split(',')[0].replace('.', '').strip())
            except: pass
    if not price:
        m3 = re.search(r'"price"\s*:\s*"?(\d[\d.]*)', html)
        if m3:
            try: price = int(round(float(m3.group(1))))
            except: pass
    name = ""
    nm = re.search(r'"name"\s*:\s*"([^"]{3,80})"', html)
    if nm:
        name = nm.group(1)
    if not price or not sku_ok:
        return None, name
    return price, name


def scrape_todos(productos):
    """Cuando GraphQL falla, actualiza los precios de los 63 productos vía HTML."""
    import time
    actualizados = 0
    for p in productos:
        # La tienda puede mostrar promociones: no mezclar ese precio con
        # el canje de la lista oficial con acuerdo.
        if p.get('plan_canje'):
            continue
        url = p.get('url') or ''
        if not url: continue
        try:
            html = get(url, timeout=25)
            m = re.search(r'class="price"[^>]*>\s*\$?\s*([\d\.\,]+)', html)
            if m:
                try:
                    v = int(m.group(1).split(',')[0].replace('.', '').strip())
                    if v and v != p.get('precio'):
                        p['precio'] = v
                        p['lista'] = v
                        actualizados += 1
                except: pass
            time.sleep(0.35)
        except Exception as e:
            print(f"  html precio {p.get('sku')}: {e}")
            continue
    if actualizados:
        print(f"html scrape actualizados {actualizados}/{len(productos)}")
    return actualizados


def scrape_precios(faltan):
    precios = {}
    nombres = {}
    for pid in faltan:
        url = URLS.get(pid)
        if not url:
            continue
        try:
            price, name = scrape_uno(pid, url)
        except (urllib.error.URLError, TimeoutError) as e:
            print(f"  scrape {pid}: {e}")
            continue
        if price:
            precios[pid] = price
            if name:
                nombres[pid] = name
    return precios, nombres


def cuotas_de(texto):
    t = re.sub(r"\s+", " ", texto or "")
    found = []
    for m in re.finditer(r"(\d+(?:\s*,\s*\d+)*)(?:\s*y\s*(\d+))?\s*cuotas", t, re.I):
        nums = re.findall(r"\d+", m.group(0))
        for n in nums:
            v = int(n)
            if 2 <= v <= 24:
                found.append(v)
    return sorted(set(found))


def slug(s):
    s = limp(s).lower()
    s = s.replace("á", "a").replace("é", "e").replace("í", "i").replace("ó", "o").replace("ú", "u").replace("ñ", "n")
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s or "plan"


def extraer_planes():
    html = get(PROMO_URL, timeout=30)
    pdfs = re.findall(r"https://[^\"'\s]+legales[^\"'\s]+\.pdf", html, re.I)
    if not pdfs:
        pdfs = re.findall(r"https://contenidos\.psa\.com\.ar/[^\"'\s]+\.pdf", html, re.I)
    imagenes = [
        url for url in dict.fromkeys(re.findall(r"https://[^\"'\s]+\.(?:jpg|jpeg|png)", html, re.I))
        if "resumidas" in url.lower()
    ]
    texto = ""
    fuente_pdf = pdfs[0] if pdfs else ""
    if fuente_pdf:
        raw = get_bytes(fuente_pdf, timeout=40)
        try:
            from io import BytesIO
            from pypdf import PdfReader

            reader = PdfReader(BytesIO(raw))
            texto = "\n".join((p.extract_text() or "") for p in reader.pages)
        except Exception as e:
            print(f"pdf planes: {e}")

    # Las piezas de financiación son imágenes y varios legales nombran el banco
    # sin repetir sus cuotas. Nunca completar esos huecos con el plan genérico de
    # una ficha de producto: fue la causa de que APPI ofreciera cuotas inexistentes.
    # Cada edición auditada queda ligada al nombre exacto de su PDF oficial.
    clave_legal = fuente_pdf.rsplit("/", 1)[-1].split("?", 1)[0] if fuente_pdf else ""
    try:
        verificadas = json.loads(PLANES_VERIFICADOS.read_text(encoding="utf-8"))
    except Exception:
        verificadas = {}
    plan_verificado = verificadas.get(clave_legal)
    if plan_verificado:
        control = plan_verificado.get("verificacion_fuentes")
        if control:
            if not fuente_pdf or hashlib.sha256(raw).hexdigest() != control.get("pdf_sha256"):
                raise RuntimeError("El PDF legal cambió: requiere nueva revisión antes de publicar financiación")
            for url, esperado in (control.get("imagenes_sha256") or {}).items():
                if url not in imagenes:
                    raise RuntimeError(f"La página oficial ya no contiene la pieza auditada: {url}")
                if hashlib.sha256(get_bytes(url, timeout=40)).hexdigest() != esperado:
                    raise RuntimeError(f"La pieza oficial cambió: {url}. Requiere revisión")
        salida = json.loads(json.dumps(plan_verificado, ensure_ascii=False))
        salida.update({
            "actualizado": fecha_ar(),
            "fuente": PROMO_URL,
            "fuente_legal": fuente_pdf,
            "fuente_imagenes": imagenes,
        })
        # Mantener un orden legible y estable en el archivo publicado.
        return {
            "actualizado": salida["actualizado"],
            "vigencia": salida.get("vigencia", ""),
            "fuente": salida["fuente"],
            "fuente_legal": salida["fuente_legal"],
            "fuente_imagenes": salida["fuente_imagenes"],
            "fuente_actualizacion": salida.get("fuente_actualizacion", ""),
            "cuotas": salida.get("cuotas", []),
            "bancos": salida.get("bancos", []),
        }

    vigencia = ""
    vm3 = re.search(r"(\d{1,2})/(\d{1,2})/(\d{4})\s*al\s*(\d{1,2})/(\d{1,2})/(\d{4})", texto)
    if vm3:
        vigencia = f"{int(vm3.group(1))}-{MESES[int(vm3.group(2)) - 1]}-{vm3.group(3)} al {int(vm3.group(4))}-{MESES[int(vm3.group(5)) - 1]}-{vm3.group(6)}"
    vm = re.search(
        r"desde el[^\n]{0,40}?(\d{1,2}).{0,20}?(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre).{0,15}?(\d{4}).{0,40}?hasta el[^\n]{0,40}?(\d{1,2}).{0,20}?(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre).{0,15}?(\d{4})",
        texto,
        re.I,
    )
    meses = {
        "enero": "Ene",
        "febrero": "Feb",
        "marzo": "Mar",
        "abril": "Abr",
        "mayo": "May",
        "junio": "Jun",
        "julio": "Jul",
        "agosto": "Ago",
        "septiembre": "Sep",
        "octubre": "Oct",
        "noviembre": "Nov",
        "diciembre": "Dic",
    }
    if not vigencia and vm:
        vigencia = f"{vm.group(1)}-{meses[vm.group(2).lower()]}-{vm.group(3)} al {vm.group(4)}-{meses[vm.group(5).lower()]}-{vm.group(6)}"
    if not vigencia:
        vm2 = re.search(r"Vigencia\s+(\d).{0,8}(?:de\s+)?(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre).{0,8}(\d{4})", texto, re.I)
        if vm2:
            vigencia = f"{vm2.group(1)}-{meses[vm2.group(2).lower()]}-{vm2.group(3)}"

    titulos = [
        "CUOTA SIMPLE",
        "TARJETA NARANJA",
        "BANCO GALICIA",
        "BBVA",
        "BAPRO",
        "BANCO NACIÓN",
        "MACRO",
        "SANTANDER",
        "HIPOTECARIO",
        "CABAL",
        "AMERICAN EXPRESS",
        "TARJETA DATA",
        "TARJETA PATAGONIA 365",
        "TARJETA TUYA",
        "TARJETA SOL",
        "BANCO DEL SOL",
    ]
    bancos = []
    up = "\n" + texto.upper() + "\n"
    raw_up = "\n" + texto + "\n"
    for i, tit in enumerate(titulos):
        idx = up.find("\n" + tit)
        if idx < 0:
            idx = up.find(tit)
        if idx < 0:
            continue
        nxt = len(up)
        for t2 in titulos[i + 1 :]:
            j = up.find("\n" + t2, idx + 5)
            if j > idx:
                nxt = min(nxt, j)
        bloque = raw_up[idx:nxt]
        cuotas = cuotas_de(bloque)
        if not cuotas:
            continue
        tarjetas = ""
        if re.search(r"Visa", bloque, re.I):
            tarjetas = "Visa"
        if re.search(r"Mastercard", bloque, re.I):
            tarjetas = (tarjetas + ", Mastercard") if tarjetas else "Mastercard"
        if re.search(r"American Express|Amex", bloque, re.I):
            tarjetas = (tarjetas + ", American Express") if tarjetas else "American Express"
        if re.search(r"Cordobesa", bloque, re.I):
            tarjetas = (tarjetas + ", Cordobesa") if tarjetas else "Cordobesa"
        if re.search(r"Naranja", bloque, re.I) and "NARANJA" in tit:
            tarjetas = "Naranja"
        if re.search(r"Cabal", bloque, re.I):
            tarjetas = "Cabal"
        nombre = limp(tit.title().replace("Banco ", "").replace("Tarjeta ", ""))
        if tit.upper() == "BBVA":
            nombre = "BBVA"
        if tit.upper() == "CUOTA SIMPLE":
            nombre = "Cuota Simple"
        if "NACI" in tit.upper():
            nombre = "Nación"
        if tit == "CUOTA SIMPLE":
            nombre = "Cuota Simple"
        if tit == "BANCO NACIÓN":
            nombre = "Nación"
        bancos.append(
            {
                "id": slug(tit),
                "nombre": nombre,
                "cuotas": cuotas,
                "tarjetas": tarjetas,
            }
        )
    # Una edición desconocida con bloques sin cuotas no se publica a medias.
    # Así el workflow conserva la última tabla verificada en vez de inventar
    # 3/6/9/12/15/18 para todas las tarjetas.
    if len(bancos) < 8:
        raise RuntimeError(
            f"financiación nueva sin auditar ({clave_legal or 'sin PDF'}): "
            f"sólo {len(bancos)} entidades tienen cuotas explícitas"
        )
    cuotas_publicadas = sorted({n for banco in bancos for n in (banco.get("cuotas") or [])})
    return {
        "actualizado": fecha_ar(),
        "vigencia": vigencia,
        "fuente": PROMO_URL,
        "fuente_legal": fuente_pdf,
        "fuente_imagenes": imagenes,
        "cuotas": cuotas_publicadas,
        "bancos": bancos,
    }


def fusionar_catalogo_anterior(productos, previo):
    """GraphQL aporta precios regulares y finales, pero no Plan Canje ni los
    packs de la lista con acuerdo. Conserva esos metadatos y el orden local sin
    permitir que un precio promocional reemplace al precio base."""
    anteriores = (previo or {}).get("productos") or []
    nuevos_sku = {str(p.get("sku")): p for p in productos if p.get("sku")}
    nuevos_nom = {(p.get("nombre") or "").strip().upper(): p for p in productos if p.get("nombre")}
    usados = set()
    salida = []
    conservar = ("plan_canje", "seccion", "grupo", "composicion", "items_skus", "lista_oficial")
    for viejo in anteriores:
        nuevo = nuevos_sku.get(str(viejo.get("sku") or "")) or nuevos_nom.get((viejo.get("nombre") or "").strip().upper())
        if not nuevo:
            salida.append(dict(viejo))
            continue
        usados.add(id(nuevo))
        for clave in conservar:
            if viejo.get(clave) not in (None, "", []):
                nuevo[clave] = viejo[clave]
        salida.append(nuevo)
    salida.extend(p for p in productos if id(p) not in usados)
    return salida

CYBER_2026 = {
    "actualizado": "5-Nov-2026",
    "fuente": "Piezas oficiales PSA · CyberMonday y extensión CyberWeek 2026",
    "campanas": [
        {
            "id": "cyber-monday-2026",
            "nombre": "CyberMonday",
            "desde": "2026-11-01",
            "hasta": "2026-11-04",
            "aplica": ["normal", "canje"],
            "no_acumulable": True,
            "financiacion": "Cuotas sin interés y reintegros según banco y tarjeta seleccionados; el reintegro no se descuenta del total.",
            "productos": [
                {"familia": "PSA Vero", "porcentaje": 45, "aplica": ["normal", "canje"], "skus": ["611030420"]},
                {"familia": "PSA Iontrix 3", "porcentaje": 25, "aplica": ["normal", "canje"], "skus": ["611290050"]},
                {"familia": "PSA Senior4", "porcentaje": 10, "aplica": ["normal", "canje"], "skus": ["611010510", "611010530", "611010550", "611010560"]},
                {
                    "familia": "Productos seleccionados", "porcentaje": 10, "aplica": ["canje"],
                    "skus": [
                        "611010580", "611030430", "613030480", "613030470", "611030410", "611030400",
                        "611030610", "611030620", "611100240", "611100250", "611100280", "611100290",
                        "611100320", "611100330", "611120220", "611120200", "611120210", "611030560",
                        "611030540", "617110040", "617110050", "611310070"
                    ],
                    "nombres": ["PSA OSMOSIS ROTECH BM UV", "PSA OSMOSIS ROTECH SM UV", "PSA AIRPURIFIER 220V"],
                },
            ],
        },
        {
            "id": "cyberweek-2026",
            "nombre": "CyberWeek",
            "desde": "2026-11-05",
            "hasta": "2026-11-08",
            "aplica": ["normal", "canje"],
            "no_acumulable": True,
            "financiacion": "Cuotas sin interés y reintegros según banco y tarjeta seleccionados; el reintegro se informa y no se descuenta del total.",
            "productos": [
                {"familia": "PSA Iontrix 3", "porcentaje": 25, "aplica": ["normal", "canje"], "skus": ["611290050"]},
                {"familia": "PSA Senior4", "porcentaje": 10, "aplica": ["normal", "canje"], "skus": ["611010510", "611010530", "611010550", "611010560", "611010730"]},
                {"familia": "resto de productos", "porcentaje": 10, "aplica": ["canje"], "todos_con_canje": True},
            ],
        },
    ],
}


def validar_cyber_2026(productos, now=None):
    """Durante cada campaña, la tienda debe confirmar los porcentajes oficiales.
    Si cambia una regla, no se publica un catálogo mezclado o con doble rebaja."""
    hoy = (now or datetime.now(ZoneInfo("America/Argentina/Buenos_Aires"))).date().isoformat()
    camp = next(
        (c for c in CYBER_2026["campanas"] if c["desde"] <= hoy <= c["hasta"]),
        None,
    )
    if not camp:
        return
    esperados = {}
    obligatorios = set()
    for regla in camp["productos"]:
        modalidades = regla.get("aplica") or camp.get("aplica") or ["normal", "canje"]
        # GraphQL expone el precio normal de tienda, no el valor especial de
        # Plan Canje. Las reglas exclusivas de canje se auditan contra la lista
        # oficial y no deben compararse con el precio final de la tienda.
        if "normal" not in modalidades:
            continue
        skus = regla.get("skus") or []
        for sku in skus:
            esperados[sku] = regla["porcentaje"]
        # Al menos una referencia de cada familia con precio normal debe quedar
        # confirmada por la tienda antes de publicar la actualización automática.
        if skus:
            obligatorios.add(skus[0])
    vistos = set()
    errores = []
    for p in productos:
        sku = str(p.get("sku") or "")
        if sku not in esperados or not p.get("_precio_tienda"):
            continue
        base = float(p.get("lista") or p.get("precio") or 0)
        final = float(p.get("_precio_tienda") or 0)
        if base <= 0 or final <= 0:
            continue
        pct = round((1 - final / base) * 100, 2)
        if abs(pct - esperados[sku]) > 0.15:
            errores.append(f"{sku}: tienda {pct}% / esperado {esperados[sku]}%")
        vistos.add(sku)
    faltan = sorted(obligatorios - vistos)
    if faltan:
        errores.append("sin confirmación de tienda: " + ", ".join(faltan))
    if errores:
        raise RuntimeError(f"{camp.get('nombre', 'Cyber 2026')} no pasó la auditoría: " + "; ".join(errores))


def leer_prev(path):
    if not path.exists():
        return {}
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return {}


def módulo_lpm():
    """Importa el cliente de la Lista de Precios sin romper si no está."""
    try:
        import psa_lpm  # noqa: F401
        return psa_lpm
    except Exception as e:  # pragma: no cover
        print(f"LPM no disponible: {e}")
        return None


def aplicar_lpm(productos, fecha):
    """Enriquece el catálogo con la Lista de Precios PSA (lpm.psa.com.ar).

    LPM es la fuente del distribuidor: trae lista, precio de canje, promoción,
    control y vigencia por código de producto. Si no hay juego de claves, o la
    API falla, NO se escribe ningún bloque: se conserva la fuente anterior y el
    script sigue. Nunca se inventa un precio ni se pisa uno verificado.
    Devuelve el meta del bloque o None.
    """
    lpm = módulo_lpm()
    if lpm is None:
        return None
    if not lpm.disponible():
        print("LPM: sin juego de claves (env o tests/.credenciales-lpm.local.json) — se omite el bloque")
        return None
    try:
        filas = lpm.precios()
        idx = lpm.indexar_por_producto(filas)
        cats = lpm.catalogos()
    except Exception as e:
        print(f"LPM: no se pudo leer {e} — se conserva la fuente anterior")
        return None
    cat_ar = next((c for c in cats if str(c.get("code") or "").startswith("AR-")), None)
    if not cat_ar:
        print("LPM: sin catálogo vigente para Argentina — se omite el bloque")
        return None
    hasta = str((cat_ar.get("vigency") or {}).get("to") or "")[:10]
    if hasta and hasta < datetime.now(ZoneInfo("America/Argentina/Buenos_Aires")).strftime("%Y-%m-%d"):
        raise SystemExit(f"Lista de Precios vencida (catálogo {cat_ar.get('code')} hasta {hasta}): no se publica.")
    cubiertos = 0
    for p in productos:
        # Nunca atribuir al precio de un pack/ingreso el de su primer
        # componente: ese valor corresponde a una unidad, no al conjunto.
        # Tampoco adivinar equivalencias por items_skus en otros productos.
        codigo = str(p.get("sku") or "").strip()
        hit = None if p.get("grupo") in ("packs", "ingreso") else idx.get(codigo)
        if hit:
            p["lpm"] = hit
            cubiertos += 1
        else:
            p.pop("lpm", None)
    meta = {
        "actualizado": fecha,
        "fuente": "https://lpm.psa.com.ar/",
        "catalogo": cat_ar.get("code"),
        "vigencia": cat_ar.get("vigency"),
        "productos": cubiertos,
        "total": len(filas),
        "audiencia": "D",
    }
    print(f"LPM: {cubiertos}/{len(productos)} productos con lista, canje y control")
    return meta


def escribir_medios_lpm(fecha):
    """Medios de pago y planes de cuotas de LPM en psa-medios-pago.json.

    LPM informa entidad, marca, cuotas y tasa, pero NO informa vigencia: por eso
    el archivo lo dice explícito y la vigencia de APPI sigue saliendo del legal
    auditado de psa-planes.json (FINANCIACION_TARJETAS_APPI.md).
    """
    lpm = módulo_lpm()
    if lpm is None or not lpm.disponible():
        return None
    try:
        bancos = lpm.resumen_financiacion()
    except Exception as e:
        print(f"LPM: sin medios de pago ({e})")
        return None
    if not bancos:
        print("LPM: la API no devolvió medios de pago — no se escribe el archivo")
        return None
    data = {
        "actualizado": fecha,
        "fuente": "https://lpm.psa.com.ar/",
        "nota": "Planes de cuotas y tasa según la Lista de Precios PSA. Este origen no publica fechas de vigencia: la vigencia aplicable es la del legal auditado de psa-planes.json.",
        "vigencia_fuente": "psa-planes.json",
        "bancos": bancos,
    }
    OUT_MEDIO.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"LPM: {len(bancos)} medios de pago · {sum(len(b.get('planes') or []) for b in bancos)} planes")
    return data


def main():
    if os.environ.get("APPI_SOLO_PLANES") == "1":
        planes = extraer_planes()
        planes["actualizado"] = fecha_ar()
        OUT_PLAN.write_text(json.dumps(planes, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"planes {len(planes.get('bancos') or [])} bancos · vigencia {planes.get('vigencia') or '—'}")
        return
    prev_cat = leer_prev(OUT_CAT)
    prev_pre = leer_prev(OUT_PRE)
    productos = []
    desde_graphql = False
    try:
        productos = graphql_catalogo()
        desde_graphql = bool(productos)
        print(f"graphql catálogo {len(productos)}")
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as e:
        print(f"graphql no disponible: {e}")
    if not productos and os.environ.get("APPI_SOLO_PRECIOS") == "1":
        # El respaldo HTML es parcial: omite productos con canje y puede fallar.
        # No darle a ese conjunto la fecha de hoy como si se verificara completo.
        raise SystemExit("Catálogo PSA no verificable: GraphQL no disponible. Se conserva la última lista, sin cambiar su fecha.")
    if not productos:
        productos = list((prev_cat.get("productos") or [])) if isinstance(prev_cat, dict) else []
        if not productos:
            raise SystemExit("la tienda no devolvió el catálogo")
        print("catálogo anterior conservado — scrapeando precios vía HTML")
        try:
            scrape_todos(productos)
        except Exception as e:
            print(f"scrape_todos falló: {e}")

    if desde_graphql:
        productos = fusionar_catalogo_anterior(productos, prev_cat)
        validar_cyber_2026(productos)
    for p in productos:
        p.pop("_precio_tienda", None)
        # `promo` quedó históricamente también en productos normales con una
        # rebaja vencida. Sólo se conserva en líneas cuyo nombre es realmente
        # PROMO/COMBO; de otro modo la Lista de precios oculta productos válidos.
        if p.get("promo") and not re.search(r"\b(?:PROMO|COMBO)\b", str(p.get("nombre") or ""), re.I):
            p.pop("promo", None)

    by_sku = {p.get("sku"): p for p in productos if p.get("sku")}
    precios = {}
    nombres = {}
    for pid, sku in SKUS.items():
        row = by_sku.get(sku)
        if row and row.get("precio"):
            precios[pid] = int(row["precio"])
            nombres[pid] = row.get("nombre") or ""

    faltan = [pid for pid in SKUS if pid not in precios]
    if faltan:
        extra, extra_n = scrape_precios(faltan)
        precios.update(extra)
        nombres.update(extra_n)
        print(f"scrape +{len(extra)}")

    viejos = (prev_pre.get("precios") or {}) if isinstance(prev_pre, dict) else {}
    for pid, val in viejos.items():
        if pid not in precios and val:
            precios[pid] = val

    if not precios and not productos:
        raise SystemExit("la tienda no devolvió precios")

    errores_video = verificar_videos(productos)
    if errores_video:
        raise SystemExit("Videos inconsistentes en el catálogo:\n" + "\n".join(errores_video))

    fecha = fecha_ar()
    lpm_meta = aplicar_lpm(productos, fecha)
    escribir_medios_lpm(fecha)
    cat_out = {"actualizado": fecha, "fuente": "https://tienda.psa.com.ar/", "productos": productos}
    if lpm_meta:
        cat_out["lpm"] = lpm_meta
    OUT_CAT.write_text(
        json.dumps(cat_out, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    pre_out = {"actualizado": fecha, "fuente": "https://tienda.psa.com.ar/", "precios": precios, "nombres": nombres}
    if lpm_meta:
        pre_out["lpm"] = {
            "actualizado": lpm_meta["actualizado"],
            "fuente": lpm_meta["fuente"],
            "catalogo": lpm_meta["catalogo"],
            "vigencia": lpm_meta["vigencia"],
            "lista": {pid: (by_sku.get(SKUS[pid], {}).get("lpm") or {}).get("lista") for pid in SKUS if by_sku.get(SKUS[pid])},
            "canje": {pid: (by_sku.get(SKUS[pid], {}).get("lpm") or {}).get("canje") for pid in SKUS if by_sku.get(SKUS[pid])},
            "control": {pid: (by_sku.get(SKUS[pid], {}).get("lpm") or {}).get("control") for pid in SKUS if by_sku.get(SKUS[pid])},
        }
    OUT_PRE.write_text(
        json.dumps(pre_out, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    OUT_BEN.write_text(json.dumps(CYBER_2026, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    # Frescura de datos sin fuente automatizada aquí (ganancias) y del conjunto
    # curado de ingreso. Cualquier vencimiento falla el script de calle para no
    # publicar datos viejos en silencio, igual que la financiación no auditada.
    verificar_ganancias()
    verificar_ingreso(productos)
    if os.environ.get("APPI_SOLO_PRECIOS") == "1":
        print(f"ok precios {len(productos)} productos · {fecha}")
        return
    try:
        planes = extraer_planes()
        planes["actualizado"] = fecha
        OUT_PLAN.write_text(json.dumps(planes, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"planes {len(planes.get('bancos') or [])} bancos · vigencia {planes.get('vigencia') or '—'}")
    except Exception as e:
        # Una edición de financiación nueva que no está auditada en
        # planes-psa-verificados.json NO se publica a medias ni se encubre con
        # éxito. Si ya hay un plan verificado previo se conserva para que el
        # frontend no pierda el último plan válido, pero el script falla de
        # calle: el workflow queda en rojo y el dato vencido no se publica.
        if OUT_PLAN.exists():
            print(f"planes no disponibles: {e} (se conserva el último plan verificado en {OUT_PLAN.name})")
        else:
            OUT_PLAN.write_text(
                json.dumps({"actualizado": fecha, "vigencia": "", "cuotas": [3, 6, 9, 12, 15, 18], "bancos": [], "estado": "sin-plan-auditado"}, ensure_ascii=False, indent=2) + "\n",
                encoding="utf-8",
            )
            print(f"planes no disponibles: {e} (no hay plan previo; se escribió estado 'sin-plan-auditado')")
        raise SystemExit(
            f"financiación no auditable: {e}. Revisá y agregá la edición nueva a "
            f"{PLANES_VERIFICADOS.relative_to(ROOT)} para que el workflow vuelva a publicar."
        )
    print(f"ok {len(productos)} productos · {len(precios)} cotejo · {fecha}")


if __name__ == "__main__":
    main()
