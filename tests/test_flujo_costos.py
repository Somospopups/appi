import re
import unittest
from pathlib import Path

class FlujoCostos(unittest.TestCase):
    def test_costos_se_publican_independientemente_de_graphql(self):
        flujo = (Path(__file__).resolve().parents[1] / '.github/workflows/precios-psa.yml').read_text(encoding='utf-8')
        costos = flujo.split('- name: Verificar costos de distribuidor en listas oficiales',1)[1].split('- name:',1)[0]
        self.assertIn('id: costos',costos)
        self.assertIn('python3 tools/build-ganancias-psa.py',costos)
        self.assertIn('COSTOS_RESULT: ${{ steps.costos.outcome }}',flujo)
        self.assertRegex(flujo, r'if \[ "\$COSTOS_RESULT" = success \]; then git add psa-ganancias\.json; fi')
        self.assertIn("steps.costos.outcome == 'failure'",flujo)
        linea = next(x for x in flujo.splitlines() if 'git add psa-precios.json' in x)
        self.assertNotIn('psa-ganancias.json',linea)

if __name__ == '__main__': unittest.main()
