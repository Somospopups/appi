/* Novedades y flyers oficiales de PSA en Acción.
 *
 * Límite acordado: sólo los chats de difusión (type=BC) que PSA publica como
 * novedades oficiales, con sus adjuntos en PDF/IMG. Esta pieza jamás pide ni
 * muestra conversaciones privadas ni de grupo: ese filtro vive en la función
 * de Supabase, no acá.
 *
 * Usa las mismas credenciales que MI PSA (conexión única) y no guarda nada
 * nuevo en el dispositivo.
 */
(function () { 'use strict';
  var V = '?v=942';
  var CARGANDO = null;
  var CACHE = null;
  var GENERACION = 0;

  function propietario() {
    try { return String(window.APPIConexionPSA && window.APPIConexionPSA.owner() || ''); } catch (e) { return ''; }
  }
  function mismaConexion(owner, original) {
    try { return !!owner && propietario() === owner && !!(window.APPIConexionPSA && window.APPIConexionPSA.coincideGuardada(original)); } catch (e) { return false; }
  }
  function limpiar() {
    GENERACION++; CACHE = null; CARGANDO = null;
    var body = document.getElementById('psaNovedadesBody');
    var wrap = document.getElementById('psaNovedadesWrap');
    if (body) { body.innerHTML = ''; body.hidden = true; }
    if (wrap) wrap.hidden = !creds();
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function cfg() {
    try { return (window.APPI_AUTH && window.APPI_AUTH.url && window.APPI_AUTH.anonKey) ? window.APPI_AUTH : null; } catch (e) { return null; }
  }
  function creds() {
    try {
      var c = window.APPIConexionPSA && window.APPIConexionPSA.get();
      return (c && c.center && c.number && c.password) ? c : null;
    } catch (e) { return null; }
  }
  function token() {
    try { return (window.APPIAuth && window.APPIAuth.accessToken && window.APPIAuth.accessToken()) || ''; } catch (e) { return ''; }
  }

  function cargar(cb) {
    var owner = propietario();
    var c = cfg();
    var psa = creds();
    if (!c) { cb('sin-config'); return; }
    if (!owner || !psa || !mismaConexion(owner, psa)) { cb('sin-credencial'); return; }
    if (CACHE && CACHE.owner === owner && mismaConexion(owner, CACHE.credencial)) { cb(null, CACHE.datos); return; }
    if (CARGANDO && CARGANDO.owner === owner && mismaConexion(owner, CARGANDO.credencial)) return;
    var intento = { owner: owner, credencial: psa, generacion: GENERACION };
    CARGANDO = intento;
    function vigente() { return intento.generacion === GENERACION && mismaConexion(owner, psa); }
    function terminar() { if (CARGANDO === intento) CARGANDO = null; }
    fetch(c.url + '/functions/v1/psa-en-accion' + V, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: c.anonKey, Authorization: 'Bearer ' + (token() || c.anonKey) },
      body: JSON.stringify({ center: psa.center, number: psa.number, password: psa.password, accion: 'novedades' })
    }).then(function (r) {
      return r.json().then(function (j) { return { ok: r.ok, j: j }; });
    }).then(function (res) {
      terminar();
      if (!vigente()) return;
      if (!res.ok || !res.j || res.j.ok === false) {
        cb((res.j && res.j.error) || 'No se pudieron leer las novedades de PSA.');
        return;
      }
      CACHE = { owner: owner, credencial: psa, datos: res.j };
      cb(null, CACHE.datos);
    }).catch(function () {
      terminar();
      if (vigente()) cb('Sin conexión con PSA en Acción.');
    });
  }

  function htmlVacio(motivo) {
    if (motivo === 'sin-credencial') {
      return '<p style="margin:0 0 8px">Conectá tu cuenta de MI PSA una sola vez y APPI trae las novedades oficiales de PSA en Acción.</p>' +
        '<button type="button" class="btn" data-psa-conectar>Conectar MI PSA</button>';
    }
    return '<p style="margin:0">' + esc(motivo || 'Cargando novedades…') + '</p>';
  }

  function htmlDatos(j) {
    var chats = (j && j.chats) || [];
    var flyers = (j && j.flayers) || (j && j.flyers) || [];
    if (!chats.length) return '<p style="margin:0">PSA no tiene novedades de difusión publicadas por ahora.</p>';
    var out = '';
    chats.forEach(function (c) {
      var ms = (c && c.mensajes) || [];
      var conTexto = ms.filter(function (m) { return m && m.texto; });
      var adj = [];
      ms.forEach(function (m) { if (m && m.adjunto) adj.push(m.adjunto); });
      if (!conTexto.length && !adj.length) return;
      out += '<div style="margin:0 0 12px">' +
        '<b>' + esc((c && c.nombre) || 'Novedad PSA') + '</b>';
      conTexto.slice(0, 4).forEach(function (m) {
        out += '<p style="margin:4px 0 0">' + esc(m.texto) + (m.fecha ? ' <small style="color:#7a7a85">· ' + esc(String(m.fecha).slice(0, 10)) + '</small>' : '') + '</p>';
      });
      adj.slice(0, 4).forEach(function (a) {
        out += '<p style="margin:6px 0 0"><a href="' + esc(a.url) + '" target="_blank" rel="noopener noreferrer">📎 Ver flyer (' + esc(a.tipo) + ')</a></p>';
      });
      out += '</div>';
    });
    if (flyers.length) {
      out += '<div style="margin:4px 0 0"><b>Flyers oficiales</b>' +
        flyers.slice(0, 8).map(function (a) {
          return '<p style="margin:4px 0 0"><a href="' + esc(a.url) + '" target="_blank" rel="noopener noreferrer">📎 ' + esc(a.tipo) + '</a></p>';
        }).join('') + '</div>';
    }
    return out || '<p style="margin:0">Sin novedades nuevas.</p>';
  }

  function pintar(motivo, datos) {
    var body = document.getElementById('psaNovedadesBody');
    if (!body) return;
    body.innerHTML = motivo ? htmlVacio(motivo) : htmlDatos(datos);
    var btn = body.querySelector('[data-psa-conectar]');
    if (btn) btn.onclick = function () { try { window.APPIOnboarding && window.APPIOnboarding.abrir && window.APPIOnboarding.abrir(); } catch (e) {} };
  }

  function abrir() {
    var wrap = document.getElementById('psaNovedadesWrap');
    if (wrap) wrap.hidden = false;
    pintar('Cargando novedades…', null);
    cargar(function (err, datos) { pintar(err, datos); });
  }

  function init() {
    var wrap = document.getElementById('psaNovedadesWrap');
    var head = document.getElementById('psaNovedadesHead');
    if (!wrap || !head || wrap._bind) return;
    wrap._bind = true;
    head.onclick = function () {
      var body = document.getElementById('psaNovedadesBody');
      var abierto = body && !body.hidden;
      if (abierto) { body.hidden = true; return; }
      if (body) body.hidden = false;
      abrir();
    };
    // Se muestra sólo cuando hay credencial PSA conectada.
    if (creds()) wrap.hidden = false;
    document.addEventListener('appi-psa-conectada', limpiar);
    document.addEventListener('appi-psa-desconectada', limpiar);
    window.addEventListener('appi-auth-change', limpiar);
    window.addEventListener('appi-person-change', limpiar);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.APPINovedadesPSA = { abrir: abrir, recargar: function () { limpiar(); abrir(); } };
})();
