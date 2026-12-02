import importlib.util
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('updater', ROOT / 'scripts/actualizar-precios-psa.py')
updater = importlib.util.module_from_spec(spec)
spec.loader.exec_module(updater)

class PruebasActualizacion(unittest.TestCase):
    def test_sin_catalogo_no_se_finge_fecha_nueva(self):
        with patch.dict(os.environ, {'APPI_SOLO_PRECIOS': '1'}, clear=True), \
             patch.object(updater, 'graphql_catalogo', return_value=[]), \
             patch.object(updater, 'OUT_CAT', Path('/no-existe-nunca-catalogo.json')):
            with self.assertRaisesRegex(SystemExit, 'sin cambiar su fecha'):
                updater.main()

    def test_rechaza_edicion_con_pdf_modificado(self):
        import json
        from hashlib import sha256
        with tempfile.TemporaryDirectory() as tmp:
            archivo = Path(tmp) / 'verificados.json'
            archivo.write_text(json.dumps({'legales.pdf': {'bancos': [], 'verificacion_fuentes': {'pdf_sha256': sha256(b'original').hexdigest(), 'imagenes_sha256': {}}}}))
            with patch.object(updater, 'PLANES_VERIFICADOS', archivo), \
                 patch.object(updater, 'get', return_value='https://contenidos.psa.com.ar/legales.pdf'), \
                 patch.object(updater, 'get_bytes', return_value=b'alterado'):
                with self.assertRaisesRegex(RuntimeError, 'PDF legal cambió'):
                    updater.extraer_planes()

    def test_solo_planes_no_pide_catalogo(self):
        with tempfile.TemporaryDirectory() as tmp, \
             patch.dict(os.environ, {'APPI_SOLO_PLANES': '1'}, clear=True), \
             patch.object(updater, 'OUT_PLAN', Path(tmp) / 'planes.json'), \
             patch.object(updater, 'extraer_planes', return_value={'bancos': [], 'vigencia': 'prueba'}), \
             patch.object(updater, 'graphql_catalogo', side_effect=AssertionError('no debe ejecutarse')):
            updater.main()
            self.assertTrue(updater.OUT_PLAN.exists())

if __name__ == '__main__':
    unittest.main()
