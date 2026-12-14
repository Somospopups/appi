#!/usr/bin/env python3
"""Cliente de la Lista de Precios PSA (lpm.psa.com.ar) para APPI.

La API no usa credenciales de distribuidor: la autenticación es la firma de
cliente de la app oficial (HMAC-SHA512 de clientId+nonce con la clave privada
del cliente). Ese juego de claves NO va en este archivo ni en Git ni en el ZIP:

  1. variables de entorno  LPM_CLIENT_ID / LPM_PUBLIC_KEY / LPM_PRIVATE_KEY
     (en CI: secretos del repositorio), o
  2. el archivo local ignorado  tests/.credenciales-lpm.local.json  con las mismas
     tres claves, para corridas en la máquina del distribuidor.

Si falta el juego de claves, `disponible()` devuelve False y el pipeline sigue
andando con la fuente que ya tenía: nunca se inventa un precio.
"""
import hashlib
import hmac
import json
import os
import time
import uuid
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CLAVES_LOCAL = ROOT / "tests" / ".credenciales-lpm.local.json"
BASE = "https://lpm.psa.com.ar/api/v2"
LOGO = "PSA"
PAIS = "AR"
UA = "APPI-lpm/1.0"


def _claves():
    cid = os.environ.get("LPM_CLIENT_ID", "").strip()
    pub = os.environ.get("LPM_PUBLIC_KEY", "").strip()
    priv = os.environ.get("LPM_PRIVATE_KEY", "").strip()
    if cid and pub and priv:
        return {"clientId": cid, "publicKey": pub, "privateKey": priv}
    if CLAVES_LOCAL.exists():
        try:
            datos = json.loads(CLAVES_LOCAL.read_text(encoding="utf-8"))
        except Exception:
            return None
        cid = str(datos.get("clientId") or datos.get("client_id") or "").strip()
        pub = str(datos.get("publicKey") or datos.get("public_key") or "").strip()
        priv = str(datos.get("privateKey") or datos.get("private_key") or "").strip()
        if cid and pub and priv:
            return {"clientId": cid, "publicKey": pub, "privateKey": priv}
    return None


def disponible():
    return _claves() is not None


def _nonce():
    # La app oficial usa el minuto Unix redondeado hacia abajo.
    return str(int(time.time()) // 60)


def _firma(claves):
    base = (claves["clientId"] + _nonce()).encode("utf-8")
    return hmac.new(claves["privateKey"].encode("utf-8"), base, hashlib.sha512).hexdigest()


def get(path, params=None, timeout=60):
    """GET firmado contra lpm.psa.com.ar/api/v2/<path>. Devuelve el JSON."""
    claves = _claves()
    if not claves:
        raise RuntimeError("sin juego de claves LPM (env o tests/.credenciales-lpm.local.json)")
    url = BASE + "/" + path.lstrip("/")
    if params:
        url += "?" + urllib.parse.urlencode({k: v for k, v in params.items() if v not in (None, "")})
    req = urllib.request.Request(
        url,
        headers={
            "x-request-id": str(uuid.uuid4()),
            "x-client-public-key": claves["publicKey"],
            "x-client-signature": _firma(claves),
            "Accept": "application/json",
            "User-Agent": UA,
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        cuerpo = e.read().decode("utf-8", "replace")[:300]
        raise RuntimeError(f"LPM {path} -> HTTP {e.code}: {cuerpo}") from e


def catalogos(logo=LOGO, state="active"):
    """Catálogos de precios vigentes con su rango de vigencia."""
    return get("price/catalogue", {"logo": logo, "state": state})


def precios(logo=LOGO, state="active"):
    """Todos los precios vigentes del catálogo del distribuidor (audiencia D)."""
    return get("price", {"logo": logo, "state": state})


def medios_pago(pais=PAIS):
    """Medios de pago con sus planes de cuotas y tasa.

    El país se manda en minúsculas: `country=AR` devuelve vacío y `country=ar`
    devuelve los 32 medios habilitados en Argentina.
    """
    return get("payment/method", {"country": pais.lower()} if pais else None)


def _codigo_producto(fila):
    prod = fila.get("product") or {}
    return str(prod.get("code") or "").strip()


def indexar_por_producto(lista=None):
    """{código de producto PSA: datos LPM} — el join con psa-catalogo.json."""
    filas = lista if lista is not None else precios()
    out = {}
    for fila in filas:
        cod = _codigo_producto(fila)
        if not cod:
            continue
        out[cod] = {
            "lista": fila.get("value"),
            "canje": fila.get("exchange_plan_value"),
            "promo": fila.get("promotional_price"),
            "control": (fila.get("control") or None),
            "vigencia": fila.get("vigency") or None,
            "segmento": (fila.get("segment") or {}).get("code"),
            "audiencia": (fila.get("audience") or {}).get("code"),
            "moneda": (fila.get("currency") or {}).get("code"),
        }
    return out


def resumen_financiacion(medios=None):
    """Planes de cuotas por entidad/marca, con tasa, para el frontend."""
    filas = medios if medios is not None else medios_pago()
    bancos = []
    for m in filas:
        if not m.get("is_enabled"):
            continue
        opciones = []
        for o in m.get("financing_options") or []:
            if not o.get("is_enabled"):
                continue
            ip = o.get("installments_plan") or {}
            opciones.append(
                {
                    "cuotas": ip.get("payer_installments"),
                    "nombre": ip.get("name"),
                    "codigo": ip.get("code"),
                    "tasa": ip.get("rate"),
                    "tags": ip.get("tags") or [],
                }
            )
        if opciones:
            bancos.append(
                {
                    "codigo": m.get("code"),
                    "nombre": m.get("name"),
                    "tipo": m.get("type"),
                    "marca": m.get("brand"),
                    "planes": opciones,
                }
            )
    return bancos
