import importlib.util
import json
from pathlib import Path
import unittest
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('updater_lpm',ROOT/'scripts/actualizar-precios-psa.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class FakeLPM:
 def disponible(self):return True
 def precios(self):return [{'product':{'code':'123'},'value':100}]
 def indexar_por_producto(self,filas):return {'123':{'lista':100}}
 def catalogos(self):return [{'code':'AR-TEST','vigency':{'to':'2099-01-01'}}]
class Packs(unittest.TestCase):
 def test_no_confunde_pack_con_primer_componente(self):
  anterior=m.módulo_lpm;m.módulo_lpm=lambda:FakeLPM()
  try:
   p=[{'sku':'123','grupo':'Purificadores'},{'sku':'PACK-ABC','grupo':'packs','items_skus':['123'],'lpm':{'lista':100}},{'sku':'ING-ABC','grupo':'ingreso','items_skus':['123']},{'sku':'NO-COINCIDE','grupo':'otros','items_skus':['123']}]
   meta=m.aplicar_lpm(p,'1-Ene-2026');self.assertEqual(p[0]['lpm']['lista'],100)
   for x in p[1:]:self.assertNotIn('lpm',x)
   self.assertEqual(meta['productos'],1)
  finally:m.módulo_lpm=anterior
 def test_catalogo_no_muestra_lpm_de_componentes_como_precio_de_pack(self):
  d=json.loads((ROOT/'psa-catalogo.json').read_text(encoding='utf8'))
  self.assertFalse([p['nombre'] for p in d['productos'] if p.get('grupo') in ('packs','ingreso') and p.get('lpm')])
  self.assertEqual(d['lpm']['productos'],sum(1 for p in d['productos'] if p.get('lpm')))
if __name__=='__main__':unittest.main()
