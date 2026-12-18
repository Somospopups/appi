// APPI · Novedades y flyers oficiales de PSA en Acción.
//
// PSA en Acción es la app de mensajería interna de PSA. APPI sólo necesita dos
// cosas de ahí: los CHATS DE DIFUSIÓN (type=BC) que PSA publica como novedades
// oficiales, y los adjuntos (flyers en PDF/IMG) que esos mensajes traen.
//
// Límite estricto de privacidad: esta función NUNCA pide chats privados ni de
// grupo. Sólo se consulta `?type=BC` y sólo se devuelven los mensajes de esos
// chats. No se guarda nada en Supabase: la respuesta va directo al navegador
// que hizo la consulta, con la misma cuenta APPI que aportó las credenciales.
//
// Autenticación PSA: mismo par de credenciales que MI PSA (centro + número de
// distribuidor + clave). La app oficial las manda a /api/auth/token-auth/ y
// recibe un JWT que se refresca con /api/auth/token-refresh/.
//
// POST /functions/v1/psa-en-accion
// body: { center, number, password, accion?: 'novedades' | 'flyers' | 'perfil' }
// resp: { ok, chats, flyers } | { ok:false, error }

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.8';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const jsonHeaders = { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' };
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: jsonHeaders });

const PSA = 'https://psaenaccion.psa.com.ar';
const UA = 'APPI-novedades/1.0';
const MAX_CHATS = 50;
const MAX_MENSAJES = 200;
const MAX_PAGINAS = 6;

type Json = Record<string, unknown>;

function pick(obj: Json | null | undefined, keys: string[]): unknown {
  if (!obj) return undefined;
  for (const k of keys) if (obj[k] !== undefined && obj[k] !== null) return obj[k];
  return undefined;
}

function str(v: unknown): string {
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return String(v);
  return '';
}

/** DRF devuelve `{count, results}` o una lista plana según el endpoint. */
function filas(data: unknown): Json[] {
  if (Array.isArray(data)) return data as Json[];
  if (data && typeof data === 'object') {
    const r = (data as Json).results;
    if (Array.isArray(r)) return r as Json[];
  }
  return [];
}

async function api(ruta: string, token: string, init: RequestInit = {}): Promise<unknown> {
  const res = await fetch(PSA + ruta, {
    ...init,
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
    headers: {
      Authorization: 'Bearer ' + token,
      Accept: 'application/json',
      'User-Agent': UA,
      ...(init.headers || {}),
    },
  });
  const texto = await res.text();
  let cuerpo: unknown = null;
  try { cuerpo = texto ? JSON.parse(texto) : null; } catch { cuerpo = null; }
  if (!res.ok) {
    const detalle = str(pick(cuerpo as Json, ['detail', 'non_field_errors', 'error'])) ||
      (Array.isArray((cuerpo as Json | null)?.non_field_errors)
        ? ((cuerpo as Json).non_field_errors as string[]).join(' ')
        : '') || ('HTTP ' + res.status);
    throw new Error('PSA en Acción ' + ruta + ': ' + detalle);
  }
  return cuerpo;
}

// El paginador jamás confía en una URL externa ni cambia de recurso.
// En el listado exige que cada página conserve el filtro exclusivo BC.
async function paginas(ruta: string, token: string, limite: number, soloDifusion = false): Promise<{ items: Json[]; incompleto: boolean }> {
  const original = new URL(PSA + ruta), items: Json[] = [], visitadas = new Set<string>();
  let siguiente: string | null = original.href;
  for (let pagina = 0; siguiente && pagina < MAX_PAGINAS && items.length < limite; pagina++) {
    const u = new URL(siguiente, original.href);
    if (u.origin !== PSA || u.username || u.password || u.pathname !== original.pathname || (soloDifusion && u.searchParams.get('type') !== 'BC') || visitadas.has(u.href)) {
      return { items, incompleto: true };
    }
    visitadas.add(u.href);
    const respuesta = await api(u.pathname + u.search, token);
    const lista = filas(respuesta), disponibles = limite - items.length;
    items.push(...lista.slice(0, disponibles));
    if (lista.length > disponibles) return { items, incompleto: true };
    const next = respuesta && typeof respuesta === 'object' && !Array.isArray(respuesta) ? (respuesta as Json).next : null;
    siguiente = typeof next === 'string' && next ? new URL(next, u.href).href : null;
  }
  return { items, incompleto: !!siguiente };
}

/** Login con las credenciales de MI PSA. Nunca se registra la clave. */
async function login(center: string, number: string, password: string): Promise<string> {
  const res = await fetch(PSA + '/api/auth/token-auth/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': UA },
    body: JSON.stringify({ centro_id: center, dip_id: number, password }),
  });
  const texto = await res.text();
  let cuerpo: Json | null = null;
  try { cuerpo = texto ? (JSON.parse(texto) as Json) : null; } catch { cuerpo = null; }
  if (!res.ok) {
    const detalle = str(pick(cuerpo, ['detail'])) ||
      (Array.isArray(cuerpo?.non_field_errors) ? (cuerpo!.non_field_errors as string[]).join(' ') : '') ||
      ('HTTP ' + res.status);
    throw new Error('Credenciales PSA en Acción rechazadas: ' + detalle);
  }
  const token = str(pick(cuerpo, ['access', 'token']));
  if (!token) throw new Error('PSA en Acción no devolvió token de sesión.');
  return token;
}

type Adjunto = { tipo: string; url: string };

