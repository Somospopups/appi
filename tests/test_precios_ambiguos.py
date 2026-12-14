import json
import unittest
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
class PreciosAmbiguos(unittest.TestCase):
    def test_no_asigna_un_costo_a_varias_presentaciones(self):
        cat = json.loads((ROOT / 'psa-catalogo.json').read_text(encoding='utf-8'))
        datos = json.loads((ROOT / 'psa-ganancias.json').read_text(encoding='utf-8'))['productos']
        nombres = defaultdict(set)
        for p in cat['productos']:
            if p.get('sku') and p.get('nombre'):
                nombres[p['sku']].add(p['nombre'])
        ambiguos = {sku for sku, valores in nombres.items() if len(valores) > 1}
        self.assertIn('612050360', ambiguos)
        for sku in ambiguos:
            with self.subTest(sku=sku):
                self.assertIsNone(datos[sku]['publico'])
                self.assertIsNone(datos[sku]['costos'])

if __name__ == '__main__': unittest.main()
