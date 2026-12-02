#!/usr/bin/env python3
"""Detecta piezas oficiales y verifica su vigencia por OCR y legal PSA.

Si falta información o hay incertidumbre, falla sin sustituir el manifiesto.
Esta tarea sólo actualiza imágenes, no interpreta ni publica cuotas bancarias.
"""
import hashlib
import io
import json
import re
import subprocess
import unicodedata
import urllib.request
from datetime import date, datetime
from pathlib import Path
from zoneinfo import ZoneInfo

from PIL import Image
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'promociones-financiacion'
PROMO = 'https://tienda.psa.com.ar/promociones_vigentes'
MESES = {'enero':1,'febrero':2,'marzo':3,'abril':4,'mayo':5,'junio':6,'julio':7,'agosto':8,'septiembre':9,'octubre':10,'noviembre':11,'diciembre':12}


def norm(txt):
    return ''.join(c for c in unicodedata.normalize('NFD', txt.lower()) if unicodedata.category(c) != 'Mn')


def vigencia_ocr(txt):
    # Fallar ante formatos inesperados, no deducir una fecha.
    txt = re.sub(r'\s+', ' ', norm(txt))
    m = re.search(r'desde\s+el\s+(?:lunes|martes|miercoles|jueves|viernes|sabado|domingo)\s+(\d{1,2})[^\d]{0,12}hasta\s+el\s+(?:lunes|martes|miercoles|jueves|viernes|sabado|domingo)\s+(\d{1,2})\s+de\s+([a-z]+)\s+de\s+(20\d\d)', txt)
    if not m or m.group(3) not in MESES:
        raise ValueError('vigencia no reconocida en imagen')
    start, end, month, year = int(m.group(1)), int(m.group(2)), MESES[m.group(3)], int(m.group(4))
    a, b = date(year, month, start), date(year, month, end)
    if a > b or (b-a).days > 45:
        raise ValueError('rango ambiguo o excesivo')
    return a, b


def leer(url):
    req = urllib.request.Request(url, headers={'User-Agent':'APPI-promociones/1.0'})
    with urllib.request.urlopen(req, timeout=40) as r:
        data = r.read(10_000_001)
    if len(data) > 10_000_000:
        raise ValueError('archivo demasiado grande')
    return data


def ocr_cabecera(raw, modo):
    with Image.open(io.BytesIO(raw)) as im:
        im.verify()
    with Image.open(io.BytesIO(raw)) as im:
        im = im.convert('RGB').crop((0, 0, im.width, round(im.height * .17)))
        buf = io.BytesIO(); im.save(buf, format='PNG')
    r = subprocess.run(['tesseract', 'stdin', 'stdout', '-l', 'spa', '--psm', str(modo)], input=buf.getvalue(), capture_output=True, timeout=40, check=True)
    return r.stdout.decode('utf-8', errors='replace')


def main():
    html = leer(PROMO).decode('utf-8', errors='replace')
    urls = list(dict.fromkeys(u for u in re.findall(r'https://[^"\'\s<>]+\.(?:jpg|jpeg|png)', html, re.I) if 'resumidas' in u.lower()))
    pdfs = re.findall(r'https://[^"\'\s<>]+legales[^"\'\s<>]+\.pdf', html, re.I)
    if not urls or not pdfs:
        raise SystemExit('No se encontraron las piezas y legales oficiales; revisión necesaria')
    legal = ' '.join((p.extract_text() or '') for p in PdfReader(io.BytesIO(leer(pdfs[0]))).pages)
    legal = re.sub(r'\s+', ' ', norm(legal))
    hoy = datetime.now(ZoneInfo('America/Argentina/Buenos_Aires')).date()
    imagenes, vistos, archivos = [], set(), []
    for url in urls:
        raw = leer(url)
        sha = hashlib.sha256(raw).hexdigest()
        if sha in vistos: continue
        vistos.add(sha)
        try:
            a, b = vigencia_ocr(ocr_cabecera(raw, 6))
            # Una pieza que la primera lectura reconoce como vencida nunca se
            # publica; las candidatas vigentes requieren doble lectura.
            if b < hoy:
                continue
            if (a,b) != vigencia_ocr(ocr_cabecera(raw, 11)):
                raise ValueError('dos lecturas OCR no coinciden')
        except Exception as exc:
            raise SystemExit(f'No se pudo verificar vigencia de {url}: {exc}') from exc
        if b < hoy: continue
        mes = next(k for k,v in MESES.items() if v == b.month)
        # Corroborar AMBOS extremos dentro de un mismo período del legal.
        # Si no hay correspondencia clara no publicar la pieza.
        largo = re.search(r'(?<!\d)' + str(a.day) + r'(?!\d).{0,100}?(?<!\d)' + str(b.day) + r'(?!\d)\s+de\s+' + mes + r'\s+de\s+' + str(b.year), legal)
        corto = re.search(r'(?<!\d)0?' + str(a.day) + r'[/\-]0?' + str(a.month) + r'[/\-]' + str(a.year) + r'.{0,25}?(?<!\d)0?' + str(b.day) + r'[/\-]0?' + str(b.month) + r'[/\-]' + str(b.year), legal)
        if not (largo or corto):
            raise SystemExit(f'El período {a} a {b} no está confirmado por los legales')
        nombre = ('Provinciales' if 'provincial' in url.lower() else 'Nacionales')
        path = f'promociones-financiacion/pieza-{sha[:20]}.jpg'
        # Los jpg se conservan tal cual: el usuario comparte la pieza original.
        if not url.lower().endswith(('.jpg','.jpeg')):
            raise SystemExit(f'Formato no admitido para publicación: {url}')
        imagenes.append({'nombre':f'Promociones {nombre}', 'archivo':path, 'desde':a.isoformat(), 'hasta':b.isoformat(), 'fuente':url, 'sha256':sha})
        archivos.append((ROOT / path, raw))
    if not imagenes:
        raise SystemExit('No se encontraron piezas vigentes o futuras verificadas')
    DEST.mkdir(exist_ok=True)
    for path, raw in archivos: path.write_bytes(raw)
    manifest = {'fuente':PROMO,'fuente_legal':pdfs[0], 'imagenes':imagenes}
    (DEST / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    print(f'{len(imagenes)} piezas verificadas; vigencia máxima {max(x["hasta"] for x in imagenes)}')

if __name__ == '__main__': main()
