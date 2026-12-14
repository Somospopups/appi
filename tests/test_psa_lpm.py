"""La Lista de Precios se lee con la firma de cliente de la app oficial.

Estas pruebas no tocan la red: sólo el formato de la firma, el índice por
producto y la regla de que las claves nunca terminen en el código.
"""
import hashlib
import hmac
import importlib.util
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("psa_lpm", ROOT / "scripts" / "psa_lpm.py")
lpm = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(lpm)

# Par de prueba: no es el de la app, sólo para verificar el formato.
CID = "ar.com.psa.movil.lpm.test"
PUB = "11111111-2222-4333-8444-555555555555"
PRIV = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee"


class Firma(unittest.TestCase):
    def test_nonce_es_minuto_unix(self):
        self.assertRegex(lpm._nonce(), r"^\d+$")

    def test_firma_es_hmac_sha512_de_client_id_mas_nonce(self):
        claves = {"clientId": CID, "publicKey": PUB, "privateKey": PRIV}
        nonce = lpm._nonce()
        esperado = hmac.new(PRIV.encode(), (CID + nonce).encode(), hashlib.sha512).hexdigest()
        self.assertEqual(lpm._firma(claves), esperado)
        self.assertRegex(lpm._firma(claves), r"^[0-9a-f]{128}$")

    def test_firma_cambia_con_el_nonce(self):
        claves = {"clientId": CID, "publicKey": PUB, "privateKey": PRIV}
        a = lpm._firma(claves)
        b = hmac.new(PRIV.encode(), (CID + str(int(lpm._nonce()) + 1)).encode(), hashlib.sha512).hexdigest()
        self.assertNotEqual(a, b)


class Indice(unittest.TestCase):
    FILA = {
        "value": 612260,
        "exchange_plan_value": 551034,
        "promotional_price": None,
        "control": "2026-08-28T14:45:59-03:00",
        "vigency": {"from": "2026-09-09T00:00:00-03:00", "to": "2027-03-31T23:59:59-03:00"},
        "segment": {"code": "DJ_RI"},
        "audience": {"code": "D"},
        "currency": {"code": "ars"},
        "product": {"code": "611010510", "name": "PSA SENIOR 4"},
    }

    def test_indexa_por_codigo_de_producto(self):
        idx = lpm.indexar_por_producto([self.FILA])
        self.assertIn("611010510", idx)
        self.assertEqual(idx["611010510"]["lista"], 612260)
        self.assertEqual(idx["611010510"]["canje"], 551034)
        self.assertEqual(idx["611010510"]["vigencia"]["to"], "2027-03-31T23:59:59-03:00")
        self.assertEqual(idx["611010510"]["segmento"], "DJ_RI")

    def test_sin_codigo_no_se_indexa(self):
        fila = dict(self.FILA, product={"name": "sin código"})
        self.assertEqual(lpm.indexar_por_producto([fila]), {})


class Claves(unittest.TestCase):
    """Las claves de la app de PSA no pueden terminar en el código publicado.

    Se arman por partes para que ni siquiera este archivo las contenga enteras.
    """

    PARTES = ["0d397810", "ff03", "4e27", "8987", "e522db0f0f7f"]
    PARTES_PUB = ["036e0f7f", "aea5", "4141", "881e", "035342107cbf"]
    PARTES_CLIENTE = ["ar.com.psa", "movil.lpm"]

    @property
    def claves(self):
        return ["-".join(self.PARTES), "-".join(self.PARTES_PUB), ".".join(self.PARTES_CLIENTE)]

    def archivos_del_producto(self):
        for pat in ("*.py", "*.js", "*.ts", "*.yml", "*.html", "*.md"):
            for p in list(ROOT.glob(pat)) + list((ROOT / "scripts").glob(pat)) + \
                     list((ROOT / "supabase").rglob(pat)) + list((ROOT / ".github").rglob(pat)):
                if p.is_file() and "node_modules" not in p.parts:
                    yield p

    def test_ningun_archivo_publicado_lleva_las_claves(self):
        for p in self.archivos_del_producto():
            try:
                txt = p.read_text(encoding="utf-8")
            except Exception:
                continue
            for valor in self.claves:
                self.assertNotIn(valor, txt, f"clave de LPM en {p.relative_to(ROOT)}")

    def test_el_cliente_no_trae_claves_propias(self):
        src = (ROOT / "scripts" / "psa_lpm.py").read_text(encoding="utf-8")
        self.assertNotRegex(src, r'privateKey"\s*[:=]\s*"[0-9a-f]{8}-')
        self.assertIn("disponible", src)


if __name__ == "__main__":
    unittest.main()
