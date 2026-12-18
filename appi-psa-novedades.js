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
  var V = '?v=961';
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
    if (body) { body.innerHTML = ''; body.hidden = false; }
    if (wrap) { wrap.classList.remove('open'); wrap.hidden = !creds(); }
    var head = document.getElementById('psaNovedadesHead');
    if (head) head.setAttribute('aria-expanded', 'false');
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
      signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(45000) : undefined,
      headers: { 'Content-Type': 'application/json', apikey: c.anonKey, Authorization: 'Bearer ' + (token() || c.anonKey) },
      body: JSON.stringify({ center: psa.center, number: psa.number, password: psa.password, accion: 'novedades' })
    }).then(function (r) {
      if (r.status === 404) return {ok:false, j:{error:'La función de PSA en Acción aún no está desplegada. Revisá la publicación en Supabase.'}};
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


  // El contenido recibido de un servicio externo no puede decidir qué URLs
  // abrir o descargar: sólo HTTPS de PSA. Nunca se manda la clave a un flyer.
  function urlOficial(raw) {
    try { var u = new URL(String(raw || '')); return u.protocol === 'https:' && (u.hostname === 'psa.com.ar' || u.hostname.endsWith('.psa.com.ar')) ? u.href : ''; } catch (e) { return ''; }
  }
  function flyersUnicos(j) {
    var encontrados = [].concat((j && j.flyers) || (j && j.flayers) || []);
    ((j && j.chats) || []).forEach(function (c) { ((c && c.mensajes) || []).forEach(function (m) { if (m && m.adjunto) encontrados.push(m.adjunto); }); });
    var vistos = Object.create(null), salida = [];
    encontrados.forEach(function (a) {
      var url = a && urlOficial(a.url), tipo = String(a && a.tipo || '').toUpperCase();
      if (!url || (tipo !== 'IMG' && tipo !== 'PDF') || vistos[url]) return;
      vistos[url] = true; salida.push({ url: url, tipo: tipo });
    });
    return salida;
  }
  function galeria(flyers, indices, sinCategoria) {
    if (!indices.length) return '';
    return '<section class="psa-flyers"><h3>' + (sinCategoria ? 'Archivos sin categoría identificada' : 'Flyers para compartir') + '</h3><p>' + (sinCategoria ? 'PSA no indicó a qué categoría pertenecen estos archivos. Revisalos antes de compartir.' : 'Adjunto recibido en este mensaje de PSA. Consultá su vigencia antes de compartir.') + '</p><div class="psa-flyers-grid">' + indices.map(function (i) {
      var f = flyers[i];
      return '<article class="psa-flyer">' + (f.tipo === 'IMG' ? '<img loading="lazy" referrerpolicy="no-referrer" src="' + esc(f.url) + '" alt="Flyer PSA">' : '<div class="psa-flyer-pdf">Documento PDF</div>') +
        '<div class="psa-flyer-acciones"><a href="' + esc(f.url) + '" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/></svg>Abrir</a>' +
        '<button type="button" data-psa-flyer="' + i + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v11m-4-4 4 4 4-4"/><path d="M5 16v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3"/></svg>Guardar o compartir</button></div></article>';
    }).join('') + '</div><p class="psa-flyer-estado" aria-live="polite"></p></section>';
  }
  async function guardarFlyer(f, owner, credencial, generacion, boton) {
    function vigente() { return generacion === GENERACION && mismaConexion(owner, credencial); }
    var status = boton && boton.closest('.psa-flyers') && boton.closest('.psa-flyers').querySelector('.psa-flyer-estado');
    function avisar(texto) { if (vigente() && status) status.textContent = texto; }
    if (!f || !vigente()) return;
    avisar('Preparando archivo…');
    try {
      var r = await fetch(f.url, { credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (!r.ok || !urlOficial(r.url || f.url)) throw Error('No se pudo descargar desde PSA.');
      var blob = await r.blob();
      if (!vigente()) return;
      if (!blob.size || blob.size > 15000000 || (f.tipo === 'IMG' ? !/^image\/(png|jpeg|webp|gif)$/i.test(blob.type) : blob.type !== 'application/pdf')) throw Error('El archivo recibido no tiene el formato esperado.');
      var ext = f.tipo === 'PDF' ? 'pdf' : ({'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif'}[blob.type] || 'jpg');
      var archivo = new File([blob], 'flyer-psa.' + ext, {type:blob.type});
      if (navigator.share && navigator.canShare && navigator.canShare({files:[archivo]})) {
        try { await navigator.share({files:[archivo], title:'Flyer PSA'}); avisar('Archivo listo para compartir.'); return; }
        catch (e) { if (e && e.name === 'AbortError') { avisar('Se canceló la acción de compartir.'); return; } }
      }
      if (!vigente()) return;
      var u = URL.createObjectURL(blob), a = document.createElement('a'); a.href=u; a.download=archivo.name; a.click(); setTimeout(function(){URL.revokeObjectURL(u);},30000);
      avisar('Se inició la descarga.');
    } catch (e) { avisar('No se pudo preparar el archivo. Probá Abrir para verlo en PSA.'); }
  }

  function htmlVacio(motivo) {
    if (motivo === 'sin-credencial') {
      return '<p style="margin:0 0 8px">Conectá tu cuenta de MI PSA una sola vez y APPI trae las novedades oficiales de PSA en Acción.</p>' +
        '<button type="button" class="btn" data-psa-conectar>Conectar MI PSA</button>';
    }
    return '<p style="margin:0">' + esc(motivo || 'Cargando novedades…') + '</p>';
  }

  // Los enlaces se muestran tal como los publicó PSA; no se adivinan destinos.
  function hrefSeguro(valor) {
    try {
      var u = new URL(valor);
      return (u.protocol === 'https:' || u.protocol === 'http:') && !u.username && !u.password ? u.href : '';
    } catch (_) { return ''; }
  }
  function enlazarTexto(valor) {
    var re = /(?:https?:\/\/|www\.|bit\.ly\/)[^\s<>"']+/gi, out = '', pos = 0, m;
    while ((m = re.exec(valor))) {
      var visible = m[0], final = '';
      while (/[.,;:!?\]}]$/.test(visible) || (visible.endsWith(')') && (visible.match(/\)/g) || []).length > (visible.match(/\(/g) || []).length)) { final = visible.slice(-1) + final; visible = visible.slice(0, -1); }
      var destino = hrefSeguro(/^(www\.|bit\.ly\/)/i.test(visible) ? 'https://' + visible : visible);
      out += esc(valor.slice(pos, m.index));
      out += destino ? '<a href="' + esc(destino) + '" target="_blank" rel="noopener noreferrer">' + esc(visible) + '</a>' : esc(visible);
      out += esc(final); pos = re.lastIndex;
    }
    return out + esc(valor.slice(pos));
  }

  // El HTML que envía PSA es contenido no confiable. El template es inerte:
  // sólo reconstruimos etiquetas de texto conocidas y nunca copiamos atributos.
  function mensajeSeguro(texto) {
    var template = document.createElement('template');
    template.innerHTML = String(texto || '');
    var permitidas = {P:'p', BR:'br', STRONG:'strong', B:'strong', EM:'em', I:'em', UL:'ul', OL:'ol', LI:'li'};
    function limpiarNodo(n, enEnlace) {
      if (n.nodeType === 3) return enEnlace ? esc(n.nodeValue) : enlazarTexto(n.nodeValue);
      if (n.nodeType !== 1) return '';
      var tag = n.tagName.toUpperCase();
      if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|SVG|MATH|IMG|VIDEO|AUDIO|FORM)$/.test(tag)) return '';
      var hijos = Array.from(n.childNodes).map(function(h) { return limpiarNodo(h, enEnlace || tag === 'A'); }).join('');
      if (tag === 'A') {
        try {
          var u = hrefSeguro(n.getAttribute('href') || '');
          if (u) return '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + hijos + '</a>';
        } catch (_) {}
        return hijos;
      }
      var salida = permitidas[tag];
      if (!salida) return hijos;
      return salida === 'br' ? '<br>' : '<' + salida + '>' + hijos + '</' + salida + '>';
    }
    return Array.from(template.content.childNodes).map(function(n) { return limpiarNodo(n, false); }).join('');
  }

  function htmlDatos(j) {
    var chats = (j && j.chats) || [], flyers = flyersUnicos(j), asociados = Object.create(null);
    var porUrl = Object.create(null);
    flyers.forEach(function (f, i) { porUrl[f.url] = i; });
    var out = '';
    chats.forEach(function (c) {
      var ms = (c && c.mensajes) || [];
      var relevantes = ms.map(function(m) {
        var url = m && m.adjunto && urlOficial(m.adjunto.url);
        var i = url && porUrl[url];
        var indice = i !== undefined && i !== null && url ? i : null;
        if (indice !== null) asociados[indice] = true;
        return { mensaje: m, indice: indice };
      }).filter(function(item) { return item.mensaje && (item.mensaje.texto || item.indice !== null); });
      if (!relevantes.length && !(c && c.detalle)) return;
      out += '<details class="psa-novedad"><summary><span class="psa-novedad-icono" aria-hidden="true">📣</span><span class="psa-novedad-titulo">' + esc((c && c.nombre) || 'Novedad PSA') + '<small>Tocá para ver las novedades y flyers</small></span><span class="psa-novedad-flecha" aria-hidden="true">⌄</span></summary><div class="psa-novedad-mensajes">';
      relevantes.forEach(function (item) {
        var m = item.mensaje;
        out += '<article class="psa-mensaje">' + (m.fecha ? '<time>' + esc(String(m.fecha).slice(0, 10)) + '</time>' : '') + (m.texto ? '<div class="psa-mensaje-texto">' + mensajeSeguro(m.texto) + '</div>' : '') + (item.indice === null ? '' : galeria(flyers, [item.indice], false)) + '</article>';
      });
      if (c && c.detalle) out += '<p>No se pudieron cargar todos los mensajes de esta novedad. Volvé a intentar más tarde.</p>';
      out += '</div></details>';
    });
    var sueltos = flyers.map(function (_, i) { return i; }).filter(function (i) { return !asociados[i]; });
    var vacio = chats.length ? 'Sin novedades nuevas.' : 'PSA no tiene novedades de difusión publicadas por ahora.';
    var aviso = j && j.incompleto ? '<p>No se pudieron revisar todos los canales de difusión. Volvé a consultar o revisá PSA en Acción.</p>' : '';
    return aviso + '<div class="psa-novedades-lista">' + (out || '<p>' + (j && j.incompleto ? 'Consulta incompleta.' : vacio) + '</p>') + '</div>' + galeria(flyers, sueltos, true);
  }

  function pintar(motivo, datos) {
    var body = document.getElementById('psaNovedadesBody');
    if (!body) return;
    body.innerHTML = motivo ? htmlVacio(motivo) : htmlDatos(datos);
    var lista = flyersUnicos(datos); var owner = propietario(); var credencial = creds(); var gen = GENERACION;
    body.querySelectorAll('[data-psa-flyer]').forEach(function (el) { el.onclick = function () { guardarFlyer(lista[Number(el.getAttribute('data-psa-flyer'))], owner, credencial, gen, el); }; });
    var btn = body.querySelector('[data-psa-conectar]');
    if (btn) btn.onclick = function () { try { window.APPIOnboarding && window.APPIOnboarding.abrir && window.APPIOnboarding.abrir(); } catch (e) {} };
  }

  function abrir() {
    var wrap = document.getElementById('psaNovedadesWrap');
    if (wrap) { wrap.hidden = false; wrap.classList.add('open'); }
    var head = document.getElementById('psaNovedadesHead');
    if (head) head.setAttribute('aria-expanded', 'true');
    var body = document.getElementById('psaNovedadesBody');
    if (body) body.hidden = false;
    // Cada apertura solicita de nuevo: no reutilizar una copia anterior.
    // Invalidar también respuestas de aperturas anteriores aún pendientes.
    GENERACION++; CACHE = null; CARGANDO = null;
    pintar('Cargando novedades…', null);
    cargar(function (err, datos) { pintar(err, datos); });
  }

  function init() {
    var wrap = document.getElementById('psaNovedadesWrap');
    var head = document.getElementById('psaNovedadesHead');
    if (!wrap || !head || wrap._bind) return;
    wrap._bind = true;
    head.onclick = function () {
      if (wrap.classList.contains('open')) {
        wrap.classList.remove('open');
        head.setAttribute('aria-expanded', 'false');
      } else {
        abrir();
      }
    };
    head.onkeydown = function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); head.click(); }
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
