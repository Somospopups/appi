import importlib.util
import unittest
from datetime import date
from pathlib import Path
from unittest.mock import patch
from types import SimpleNamespace

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('imagenes', ROOT / 'scripts/actualizar-imagenes-financiacion.py')
m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)

class ImagenesTest(unittest.TestCase):
    def test_extrae_vigencia_explicita(self):
        self.assertEqual(m.vigencia_ocr('Desde el martes 1° hasta el jueves 10 de diciembre de 2026'), (date(2026,12,1), date(2026,12,10)))
    def test_rechaza_formatos_ambiguos(self):
        for s in ['', 'Hasta el 10 de diciembre', 'Desde el lunes 29 hasta el martes 4 de diciembre de 2026']:
            with self.assertRaises(ValueError): m.vigencia_ocr(s)
    def test_dos_lecturas_distintas_no_publican(self):
        html=b'https://tienda.psa.com.ar/resumidas-nacionales.jpg https://contenidos.psa.com.ar/legales-1.pdf'
        def leer(url):
            return html if url == m.PROMO else b'archivo'
        pdf = SimpleNamespace(pages=[SimpleNamespace(extract_text=lambda:'del 1 al 10 de diciembre de 2026')])
        ocr = ['Desde el martes 1 hasta el jueves 10 de diciembre de 2026', 'Desde el martes 1 hasta el jueves 11 de diciembre de 2026']
        with patch.object(m,'leer',side_effect=leer), patch.object(m,'PdfReader',return_value=pdf), patch.object(m,'ocr_cabecera',side_effect=ocr), patch.object(m,'date') as fecha, patch.object(m,'datetime') as reloj:
            fecha.side_effect = date
            reloj.now.return_value.date.return_value = date(2026,12,2)
            with self.assertRaisesRegex(SystemExit,'lecturas OCR no coinciden'): m.main()

if __name__ == '__main__': unittest.main()
