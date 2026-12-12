#!/usr/bin/env python3
"""Programa revisiones frecuentes cerca del vencimiento, sin afirmar éxito.

GitHub Actions despierta cada 15 minutos. El trabajo pesado se hace cada tres
horas normalmente y en cada intento si no hay planes vigentes o vencen hoy o
mañana (calendario de Buenos Aires). GitHub puede retrasar las ejecuciones.
"""
import json
import os
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT=Path(__file__).resolve().parents[1]

def decidir(planes, ahora_utc):
 hoy=ahora_utc.astimezone(ZoneInfo('America/Argentina/Buenos_Aires')).date()
 vigentes=[]; activos=set(); vencidos=set()
 for banco in planes.get('bancos',[]):
  try:
   desde=datetime.strptime(banco['desde'],'%Y-%m-%d').date()
   hasta=datetime.strptime(banco['hasta'],'%Y-%m-%d').date()
   ident=str(banco.get('id') or '').strip()
   if desde<=hoy<=hasta:
    vigentes.append(hasta)
    if ident:activos.add(ident)
   elif hasta<hoy and ident:vencidos.add(ident)
  except (KeyError,TypeError,ValueError):continue
 # El vencimiento más cercano fuerza controles frecuentes, incluso si otros
 # bancos siguen vigentes por más tiempo.
 cercano=not vigentes or min(vigentes)<=hoy+timedelta(days=1) or bool(vencidos-activos)
 regular=ahora_utc.minute<15 and ahora_utc.hour%3==0
 return cercano or regular, cercano

def main():
 try:planes=json.loads((ROOT/'psa-planes.json').read_text(encoding='utf-8'))
 except (OSError,ValueError):planes={}
 ahora=datetime.now(ZoneInfo('UTC'));ejecutar,cercano=decidir(planes,ahora)
 print('Revisar:',ejecutar,'Vencimiento cercano o sin plan:',cercano)
 if os.environ.get('GITHUB_OUTPUT'):
  with open(os.environ['GITHUB_OUTPUT'],'a',encoding='utf-8') as out:out.write('ejecutar='+str(ejecutar).lower()+'\n')
if __name__=='__main__':main()