/** Sólo adjuntos de imagen o PDF: es lo que APPI muestra como flyer. */
function adjuntoDe(m: Json): Adjunto | null {
  const crudo = pick(m, ['file', 'archivo', 'media', 'attachment', 'imagen', 'image', 'pdf', 'url', 'content']);
  const url = typeof crudo === 'string' ? crudo : str(pick((crudo as Json) || {}, ['url', 'file', 'path']));
  if (!url) return null;
  const abs = url.startsWith('http') ? url : PSA + (url.startsWith('/') ? '' : '/') + url;
  const bajo = abs.toLowerCase();
  if (bajo.endsWith('.pdf')) return { tipo: 'PDF', url: abs };
  if (/\.(png|jpe?g|webp|gif)(\?|$)/.test(bajo)) return { tipo: 'IMG', url: abs };
  // El tipo del mensaje manda cuando la extensión no está en la URL.
  const tipoMsg = str(pick(m, ['type', 'tipo', 'message_type'])).toUpperCase();
  if (tipoMsg === 'PDF' || tipoMsg === 'IMG') return { tipo: tipoMsg, url: abs };
  return null;
}

function textoDe(m: Json): string {
  const t = pick(m, ['text', 'mensaje', 'body', 'contenido', 'content', 'message']);
  return typeof t === 'string' ? t.trim().slice(0, 20000) : '';
}

function fechaDe(m: Json): string {
  return str(pick(m, ['created_at', 'fecha', 'date', 'timestamp', 'sent_at']));
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ ok: false, error: 'Método no permitido' }, 405);

  // La función nunca acepta credenciales PSA de otro perfil APPI, aunque un
  // cliente modificado ignore los controles del navegador.
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRole = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceRole) return json({ ok: false, error: 'Servicio no configurado.' }, 503);
  const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!jwt) return json({ ok: false, error: 'Iniciá sesión en APPI.' }, 401);
  const supabase = createClient(supabaseUrl, serviceRole, { auth: { autoRefreshToken: false, persistSession: false } });
  let dipCuenta = '';
  try {
    const { data, error } = await supabase.auth.getUser(jwt);
    if (error || !data.user) return json({ ok: false, error: 'Sesión APPI no válida.' }, 401);
    const { data: perfil } = await supabase.from('appi_perfiles').select('user_id,rol,activo,membresia_vence,dip').eq('user_id', data.user.id).maybeSingle();
    const venc = perfil?.membresia_vence ? new Date(perfil.membresia_vence).getTime() : 0;
    if (!perfil || perfil.rol !== 'usuario' || perfil.activo !== true || !Number.isFinite(venc) || venc <= Date.now()) return json({ ok: false, error: 'Tu cuenta no está activa.' }, 403);
    dipCuenta = String(perfil.dip || '');
  } catch (_) { return json({ ok: false, error: 'No se pudo verificar la sesión APPI.' }, 401); }

  let body: Json = {};
  try { body = (await req.json()) as Json; } catch { body = {}; }

  const center = str(body.center).replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  const number = str(body.number).replace(/\D/g, '');
  const password = str(body.password);
  const accion = str(body.accion) || 'novedades';

  if (!center || !number || !password) {
    return json({ ok: false, error: 'Faltan credenciales PSA (centro, número y clave).' }, 400);
  }

  const normal = (v: unknown) => String(v || '').replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  const partes = dipCuenta.split('-');
  if (partes.length !== 2 || !normal(partes[0]) || !normal(partes[1]) || normal(partes[0]) !== normal(center) || normal(partes[1]) !== normal(number)) {
    return json({ ok: false, error: 'La cuenta PSA no coincide con esta cuenta APPI.' }, 403);
  }

  try {
    const token = await login(center, number, password);

    if (accion === 'perfil') {
      const perfil = await api('/api/auth/profile/', token).catch(() => null);
      return json({ ok: true, perfil });
    }

    // Único listado que esta función consulta: chats de difusión (BC).
    const listado = await paginas('/api/chat/chats/?type=BC', token, MAX_CHATS, true);
    const chats = listado.items;
    const flyers: Adjunto[] = [];
    const salida: Json[] = [];

    for (const c of chats) {
      const id = str(pick(c, ['id', 'chat_id']));
      const nombre = str(pick(c, ['name', 'title', 'chat_name', 'nombre', 'subject'])) || 'Novedad PSA';
      const mensajes: Json[] = [];
      let detalle = '';
      if (id) {
        try {
          const pagina = await paginas('/api/chat/chats/' + encodeURIComponent(id) + '/messages/', token, MAX_MENSAJES);
          if (pagina.incompleto) detalle = 'La consulta no incluyó todos los mensajes.';
          for (const m of pagina.items) {
            const adj = adjuntoDe(m);
            if (adj && flyers.length < MAX_CHATS * MAX_MENSAJES) flyers.push(adj);
            mensajes.push({
              fecha: fechaDe(m),
              texto: textoDe(m),
              tipo: str(pick(m, ['type', 'tipo', 'message_type'])),
              adjunto: adj,
            });
          }
        } catch (e) {
          detalle = e instanceof Error ? e.message : String(e);
        }
      }
      salida.push({ id, nombre, mensajes, detalle });
    }

    return json({ ok: true, accion, chats: salida, flyers, incompleto: listado.incompleto });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    // Nunca devolvemos la clave: sólo el mensaje del servicio.
    return json({ ok: false, error: msg }, 401);
  }
});
