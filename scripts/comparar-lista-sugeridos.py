#!/usr/bin/env python3
"""Cotejo sin escritura de catálogo contra el PDF público sugeridos de PSA.

No usa SKU para hacer el cruce porque PSA reutiliza algunos SKU en distintas
presentaciones. Los resultados pendientes no se interpretan como verificados.
"""
import importlib.util
import json
import re
from datetime import datetime
from zoneinfo import ZoneInfo
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('builder_psa', ROOT / 'tools/build-ganancias-psa.py')
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)


def comparar(catalogo, sugeridos):
    elegibles = [p for p in catalogo if p.get('grupo') not in ('packs', 'ingreso') and p.get('nombre')]
    keys = [builder.tokens(builder.nombre_base(p['nombre'])) for p in elegibles]
    repetidos = Counter(keys)
    resultados = []
    for p, key in zip(elegibles, keys):
        fila = sugeridos.get(key) or {}
        precio = fila.get('publico')
        if not key or repetidos[key] != 1 or not isinstance(precio, (int,float)) or precio <= 0:
            estado = 'sin_verificar'
        elif float(precio) != float(p.get('precio') or 0):
            estado = 'diferencia'
        else:
            estado = 'coincide'
        resultados.append({'nombre':p['nombre'], 'sku':p.get('sku'), 'estado':estado,
                           'catalogo':p.get('precio'), 'pdf':precio})
    return resultados


def ambiguos_pdf(txt):
    from collections import defaultdict
    nombres = defaultdict(set)
    for line in txt.splitlines():
        if '$' not in line: continue
        head = line.split('$')[0].strip()
        m = re.match(r'^(.*?)\s*(\d[\d.]*(?:,\d{2})?)\s*$', head)
        if not m: continue
        nombre = builder.nombre_base(m.group(1).strip())
        key = builder.tokens(nombre)
        if key and nombre: nombres[key].add(nombre.lower())
    return {key for key, valores in nombres.items() if len(valores) > 1}


def aplicar(catalogo, sugeridos, ambiguos, fecha):
    productos = catalogo.get('productos') or []
    individuales = [p for p in productos if p.get('grupo') not in ('packs','ingreso') and p.get('nombre')]
    claves = [builder.tokens(builder.nombre_base(p['nombre'])) for p in individuales]
    conteo = Counter(claves)
    verificados = 0
    for p in productos:
        key = builder.tokens(builder.nombre_base(p.get('nombre') or ''))
        row = sugeridos.get(key) or {}
        valor = row.get('publico')
        valido = (p.get('grupo') not in ('packs','ingreso') and bool(key) and conteo[key] == 1 and key not in ambiguos
                  and isinstance(valor, (int,float)) and valor > 0)
        p['precio_verificado_pdf'] = bool(valido)
        p['canje_verificado_pdf'] = False
        if not valido: continue
        p['precio'] = valor
        p['lista'] = valor
        canje = row.get('publico_canje')
        if isinstance(canje, (int,float)) and 0 < canje < valor:
            p['plan_canje'] = canje
            p['canje_verificado_pdf'] = True
        verificados += 1
    if len(individuales) < 100 or verificados / len(individuales) < .9:
        raise ValueError(f'Cobertura insuficiente del PDF: {verificados}/{len(individuales)}')
    catalogo['cotejo_pdf'] = {'fecha':fecha,'verificados':verificados,'individuales':len(individuales),
                               'sin_verificar':len(productos)-verificados,'fuente':builder.URL_SUGER}
    return catalogo


def main():
    import sys
    catpath = ROOT/'psa-catalogo.json'
    cat = json.loads(catpath.read_text(encoding='utf-8'))
    raw = builder.bajar(builder.URL_SUGER)
    txt = builder.texto_pdf(raw)
    sugeridos = builder.parsear_sugeridos(txt)
    if len(sugeridos) < 200 or not builder.mes_nombre(txt):
        raise SystemExit('PDF incompleto o no interpretable; no se valida la lista')
    filas = comparar(cat.get('productos', []), sugeridos)
    conteo = Counter(f['estado'] for f in filas)
    print('Fuente oficial:', builder.URL_SUGER)
    print('Vigencia indicada en PDF:', builder.mes_nombre(txt))
    print('Cotejo de productos individuales:', dict(conteo))
    print('Packs e ingreso: no cotejados por este método')
    for f in filas:
        if f['estado'] != 'coincide': print(f['estado'],f['sku'],f['nombre'], f['catalogo'],f['pdf'])
    if '--actualizar' in sys.argv:
        ahora = datetime.now(ZoneInfo('America/Argentina/Buenos_Aires')).date().isoformat()
        actualizado = aplicar(cat, sugeridos, ambiguos_pdf(txt), ahora)
        catpath.write_text(json.dumps(actualizado,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
        print('Cotejo aplicado:',actualizado['cotejo_pdf'])

if __name__ == '__main__': main()
