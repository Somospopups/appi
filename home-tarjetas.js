/* ============================================================
   APPI · Tarjetas de notificaciones del Home (estilo mazo)
   ------------------------------------------------------------
   Al entrar al Home, las novedades aparecen como un mazo de
   tarjetas que se pasan deslizando (como Tinder): la primera es
   el aliento del día con el progreso real; después, una tarjeta
   por categoría, solo si esa categoría tiene algo para decir:

     💙 Especial  · aliento personalizado (siempre, 1 frase/día)
     ⚡ Hoy te conviene · la jugada del día + Bonus al alcance (una sola carta)
     🔄 Plan Canje · equipos vencidos < 1 año, listos para renovar
     📅 Tu jornada · seguimientos y presentaciones de hoy
     🎂 Cumpleaños · equipo + clientes que cumplen hoy
     📝 Reempadronar · Alta de este mes, hace 1 año o más
     👥 Mi Equipo · Cultura + a quién invitar
     📇 Panel de Contactos · nuevos sin contactar y vencidos
     💧 Usuarios · las acciones del día sin marcar (✓/✗)

   Deslizar pasa la tarjeta y el mazo da la vuelta en bucle: se
   puede ir para adelante y para atrás sin fin. El mazo vive
   siempre a la vista arriba del Home; el botón de cada tarjeta
   lleva directo a la pantalla que corresponde.
   ============================================================ */
(function(){
  'use strict';

  /* ---------- utilidades ---------- */
  function uid(){ return window.APPIAuth && window.APPIAuth.userId ? (window.APPIAuth.userId() || 'local') : 'local'; }
  function esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
      return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c];
    });
  }
  function hoyKey(){
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
  }
  function leerLS(clave, defecto){
    try{ var v = JSON.parse(localStorage.getItem(clave)); return v == null ? defecto : v; }catch(e){ return defecto; }
  }
  function nombrePila(){
    try{
      var activo = window.APPIAuth && window.APPIAuth.activePerson ? window.APPIAuth.activePerson() : null;
      var perfil = window.APPIAuth && window.APPIAuth.currentProfile ? window.APPIAuth.currentProfile() : null;
      var full = String((activo && activo.nombre) || (perfil && perfil.nombre) || '').trim();
      return full.split(/\s+/)[0] || '';
    }catch(e){ return ''; }
  }
  // La planilla trae "TRONCOSO, SEBASTIAN" a los gritos; en las tarjetas se
  // lee mejor "Sebastian Troncoso": nombre y apellido, en su orden (v323).
  function nombreLindo(n){
    var t = String(n == null ? '' : n).trim();
    if (!t) return '';
    if (t.indexOf(',') >= 0){
      var partes = t.split(',');
      t = ((partes[1] || '').trim() + ' ' + (partes[0] || '').trim()).trim();
    }
    if (t === t.toUpperCase()){
      t = t.toLowerCase().replace(/(^|[\s-])([a-záéíóúüñ])/g, function(m, a, b){ return a + b.toUpperCase(); });
    }
    return t;
  }

  /* ---------- el aliento del día ----------
     Muchas frases para que no se repitan seguido: se sortea entre las que
     todavía no salieron y recién cuando se usaron todas vuelve a barajar. */
  var FRASES = [
    'Hoy es un gran día para avanzar un paso más, {nombre}.',
    'Lo que hacés todos los días pesa más que lo que hacés de vez en cuando.',
    'Una llamada de hoy puede ser el ingreso del mes que viene.',
    'No hace falta hacerlo perfecto: hace falta hacerlo hoy.',
    'Tu constancia está construyendo algo que todavía no se ve entero.',
    'Cada demo que hacés es una semilla. Alguna siempre florece.',
    'El "no" de hoy te acerca al "sí" de mañana. Seguí.',
    'La diferencia entre soñar y lograr se llama agenda.',
    'Hoy alguien de tu equipo necesita esa palabra tuya. Mandala.',
    'Los grandes meses se arman con días comunes bien usados.',
    'Nadie llegó lejos sin un día como hoy: normal, pero trabajado.',
    'Tu ejemplo arrastra más que tus palabras. Mostrá cómo se hace.',
    'Si el día viene lento, hacé UNA cosa importante y ya ganaste.',
    'La gente no compra productos: te compra a vos. Cuidate.',
    'Retomá ese contacto que quedó frío. Hoy es buen día.',
    'El mes no se cierra el 30: se cierra hoy, un poquito.',
    'Quien pregunta vende. Hoy preguntá más.',
    'Tu racha vale oro: no la cortes hoy, {nombre}.',
    'Un equipo crece cuando su líder no se esconde. Aparecé.',
    'Hoy puede aparecer tu próximo líder. Tratá a todos como si lo fueran.',
    'La visita que estás postergando es la que más te va a agradecer.',
    'Cuando dudes, volvé a tu porqué. Ahí está la nafta.',
    'No compitas con nadie: superá a tu versión de ayer.',
    'Al miedo se le gana marcando el número igual.',
    'Vender es servir. Hoy salí a servir y las ventas vienen solas.',
    'Un mensaje corto y sincero abre más puertas que mil excusas.',
    'Tus clientes de hoy son tus referidos de mañana. Mimalos.',
    'El Bonus no se gana el último día: se gana hoy.',
    'Si ya hiciste lo difícil, no te frenes en lo fácil.',
    'Hacé que hoy valga la pena contarse el domingo.',
    'La organización de tu semana es el sueldo de tu mes.',
    'Hay alguien esperando exactamente lo que vos ofrecés.',
    'Tomate 5 minutos y agendá. El resto del día te lo agradece.',
    'Las oportunidades no se pierden: las agarra otro. Agarrala vos.',
    'Hoy no hace falta motivación: hace falta empezar. Después viene sola.',
    'Cada persona nueva que conocés agranda tu mundo y tu negocio.',
    'Sé la persona que te hubiera gustado que te invite a esto.',
    'Un seguimiento a tiempo vale más que diez promesas.',
    'Tu escalera de sueños se sube con los escalones de hoy.',
    'El PB que falta está a una conversación de distancia.',
    'Que tu equipo hoy te vea cerca: un audio alcanza.',
    'Ordenar el Panel 10 minutos te devuelve horas de cabeza.',
    'A la primera demo del día le siguen las demás más fáciles.',
    'Hablá con una persona nueva hoy. Solo una. Cambia todo.',
    'No es suerte: es que nunca dejaste de aparecer.',
    'Los meses grandes empiezan con lunes chicos bien usados.',
    'Tu palabra tiene más llegada de la que creés. Usala hoy.',
    'Reactivar un cliente dormido es la venta más barata que existe.',
    'Hoy festejá lo que ya hiciste y después andá por más.',
    'El negocio crece al ritmo de tus conversaciones.',
    'Poné primera: el envión viene después del arranque.',
    'Una familia más cuidando su agua. Ese es el impacto de hoy.',
    'Si te caés siete veces, la octava llamada sale mejor.',
    'Lo urgente grita, lo importante construye. Hacé lo importante.',
    'Tu futuro yo está mirando lo que hacés hoy. Dale material.',
    'De a un contacto por vez se arma una red gigante.',
    'Las garantías vencen, las relaciones no. Cultivalas.',
    'Contale tu historia a alguien hoy. Las historias venden.',
    'El que muestra el plan dos veces por día no tiene meses malos.',
    'Sonreí antes de llamar: se escucha del otro lado.',
    'Hoy es un buen día para pedir un referido. Pedilo.',
    'Cargá tus PB: tu ejemplo inspira a tu equipo.',
    'Cuando el equipo te ve marcar, el equipo marca.',
    'Tu demo número cien empieza por la de hoy.',
    'Invitar no es molestar: es dar la posibilidad de elegir.',
    'Un café con un prospecto vale más que una tarde de redes.',
    'Medí tu día por conversaciones, no por horas.',
    'El seguimiento es donde se esconde la plata.',
    'Hacelo simple: contactar, mostrar, acompañar. Repetir.',
    'Tu energía de hoy es la publicidad de tu negocio.',
    'Si ayudás a dos de tu equipo hoy, tu mes se ayuda solo.',
    'Nadie se arrepiente de la llamada que sí hizo.',
    'Hoy hay alguien cumpliendo años: un saludo tuyo vale doble.',
    'Que la agenda mande y el ánimo obedezca.',
    'Un pasito hoy, otro mañana: así se llega a Directora.',
    'Las metas de papel se cumplen con zapatos gastados.',
    'Vos ya sabés qué hay que hacer. Hoy solo hay que hacerlo.',
    'La mejor hora para sembrar fue ayer. La segunda mejor es ahora.',
    'Tu equipo no necesita un jefe: necesita verte en acción.',
    'Cerrá el día pudiendo decir: hice lo que dependía de mí.',
    'Todo gran cheque empezó con un "hola, ¿cómo estás?".',
    'Hay 24 horas nuevas sobre la mesa. Son tuyas, {nombre}.',
    'No pares cuando estés cansado: pará cuando esté hecho.',
    'Hoy también se puede. Y vos lo sabés.'
  ];

  function fraseDelDia(){
    var clave = 'appi_tarjetas_frases_' + uid();
    var estado = leerLS(clave, {});
    var hoy = hoyKey();
    if (estado.dia === hoy && typeof estado.idx === 'number' && FRASES[estado.idx]) return FRASES[estado.idx];
    var usadas = Array.isArray(estado.usadas) ? estado.usadas : [];
    if (usadas.length >= FRASES.length) usadas = [];
    var libres = [];
    for (var i = 0; i < FRASES.length; i++) if (usadas.indexOf(i) < 0) libres.push(i);
    var idx = libres[Math.floor(Math.random() * libres.length)];
    usadas.push(idx);
    try{ localStorage.setItem(clave, JSON.stringify({ dia: hoy, idx: idx, usadas: usadas })); }catch(e){}
    return FRASES[idx];
  }

  /* ---------- fuentes de datos (todas a prueba de ausencias) ---------- */
  function contactosGestion(){
    try{
      if (window.APPIGestion && window.APPIGestion.state && Array.isArray(window.APPIGestion.state.contacts) && window.APPIGestion.state.contacts.length){
        return window.APPIGestion.state.contacts;
      }
      var cache = leerLS('appi_gestion_cache_v1_' + uid(), null);
      return cache && Array.isArray(cache.contacts) ? cache.contacts : [];
    }catch(e){ return []; }
  }
  function personasEquipo(){
    try{
      if (window.equipoData && Array.isArray(window.equipoData.personas)) return window.equipoData.personas;
      var data = leerLS('equipoData', null);
      return data && Array.isArray(data.personas) ? data.personas : [];
    }catch(e){ return []; }
  }
  function culturaMes(){ return {pb:0, ratio:0, pct:0, invit:0, label:'', id:''}; }
  function pilaDe(n){
    try{ if (typeof window.nombreDePila === 'function'){ var v = window.nombreDePila(n); if (v) return v; } }catch(e){}
    var t = String(n == null ? '' : n).trim();
    if (t.indexOf(',') >= 0) t = (t.split(',')[1] || t.split(',')[0] || '').trim();
    t = t.split(/\s+/)[0] || '';
    return t ? t.charAt(0).toUpperCase() + t.slice(1).toLowerCase() : '';
  }
  function abrirContacto(c){
    return function(){
      if (window.APPIGestion && window.APPIGestion.abrirContacto) window.APPIGestion.abrirContacto(c.id);
      else if (typeof window.openMiGestion === 'function') window.openMiGestion();
    };
  }
  function abrirEquipo(){
    if (typeof window.openEquipo === 'function') window.openEquipo();
    else if (typeof window.showView === 'function') window.showView('view-equipo');
  }
  function abrirCultura(){
    abrirEquipo();
    setTimeout(function(){
      var cult = document.getElementById('culturaWrap') || document.querySelector('.cultura-card');
      if (cult) try{ cult.scrollIntoView({ behavior: 'smooth', block: 'center' }); }catch(e){}
    }, 450);
  }
  function colaMensajes(id){
    try{
      if (window.APPIMensajes && typeof window.APPIMensajes.colaMotivo === 'function'){
        return window.APPIMensajes.colaMotivo(id) || [];
      }
    }catch(e){}
    return [];
  }
  function enLasDiez(u){
    try{
      if (window.APPIMensajes && typeof window.APPIMensajes.enJornada === 'function'){
        return window.APPIMensajes.enJornada(u);
      }
    }catch(e){}
    return true;
  }
  function topeHoy(){
    try{
      if (window.APPITel && window.APPITel.cuidado && window.APPITel.cuidado.estado){
        var e = window.APPITel.cuidado.estado('');
        if (e && e.tope) return e.tope;
      }
    }catch(e){}
    try{ if (window.APPIMensajes && window.APPIMensajes.CUPO_DIA) return window.APPIMensajes.CUPO_DIA; }catch(e){}
    return 10;
  }
  function usadosWA(){
    try{
      if (window.APPITel && window.APPITel.cuidado && window.APPITel.cuidado.estado){
        return window.APPITel.cuidado.estado('').usados || 0;
      }
    }catch(e){}
    return 0;
  }
  function quedanLinea(){ return Math.max(0, topeHoy() - usadosWA()); }
  function esHecha(motivoId, u){
    try{
      if(window.APPIMensajes && window.APPIMensajes.marcaDe){
        var m = window.APPIMensajes.marcaDe(motivoId, u);
        return !!(m && m.e === 'hecha');
      }
    }catch(e){}
    return false;
  }
  function partidoDe(){
    try{
      if (window.APPIMensajes && window.APPIMensajes.partidoHoy) return window.APPIMensajes.partidoHoy();
    }catch(e){}
    return { total: 0, hechas: 0, hay: false, ganado: false };
  }
  function rachaDe(){
    try{
      if (window.APPIMensajes && window.APPIMensajes.rachaGanados) return window.APPIMensajes.rachaGanados() || 0;
    }catch(e){}
    return 0;
  }
  function textoMarcador(){
    var p = partidoDe();
    if (p.ganado) return 'Hoy ganaste';
    if (p.hay) return 'Hoy ' + p.hechas + ' / ' + p.total;
    return 'Hoy';
  }
  function textoSubMarcador(){
    var n = rachaDe();
    if (n > 1) return 'venís ' + n + ' días ganados';
    if (n === 1) return '1 día ganado';
    var p = partidoDe();
    if (p.hay && !p.ganado) return 'partido de hoy';
    return '';
  }
  function referidosPedidosMes(){
    var d = new Date();
    var clave = 'appi_referidos_mes_' + uid() + '_' + d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0');
    var set = leerLS(clave, []);
    return { clave: clave, set: Array.isArray(set) ? set : [] };
  }
  function marcarReferidoPedido(tel){
    var st = referidosPedidosMes();
    var n = String(tel || '').replace(/\D/g,'');
    if (!n || st.set.indexOf(n) >= 0) return;
    st.set.push(n);
    try{ localStorage.setItem(st.clave, JSON.stringify(st.set)); }catch(e){}
  }
  function colaCanje(){ return colaMensajes('renovacion').filter(enLasDiez); }
  var RINNOVA_DESDE = '2026-08-26';
  var RINNOVA_HASTA = '2026-08-30';
  var LINK_RINNOVA = 'https://www.youtube.com/watch?v=lM2XjEVCPFI';
  function ventanaRinnova(){
    var h = hoyKey();
    return h >= RINNOVA_DESDE && h <= RINNOVA_HASTA;
  }
  var PROMO_BOTELLA_DESDE = '2026-09-09';
  var PROMO_BOTELLA_HASTA = '2026-09-17';
  var PROMO_BOTELLA_IMG = './promo-botella-psa-500ml.jpg';
  function ventanaPromoBotella(){
    var h = hoyKey();
    return h >= PROMO_BOTELLA_DESDE && h <= PROMO_BOTELLA_HASTA;
  }
  // Cache del blob de la promo para copiarla sin esperar en cada toque
  var promoImgBlobPromise = null;
  function getPromoImgBlob(){
    if (promoImgBlobPromise) return promoImgBlobPromise;
    try{
      promoImgBlobPromise = fetch(PROMO_BOTELLA_IMG).then(function(r){
        if (!r.ok) throw new Error('no img');
        return r.blob();
      }).catch(function(){ promoImgBlobPromise = null; return null; });
    }catch(e){ return Promise.resolve(null); }
    return promoImgBlobPromise;
  }
  // Precarga en segundo plano cuando la tarjeta está vigente y el splash ya salió
  try{
    if (ventanaPromoBotella()){
      setTimeout(function(){
        var b = document.getElementById('bootScreen');
        if (b && !b.classList.contains('gone')) return;
        getPromoImgBlob();
      }, 2500);
    }
  }catch(e){}
  function listaUsuariosHome(){
    try{
      if (typeof window.usuariosTodosActual === 'function'){
        var vivos = window.usuariosTodosActual() || [];
        if (vivos.length) return vivos;
      }
    }catch(e){}
    if (Array.isArray(window.usuariosU) && window.usuariosU.length) return window.usuariosU;
    var raw = leerLS('usuarios_garantias', []);
    return Array.isArray(raw) ? raw : [];
  }
  function esDucha(u){
    // En la planilla viene abreviado: DUCH PLA, PSA DUCH, DUCH MA, DUCHA II…
    return /duch/i.test(String((u && u.producto) || ''));
  }
  function rinnovaPedidos(){
    var clave = 'appi_ducha_rinnova_v1_' + uid();
    var set = leerLS(clave, []);
    return { clave: clave, set: Array.isArray(set) ? set : [] };
  }
  function marcarRinnovaPedido(tel){
    var st = rinnovaPedidos();
    var n = String(tel || '').replace(/\D/g, '');
    if (!n || st.set.indexOf(n) >= 0) return;
    st.set.push(n);
    try{ localStorage.setItem(st.clave, JSON.stringify(st.set)); }catch(e){}
  }
  function textoRinnova(u){
    var p = window.APPIMensajes && window.APPIMensajes.mensajeMantenimiento
      ? window.APPIMensajes.mensajeMantenimiento('mant_ducha_rinnova')
      : null;
    if (p && window.APPIMensajes.completar) return window.APPIMensajes.completar(p.texto, u);
    var nombre = pilaDe(u && (u.usuario || u.nombre));
    return 'Hola ' + (nombre || '') + '! 😊\n\nAhora nos renovamos y salió Rinnova.\n\n' + LINK_RINNOVA;
  }
  function colaDuchaRinnova(){
    if (!ventanaRinnova()) return [];
    var st = rinnovaPedidos();
    return listaUsuariosHome().filter(function(u){
      if (!esDucha(u) || !enLasDiez(u)) return false;
      var tel = telDeUsuario(u);
      return tel && st.set.indexOf(tel) < 0 && st.set.indexOf(String(tel).replace(/\D/g, '')) < 0;
    });
  }
  function mandarRinnovaA(u){
    return function(){
      var nombre = pilaDe(u.usuario || u.nombre);
      var tel = telDeUsuario(u);
      var abierto = false;
      if (window.APPITel && window.APPITel.abrir && tel){
        abierto = !!window.APPITel.abrir(tel, textoRinnova(u), nombre, u);
      }
      if (abierto){
        marcarRinnovaPedido(tel);
        if (mazo){ mazo.tarjetas = armarTarjetas(); pintar(); }
      }
    };
  }
  /* ---------- promo botella térmica 9–17 septiembre (5 PB) ---------- */
  function promoBotellaPedidos(){
    var clave = 'appi_promo_botella_v1_' + uid();
    var set = leerLS(clave, []);
    return { clave: clave, set: Array.isArray(set) ? set : [] };
  }
  function marcarPromoBotellaPedido(tel){
    var st = promoBotellaPedidos();
    var n = String(tel || '').replace(/\D/g, '');
    if (!n || st.set.indexOf(n) >= 0) return;
    st.set.push(n);
    try{ localStorage.setItem(st.clave, JSON.stringify(st.set)); }catch(e){}
  }
  function textoPromoBotella(p){
    var nombre = pilaDe(p && (p.nombre || p.usuario)) || '';
    // Mensaje cálido pensado para recibir respuesta (no suena a spam)
    return 'Hola ' + (nombre || '') + '! ¿Cómo estás? 😊\n\n'
      + 'Te quería compartir una promo que lanzó PSA y me hizo acordar a vos: del 9 al 17 de septiembre, sumando 5 PB personales te llevás de regalo una botella térmica PSA blanca de 500 ml 🎁\n\n'
      + 'Es una linda oportunidad para volver a poner el negocio en movimiento, sin presión y a tu ritmo.\n\n'
      + 'Si tenés ganas de aprovecharla te ayudo a armarlo juntos, paso a paso. ¿Te gustaría que lo veamos? 💙';
  }
  function colaPromoBotella(){
    if (!ventanaPromoBotella()) return [];
    var st = promoBotellaPedidos();
    var todos = personasEquipo();
    // Distribuidores con poco movimiento este mes: PB personal < 5
    // (la promo pide justo 5, así que es la excusa perfecta). Se excluye
    // el titular (nivel 0) porque el mensaje es para tu equipo.
    var filtrados = todos.filter(function(p){
      if (!p) return false;
      if (p.nivel === 0) return false;
      var pb = Number(p.pnAct);
      if (isNaN(pb)) pb = 0;
      if (pb >= 5) return false;
      if (!enLasDiez(p)) return false;
      var tel = telDeEquipo(p);
      var digits = String(tel || '').replace(/\D/g, '');
      if (digits && st.set.indexOf(digits) >= 0) return false;
      return true;
    });
    // Los más flojos primero (0 PB arriba), así arrancás por donde más duele
    filtrados.sort(function(a,b){ return (Number(a.pnAct)||0) - (Number(b.pnAct)||0); });
    return filtrados;
  }
  function mandarPromoBotellaA(p){
    return function(){
      var nombre = pilaDe(p.nombre || p.usuario) || '';
      var tel = telDeEquipo(p);
      if (!tel){
        if (window.APPITel && window.APPITel.avisarInvalido) window.APPITel.avisarInvalido('', nombre || 'Esta persona', p);
        else if (window.APPIDialog && window.APPIDialog.alert) window.APPIDialog.alert((nombre || 'Esta persona') + ' no tiene un teléfono válido cargado en la planilla de Línea Descendente. Cuando subas una planilla con su número, el mensaje sale a un toque.', { title: 'Sin teléfono en la planilla', icon: '📵' });
        return;
      }
      var ok = !!(window.APPITel && window.APPITel.esValido && window.APPITel.esValido(tel));
      if (!ok){
        if (window.APPITel && window.APPITel.avisarInvalido) { window.APPITel.avisarInvalido(tel, nombre, p); return; }
      }
      var texto = textoPromoBotella(p);
      // 1) Intento de copiar la foto al portapapeles en segundo plano
      //    (no bloquea la apertura del chat; si falla no pasa nada)
      try{
        getPromoImgBlob().then(function(blob){
          if (!blob) return null;
          if (navigator.clipboard && window.ClipboardItem){
            var mime = blob.type || 'image/jpeg';
            // Algunos navegadores solo aceptan image/png en el portapapeles
            var item = {};
            item[mime] = blob;
            return navigator.clipboard.write([new window.ClipboardItem(item)]).then(function(){
              try{
                if (window.showToast) window.showToast('Foto copiada ✓ — pegala en el chat');
                else if (window.APPIDialog && window.APPIDialog.toast) window.APPIDialog.toast('Foto copiada ✓ — pegala en el chat');
              }catch(e){}
            }).catch(function(){ return null; });
          }
          return null;
        }).catch(function(){});
      }catch(e){}
      // 2) Abrir WhatsApp enseguida (gesto del usuario, sin esperar la foto)
      var abierto = false;
      if (window.APPITel && window.APPITel.abrir){
        abierto = !!window.APPITel.abrir(tel, texto, nombre, p);
      } else if (window.APPIWhatsApp && window.APPIWhatsApp.abrir){
        window.APPIWhatsApp.abrir('https://wa.me/' + String(tel).replace(/\D/g,'') + '?text=' + encodeURIComponent(texto));
        abierto = true;
      } else {
        window.open('https://wa.me/' + String(tel).replace(/\D/g,'') + '?text=' + encodeURIComponent(texto), '_blank', 'noopener');
        abierto = true;
      }
      if (abierto){
        // Aviso suave: si el portapapeles no funcionó, igual le dice que adjunte
        setTimeout(function(){
          try{
            // Si no se pudo copiar, algunas veces igual conviene avisar
            // Solo si el navegador no soporta ClipboardItem mostramos ayuda
            if (!(navigator.clipboard && window.ClipboardItem)){
              if (window.showToast) window.showToast('Tip: adjuntá la foto de la botella que ves en la tarjeta 📎');
            }
          }catch(e){}
        }, 900);
        marcarPromoBotellaPedido(tel);
        if (mazo){ mazo.tarjetas = armarTarjetas(); pintar(); }
      }
    };
  }
  function telDeUsuario(u){
    var crudo = (u && (u.telf || u.tel || u.telefono)) || '';
    if (window.APPITel && window.APPITel.primeroValido) return window.APPITel.primeroValido(crudo) || '';
    return String(crudo).replace(/\D/g, '');
  }
  function colaVigentesParaReferido(){
    var st = referidosPedidosMes();
    return colaMensajes('checkin').filter(function(u){
      if (!enLasDiez(u)) return false;
      var tel = telDeUsuario(u);
      return tel && st.set.indexOf(tel) < 0;
    });
  }
  function prospectosEquipo(){
    return contactosGestion().filter(function(c){
      if (!c || ['convertido','no_interesado'].indexOf(c.estado) >= 0) return false;
      var interes = String(c.interes || '').toLowerCase();
      if (interes.indexOf('negocio') >= 0 || interes.indexOf('oportunidad') >= 0) return true;
      return c.tipo === 'referido' && c.estado === 'nuevo';
    });
  }
  function pedirReferidoA(u){
    return function(){
      var nombre = pilaDe(u.usuario || u.nombre);
      var tel = telDeUsuario(u);
      var texto = 'Hola ' + (nombre || '') + '! ¿Cómo andás? 😊\n\nTe escribo porque estoy armando un grupo chico de personas que quieren cuidar el agua de su casa.\n\n¿Se te ocurre alguien (familia, vecinos, laburo) a quien le vendría bien que le cuente?\n\nCon un nombre y un teléfono me alcanza. ¡Gracias!';
      var abierto = false;
      if (window.APPITel && window.APPITel.abrir && tel){
        abierto = !!window.APPITel.abrir(tel, texto, nombre, u);
      } else if (window.APPIMensajes && window.APPIMensajes.mandar){
        window.APPIMensajes.mandar('saludo', u);
      } else if (typeof window.showView === 'function') window.showView('view-usuarios');
      if (abierto) marcarReferidoPedido(tel);
    };
  }
  function mejorAccionHoy(){
    var hoy = hoyKey();
    var cs = contactosGestion();
    var pres = cs.filter(function(c){
      return c && c.estado === 'presentacion' && c.proximo_contacto && c.proximo_contacto <= hoy;
    }).sort(function(a,b){ return String(a.proximo_contacto_hora || '').localeCompare(String(b.proximo_contacto_hora || '')); });
    if (pres[0]) return {
      motor: 'venta', tipo: 'presentacion', persona: pres[0],
      titulo: 'Hoy cerrás con ' + (pilaDe(pres[0].nombre) || 'tu presentación'),
      detalle: 'Tenés una presentación. Es la plata del mes: 30 demos, 10 cierres.',
      cta: 'Ir con ' + (pilaDe(pres[0].nombre) || 'ella'),
      go: abrirContacto(pres[0])
    };
    var canjes = quedanLinea() ? colaCanje() : [];
    if (canjes[0]) return {
      motor: 'canje', tipo: 'canje', persona: canjes[0],
      titulo: 'Canje listo: ' + (nombreLindo(canjes[0].usuario) || 'un cliente'),
      detalle: 'Ya conoce el producto. El Plan Canje es la venta más fácil entre tus usuarios.',
      cta: 'Escribirle ahora',
      go: function(){
        if (window.APPIMensajes && window.APPIMensajes.mandar) window.APPIMensajes.mandar('renovacion', canjes[0]);
        else if (typeof window.showView === 'function') window.showView('view-usuarios');
      }
    };
    var nuevos = cs.filter(function(c){ return c && c.estado === 'nuevo'; })
      .sort(function(a,b){ return new Date(a.created_at || 0) - new Date(b.created_at || 0); });
    if (nuevos[0]) return {
      motor: 'venta', tipo: 'nuevo', persona: nuevos[0],
      titulo: 'Escribile a ' + (pilaDe(nuevos[0].nombre) || 'tu nuevo contacto'),
      detalle: 'Las primeras 24 horas pesan más que una semana entera.',
      cta: 'Abrir la ficha',
      go: abrirContacto(nuevos[0])
    };
    var bonus = [];
    try{ if (typeof window.personasOportunidadBonus === 'function') bonus = window.personasOportunidadBonus() || []; }catch(e){}
    if (bonus[0]) return {
      motor: 'equipo', tipo: 'bonus', persona: bonus[0],
      titulo: (nombreLindo(bonus[0].nombre) || 'Alguien de tu red') + ' está a un paso del Bonus',
      detalle: '12 PB personales + un patrocinio de 9 PB. Acompañalo esta semana.',
      cta: 'Ir a Mi Equipo',
      go: abrirEquipo
    };
    var cul = culturaMes();
    if (cul.invitados < cul.metaInv){
      var prospecto = prospectosEquipo()[0];
      if (prospecto) return {
        motor: 'equipo', tipo: 'invitar', persona: prospecto,
        titulo: 'Invitá a ' + (pilaDe(prospecto.nombre) || 'esta persona'),
        detalle: 'Te faltan ' + (cul.metaInv - cul.invitados) + ' invitado' + (cul.metaInv - cul.invitados === 1 ? '' : 's') + ' para la Cultura del mes.',
        cta: 'Ir con ' + (pilaDe(prospecto.nombre) || 'esa persona'),
        go: abrirContacto(prospecto)
      };
    }
    var segs = cs.filter(function(c){
      return c && c.estado === 'seguimiento' && c.proximo_contacto && c.proximo_contacto <= hoy;
    });
    if (segs[0]) return {
      motor: 'venta', tipo: 'seguimiento', persona: segs[0],
      titulo: 'Retomá a ' + (pilaDe(segs[0].nombre) || 'ese seguimiento'),
      detalle: 'El seguimiento es donde se esconde la plata.',
      cta: 'Ir con ' + (pilaDe(segs[0].nombre) || 'esa persona'),
      go: abrirContacto(segs[0])
    };
    var refs = quedanLinea() ? colaVigentesParaReferido() : [];
    if (refs[0]) return {
      motor: 'equipo', tipo: 'referido', persona: refs[0],
      titulo: 'Pedile un nombre a ' + (pilaDe(refs[0].usuario) || 'un cliente'),
      detalle: 'Tus clientes de hoy son tus referidos de mañana. Un nombre alcanza.',
      cta: 'Pedir el nombre',
      go: pedirReferidoA(refs[0])
    };
    return null;
  }

  /* ---------- las tarjetas por categoría ---------- */
  function tarjetaEspecial(){
    var nombre = nombrePila();
    var frase = fraseDelDia().replace('{nombre}', nombre || 'campeón/a');
    // v805: sin píldoras de información abajo — la tarjeta es la frase, pura.
    return {
      cat: 'especial', icono: '💙', kicker: 'Para vos' + (nombre ? ', ' + nombre : ''),
      titulo: 'Tu impulso de hoy',
      html: '<div class="ht-esp-centro"><p class="ht-frase ht-esp-frase"><span class="ht-esp-comilla" aria-hidden="true">“</span>' +
            esc(frase) + '<span class="ht-esp-cierre" aria-hidden="true">”</span></p></div>',
      cta: null
    };
  }

  function genteBonusHoy(){
    try{
      if (typeof window.personasOportunidadBonus !== 'function') return [];
      return window.personasOportunidadBonus() || [];
    }catch(e){ return []; }
  }
  function proponerBonusHoy(p){
    var pilaB = pilaDe(p && p.nombre);
    var crudo = (p && (p.tel || p.telefono || p.telf)) || '';
    var tel = (window.APPITel && window.APPITel.primeroValido) ? (window.APPITel.primeroValido(crudo) || crudo) : crudo;
    var ok = !!(tel && window.APPITel && window.APPITel.esValido && window.APPITel.esValido(tel));
    var pb = String(Number(p && (p.pnAct || p.pb) || 0)).replace('.', ',');
    return function(){
      if (ok){
        window.APPITel.abrir(tel, 'Hola ' + pilaB + '! 😊 Vi que ya estás en ' + pb + ' PB… ¡a nada del Bonus! ¿Te ayudo a llegar? Podemos invitar a alguien y trabajarlo juntos esta semana. 💪', pilaB);
      } else if (window.APPITel && window.APPITel.avisarInvalido){
        window.APPITel.avisarInvalido(tel, pilaB || 'Esta persona', p);
      } else if (window.APPIDialog && window.APPIDialog.alert){
        window.APPIDialog.alert((pilaB || 'Esta persona') + ' no tiene un teléfono válido cargado en la planilla de Línea Descendente. Cuando subas una planilla con su número, el mensaje sale a un toque.', { title: 'Sin teléfono en la planilla', icon: '📵' });
      } else abrirEquipo();
    };
  }
  function tarjetaHoyConviene(){
    var a = mejorAccionHoy();
    var gente = genteBonusHoy();
    if (!a && !gente.length) return null;
    var motor = !a ? 'Bonus' : (a.motor === 'venta' ? 'Venta' : a.motor === 'canje' ? 'Plan Canje' : 'Equipo');
    var filas = [], items = [];
    gente.slice(0, 5).forEach(function(p){
      var pb = Number(p.pnAct || p.pb || 0);
      var crudo = p.tel || p.telefono || p.telf || '';
      var tel = (window.APPITel && window.APPITel.primeroValido) ? (window.APPITel.primeroValido(crudo) || crudo) : crudo;
      var ok = !!(tel && window.APPITel && window.APPITel.esValido && window.APPITel.esValido(tel));
      filas.push('<li>🎯 <b>' + esc(nombreLindo(p.nombre)) + '</b> está en ' + String(pb).replace('.', ',') + ' PB' + (ok ? '' : ' <i>sin teléfono</i>') + '</li>');
      items.push(proponerBonusHoy(p));
    });
    var html = '';
    if (a) html += '<p class="ht-frase">' + esc(a.detalle) + '</p>';
    if (filas.length){
      html += '<p class="ht-nota">Tocá a la persona y sale la propuesta por WhatsApp.</p>';
      html += '<ul class="ht-lista">' + filas.join('') + '</ul>';
    }
    var titulo = a ? a.titulo : (gente.length === 1 ? 'Un Bonus al alcance de la mano' : gente.length + ' Bonus al alcance de la mano');
    return {
      cat: 'hoy', icono: '⚡', kicker: 'Hoy te conviene · ' + motor,
      titulo: titulo,
      html: html,
      items: items.length ? items : null,
      cta: a ? { label: a.cta, go: a.go } : { label: 'Ir a Mi Equipo', go: abrirEquipo }
    };
  }

  function tarjetaCanje(){
    if (!quedanLinea()) return null;
    var lista = colaCanje();
    if (!lista.length) return null;
    var filas = [], items = [];
    // Mantener tareas hechas visibles verdes tachadas, no desaparecer
    lista.slice(0, 5).forEach(function(u){
      var hecha = esHecha('renovacion', u);
      filas.push('<li class="' + (hecha ? 'ht-hecho' : '') + '">🔄 <b>' + esc(nombreLindo(u.usuario)) + '</b> · canje listo' + (hecha ? ' <i>✓ hecho</i>' : '') + '</li>');
      items.push(function(){
        if (window.APPIMensajes && window.APPIMensajes.mandar) window.APPIMensajes.mandar('renovacion', u);
        else if (typeof window.showView === 'function') window.showView('view-usuarios');
      });
      // Pintar verde al instante si se marca hoy, sin esperar recarga
      if(hecha && items[items.length-1]){
        // nada extra, el próximo pintar ya vendrá verde
      }
    });
    if (lista.length > 3){
      filas.push('<li>… y ' + (lista.length - 3) + ' más</li>');
      items.push(function(){
        if (typeof window.showView === 'function') window.showView('view-usuarios');
        setTimeout(function(){ try{ window.APPIMensajes.abrirFila('renovacion'); }catch(e){} }, 480);
      });
    }
    return {
      cat: 'canje', icono: '🔄', kicker: 'Plan Canje',
      titulo: lista.length === 1 ? 'Hay 1 equipo para canjear' : 'Hay ' + lista.length + ' equipos para canjear',
      html: '<p class="ht-nota">Ya conocen el producto. Un toque y sale el mensaje.</p><ul class="ht-lista">' + filas.join('') + '</ul>',
      items: items,
      cta: { label: 'Escribirle al primero', go: items[0] }
    };
  }

  function tarjetaJornada(){
    var hoy = hoyKey();
    var listaBase = contactosGestion().filter(function(c){
      return c && ['seguimiento','presentacion'].indexOf(c.estado) >= 0 && c.proximo_contacto && c.proximo_contacto <= hoy;
    });
    // Mantener hechos del día: si hoy ya abriste la ficha, queda verde tachado en vez de desaparecer
    var hechosHoy = leerLS('appi_jornada_hechos_' + hoy, []);
    if(!Array.isArray(hechosHoy)) hechosHoy=[];
    var idsBase = {};
    listaBase.forEach(function(c){ idsBase[String(c.id)]=true; });
    // Agregar al listado los que ya estaban hoy y ahora tienen fecha movida (hechos)
    var listaHechos = hechosHoy.map(function(id){
      try{ return contactosGestion().find(function(x){ return String(x.id)===String(id); }) || {id:id, nombre:'(contacto)', estado:'seguimiento', proximo_contacto:hoy, _hecho:true}; }catch(e){ return null; }
    }).filter(Boolean).filter(function(c){ return !idsBase[String(c.id)]; });
    var lista = listaBase.concat(listaHechos);
    // Guardar snapshot del día para poder reconstruir mañana si hace falta
    try{ if(listaBase.length) localStorage.setItem('appi_jornada_snapshot_' + hoy, JSON.stringify(listaBase.map(function(c){return c.id}))); }catch(e){}
    if (!lista.length) return null;
    var ficha = function(c){ return function(){
      try{
        var k='appi_jornada_hechos_' + hoyKey();
        var arr=leerLS(k, []); if(!Array.isArray(arr)) arr=[];
        if(arr.indexOf(c.id)<0){ arr.push(c.id); localStorage.setItem(k, JSON.stringify(arr)); }
      }catch(e){}
      if (window.APPIGestion && window.APPIGestion.abrirContacto) window.APPIGestion.abrirContacto(c.id);
      else if (typeof window.openMiGestion === 'function') window.openMiGestion();
      setTimeout(function(){ try{ if(mazo){ mazo.tarjetas = armarTarjetas(); pintar(); } }catch(e){} }, 400);
    }; };
    var filas = [], items = [];
    lista.slice(0, 5).forEach(function(c){
      var esHecho = c._hecho || hechosHoy.indexOf(c.id)>=0;
      filas.push('<li class="' + (esHecho ? 'ht-hecho' : '') + '">' + (c.estado === 'presentacion' ? '🎤 ' : '📞 ') + esc(c.nombre || 'Sin nombre') +
                 (esHecho ? ' <i>✓ visto</i>' : (c.proximo_contacto < hoy ? ' <i>(atrasado)</i>' : '')) + '</li>');
      items.push(ficha(c));
    });
    if (lista.length > 3){
      filas.push('<li>… y ' + (lista.length - 3) + ' más</li>');
      items.push(function(){ if (typeof window.openMiGestion === 'function') window.openMiGestion(); });
    }
    return {
      cat: 'jornada', icono: '📅', kicker: 'Tu jornada',
      titulo: lista.length === 1 ? '1 contacto te espera hoy' : lista.length + ' contactos te esperan hoy',
      html: '<p class="ht-nota">Tocá a la persona y se abre su ficha.</p><ul class="ht-lista">' + filas.join('') + '</ul>',
      items: items,
      cta: null // v805: sin botón abajo — la acción vive en la fila
    };
  }

  function tarjetaOportunidades(){
    return null; // v563: el Bonus vive en Hoy te conviene
  }

  function tarjetaCumples(){
    var hoy = typeof window.hoyArgentina === 'function' ? window.hoyArgentina() : new Date(), dia = hoy.getDate(), mes = hoy.getMonth() + 1;
    var equipo = personasEquipo().filter(function(p){
      if (!p || !p.cumple || typeof window.ymdDesdeCelda !== 'function') return false;
      var fecha = window.ymdDesdeCelda(p.cumple);
      return !!fecha && fecha.m === mes && fecha.d === dia;
    });
    var clientes = [];
    try{
      if (window.APPIMensajes && window.APPIMensajes.deHoy){
        window.APPIMensajes.deHoy().forEach(function(g){
          if (g.motivo && g.motivo.id === 'cumple') clientes = g.gente;
        });
      }
    }catch(e){}
    var total = equipo.length + clientes.length;
    if (!total) return null;

    var pila = function(n){
      try{ if (typeof window.nombreDePila === 'function'){ var v = window.nombreDePila(n); if (v) return v; } }catch(e){}
      var t = String(n || '').trim();
      if (t.indexOf(',') >= 0) t = (t.split(',')[1] || t.split(',')[0]);
      t = t.trim().split(/\s+/)[0] || '';
      return t ? t.charAt(0).toUpperCase() + t.slice(1).toLowerCase() : '';
    };
    var abrirEquipo = function(){ if (typeof window.openEquipo === 'function') window.openEquipo(); else if (typeof window.showView === 'function') window.showView('view-equipo'); };
    var telDe = function(p){ var c = p.tel || p.telefono || p.telf || ''; var v = window.APPITel && window.APPITel.primeroValido ? window.APPITel.primeroValido(c) : ''; return v || c; };
    var telValido = function(p){ var t = telDe(p); return !!(t && window.APPITel && window.APPITel.esValido(t)); };
    // Sin teléfono en la planilla no hay a quién marcarle: mejor decirlo de
    // frente que mandar a otra pantalla en silencio (v322).
    var avisarSinTelefono = function(p){
      var nombre = pila(p.nombre) || 'Esta persona';
      if (window.APPIDialog && window.APPIDialog.alert){
        if (window.APPITel && window.APPITel.avisarInvalido) window.APPITel.avisarInvalido(telDe(p), nombre, p);
        else if (window.APPIDialog && window.APPIDialog.alert) window.APPIDialog.alert(nombre + ' no tiene un teléfono válido cargado en la planilla de Línea Descendente. Cuando subas una planilla con su número, el saludo sale a un toque.', { title: 'Sin teléfono en la planilla', icon: '📵' });
      } else abrirEquipo();
    };
    // Saludo directo: a la persona del equipo la saluda APPITel con el mensaje
    // de cumpleaños; al cliente lo saluda la plantilla de Mensajes, que además
    // deja marcada la ✓ de la acción del día.
    var saludarEquipo = function(p){ return function(){
      if (telValido(p)){
        window.APPITel.abrir(telDe(p), '¡Feliz cumpleaños, ' + pila(p.nombre) + '! 🎂🎉\n\nTe mando un saludo grande en tu día. Que lo disfrutes mucho.\n\n¡Un abrazo!', pila(p.nombre));
      } else avisarSinTelefono(p);
    }; };
    var saludarCliente = function(u){ return function(){
      if (window.APPIMensajes && window.APPIMensajes.mandar) window.APPIMensajes.mandar('cumple', u);
      else if (typeof window.showView === 'function') window.showView('view-usuarios');
    }; };

    var filas = [], items = [];
    equipo.slice(0, 4).forEach(function(p){
      // Equipo cumple no tiene marcaDe persistente, pero si ya se abrió WhatsApp hoy lo dejamos marcado via storage simple
      var hechaEq = false;
      try{
        var kEq = 'appi_cumple_equipo_' + hoyKey() + '_' + String(p.codigo||p.nombre||'').replace(/\W+/g,'_');
        hechaEq = !!localStorage.getItem(kEq);
      }catch(e){}
      filas.push('<li class="' + (hechaEq ? 'ht-hecho' : '') + '">🎂 <b>' + esc(nombreLindo(p.nombre)) + '</b> · de tu equipo' + (telValido(p) ? '' : ' <i>sin teléfono</i>') + (hechaEq ? ' <i>✓ saludado</i>' : '') + '</li>');
      items.push((function(pp, key){ return function(){
        var fn = saludarEquipo(pp);
        var res = fn();
        try{ localStorage.setItem(key, '1'); }catch(e){}
        // pintar verde al instante
        setTimeout(function(){ try{ if(mazo){ mazo.tarjetas = armarTarjetas(); pintar(); } }catch(e){} }, 300);
        return res;
      }; })(p, 'appi_cumple_equipo_' + hoyKey() + '_' + String(p.codigo||p.nombre||'').replace(/\W+/g,'_')));
    });
    clientes.slice(0, 4).forEach(function(u){
      var hechaCl = esHecha('cumple', u);
      filas.push('<li class="' + (hechaCl ? 'ht-hecho' : '') + '">🎂 <b>' + esc(nombreLindo(u.usuario)) + '</b> · cliente' + (hechaCl ? ' <i>✓ saludado</i>' : '') + '</li>');
      items.push(saludarCliente(u));
    });
    if (total > 4){
      filas.push('<li>… y más cumpleaños</li>');
      items.push(clientes.length > 2 ? function(){ if (typeof window.showView === 'function') window.showView('view-usuarios'); } : abrirEquipo);
    }
    // El botón grande lleva a la lista de cumpleaños del mes en Mi Equipo:
    // se abre la pantalla y se hace scroll hasta la lista (v325).
    var verCumplesDelMes = function(){
      abrirEquipo();
      var intentos = 0;
      (function buscar(){
        var lista = document.getElementById('bdayListWrap') || document.querySelector('.bday-list');
        if (lista){ try{ lista.scrollIntoView({ behavior: 'smooth', block: 'start' }); }catch(e){ lista.scrollIntoView(); } return; }
        if (++intentos < 10) setTimeout(buscar, 300);
      })();
    };
    return {
      cat: 'cumples', icono: '🎂', kicker: 'Cumpleaños',
      titulo: total === 1 ? 'Hoy hay un cumpleaños' : 'Hoy hay ' + total + ' cumpleaños',
      html: '<p class="ht-nota">Tocá a la persona y sale el saludo por WhatsApp.</p><ul class="ht-lista">' + filas.join('') + '</ul>',
      items: items,
      cta: null // v805: sin botón abajo — el saludo vive en la fila
    };
  }

  function parseAlta(p){
    var s = String((p && p.alta) || '').trim();
    var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    return { y: +m[1], mo: +m[2], d: +m[3], iso: m[0] };
  }
  function fechaAltaTxt(a){
    if (!a) return '—';
    return String(a.d).padStart(2,'0') + '/' + String(a.mo).padStart(2,'0') + '/' + a.y;
  }
  function personasAReempadronar(){
    var hoy = new Date();
    var mes = hoy.getMonth() + 1;
    var anio = hoy.getFullYear();
    return personasEquipo().filter(function(p){
      var a = parseAlta(p);
      if (!a) return false;
      if (a.mo !== mes) return false;
      if (a.y >= anio) return false;
      return true;
    }).sort(function(x,y){
      return String(x.nombre||'').localeCompare(String(y.nombre||''), 'es', {sensitivity:'base'});
    });
  }
  function textoRequisitosReemp(){
    return 'La Solicitud de Distribución Independiente que firmaste al ingresar al Negocio PSA tiene un año de vigencia. La renovación o reempadronamiento *no es automática*. Cada año, en el mes que hiciste tu ingreso, deberás presentar nuevamente la Solicitud con fotocopia de tu DNI y haber realizado el requisito de reempadronamiento.\n\n' +
      '*¿Cuál es el requisito para reempadronarme?*\n' +
      'Desde el 1° de julio de 2022:\n\n' +
      '1. Cumplir con el mínimo de *1 PB personal* o *1 ingreso personal* durante el mes de reempadronamiento o durante alguno de los últimos tres meses anteriores.\n\n' +
      '2. Presentar en formato físico en tu Centro PSA:\n' +
      '• Solicitud de Distribución Independiente PSA firmada de forma manuscrita (frente y dorso) por el titular, por el socio (si corresponde) y por el Patrocinante.\n' +
      '• Fotocopia del DNI vigente del titular y socio (si corresponde).\n' +
      '• Fotocopia de un servicio del domicilio (no excluyente).\n\n' +
      'Cualquier otra consulta: tu Centro PSA o cuidadodelamarca@psa.com.ar';
  }
  function reempYm(){
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0');
  }
  function reempClaves(){
    var ym = reempYm();
    var keys = ['appi_reemp_ok_v1_' + ym, 'appi_reemp_ok_v1_local_' + ym];
    var id = uid();
    if (id) keys.push('appi_reemp_ok_v1_' + id + '_' + ym);
    return keys;
  }
  function reempId(p){
    var nom = String((p && p.nombre) || '').trim().toLowerCase();
    var alta = String((p && p.alta) || '').trim();
    var cod = String((p && p.codigo) || '').trim();
    if (cod && nom) return cod + '|' + nom + '|' + alta;
    if (nom && alta) return nom + '|' + alta;
    if (cod) return cod;
    return nom || String((p && p.id) || '').trim();
  }
  function reempIdsDe(p){
    var nom = String((p && p.nombre) || '').trim();
    var nomL = nom.toLowerCase();
    var alta = String((p && p.alta) || '').trim();
    var cod = String((p && p.codigo) || '').trim();
    var id = p && p.id != null ? String(p.id) : '';
    var keys = [];
    function add(k){ if (k && keys.indexOf(k) < 0) keys.push(k); }
    add(reempId(p));
    add(cod);
    add(nom);
    add(id);
    add(nomL + '|' + alta);
    return keys;
  }
  function reempEnviados(){
    var all = [];
    reempClaves().forEach(function(k){
      var set = leerLS(k, []);
      if (!Array.isArray(set)) return;
      set.forEach(function(x){ if (x && all.indexOf(x) < 0) all.push(x); });
    });
    return all;
  }
  function reempGuardar(set){
    reempClaves().forEach(function(k){
      try{ localStorage.setItem(k, JSON.stringify(set)); }catch(e){}
    });
  }
  function reempMarcar(p){
    var set = reempEnviados();
    var hubo = false;
    reempIdsDe(p).forEach(function(id){
      if (id && set.indexOf(id) < 0){ set.push(id); hubo = true; }
    });
    if (hubo) reempGuardar(set);
  }
  function reempYa(p){
    var set = reempEnviados();
    return reempIdsDe(p).some(function(k){ return set.indexOf(k) >= 0; });
  }
  function pintarVerdesReemp(el){
    if (!el) return;
    var set = reempEnviados();
    el.querySelectorAll('[data-reemp-id]').forEach(function(li){
      var id = li.getAttribute('data-reemp-id') || '';
      if (id && set.indexOf(id) >= 0) li.classList.add('ht-hecho');
    });
  }
  function telDeEquipo(p){
    var c = (p && (p.tel || p.telefono || p.telf)) || '';
    var v = window.APPITel && window.APPITel.primeroValido ? window.APPITel.primeroValido(c) : '';
    return v || c;
  }
  function saludoHoraReemp(){
    var h = new Date().getHours();
    if (h >= 6 && h < 12) return 'Buenos días';
    if (h >= 12 && h < 20) return 'Buenas tardes';
    return 'Buenas noches';
  }
  function siguientePlantillaReemp(){
    var clave = 'appi_reemp_plantillas_v1_' + uid();
    var estado = leerLS(clave, {});
    var usadas = Array.isArray(estado.usadas) ? estado.usadas : [];
    var n = 10;
    if (usadas.length >= n) usadas = [];
    var libres = [];
    for (var i = 0; i < n; i++) if (usadas.indexOf(i) < 0) libres.push(i);
    var idx = libres[Math.floor(Math.random() * libres.length)];
    usadas.push(idx);
    try{ localStorage.setItem(clave, JSON.stringify({ usadas: usadas })); }catch(e){}
    return idx;
  }
  function mensajeReempPersona(p, mesNom){
    var pila = pilaDe(p.nombre) || '';
    var saludo = saludoHoraReemp();
    var mes = mesNom;
    var req = textoRequisitosReemp();
    var plantillas = [
      saludo + (pila ? ' ' + pila : '') + '! ¿Cómo andás? 😊\n\nTe escribo porque en *' + mes + '* te toca el reempadronamiento.\n\n' + req,
      'Hola' + (pila ? ' ' + pila : '') + '! ' + saludo + ' 😊\n\nPaso a recordarte que este mes (*' + mes + '*) hay que reempadronarse. No es automático.\n\n' + req,
      saludo + (pila ? ' ' + pila : '') + '!\n\nEn *' + mes + '* vence tu Solicitud de Distribución. Hay que renovarla en el Centro PSA.\n\n' + req,
      'Hola' + (pila ? ' ' + pila : '') + '! Te dejo el aviso del reempadronamiento de *' + mes + '*, así lo tenés a mano.\n\n' + req,
      saludo + (pila ? ' ' + pila : '') + '! ¿Todo bien?\n\nEste mes te corresponde reempadronar (el mes de tu ingreso). Te dejo qué hay que llevar.\n\n' + req,
      'Hola' + (pila ? ' ' + pila : '') + '! 😊\n\nUn recordatorio: la renovación no es automática. En *' + mes + '* hay que presentar de nuevo la Solicitud.\n\n' + req,
      saludo + (pila ? ' ' + pila : '') + '!\n\nPara no perder la distribución, en *' + mes + '* hay que reempadronarse. Te copio los requisitos.\n\n' + req,
      'Hola' + (pila ? ' ' + pila : '') + '! Te escribo por el reempadronamiento de *' + mes + '*.\n\nSi ya lo hiciste, ignorá este mensaje. Si no, esto es lo que piden:\n\n' + req,
      saludo + (pila ? ' ' + pila : '') + '! Te aviso con tiempo: *' + mes + '* es tu mes de reempadronamiento. Se presenta en el Centro PSA.\n\n' + req,
      'Hola' + (pila ? ' ' + pila : '') + '! ¿Cómo venís?\n\nTe dejo la info del reempadronamiento (vigencia anual, no se renueva sola).\n\n' + req
    ];
    return plantillas[siguientePlantillaReemp()];
  }
  function enviarReempadronar(lista, mesNom, anio){
    var n = lista.length;
    var msg = '📋 *Reempadronar · ' + mesNom.charAt(0).toUpperCase() + mesNom.slice(1) + ' ' + anio + '*\n';
    msg += n + (n === 1 ? ' persona' : ' personas') + '\n━━━━━━━━━━━━━━━\n';
    msg += '*Apellido, nombre - Categoría - Alta*\n\n';
    lista.forEach(function(p){
      var a = parseAlta(p);
      msg += String(p.nombre||'').trim() + ' - ' + (p.cat || '—') + ' - ' + fechaAltaTxt(a) + '\n';
    });
    msg += '\n━━━━━━━━━━━━━━━\n' + textoRequisitosReemp();
    msg += '\n\n━━━━━━━━━━━━━━━\nEnviado desde *APPI* 🚀';
    if (typeof window.enviarMensajeWhatsApp === 'function') window.enviarMensajeWhatsApp(msg, 'Reempadronar');
    else if (window.APPIWhatsApp && window.APPIWhatsApp.abrir) window.APPIWhatsApp.abrir('https://wa.me/?text=' + encodeURIComponent(msg));
  }
  function escribirReempA(p, mesNom){
    return function(li){
      var nombre = pilaDe(p.nombre) || 'Esta persona';
      var tel = telDeEquipo(p);
      var okTel = !!(tel && window.APPITel && window.APPITel.esValido && window.APPITel.esValido(tel));
      if (!okTel && tel && !window.APPITel) okTel = String(tel).replace(/\D/g,'').length >= 8;
      if (!okTel){
        if (window.APPITel && window.APPITel.avisarInvalido) window.APPITel.avisarInvalido(tel, nombre, p);
        else if (window.APPIDialog && window.APPIDialog.alert) window.APPIDialog.alert(nombre + ' no tiene un teléfono válido en la planilla.', { title: 'Sin teléfono', icon: '📵' });
        return;
      }
      var texto = mensajeReempPersona(p, mesNom);
      var abierto = false;
      if (window.APPITel && window.APPITel.abrir){
        abierto = !!window.APPITel.abrir(tel, texto, nombre);
      } else if (window.APPIWhatsApp && window.APPIWhatsApp.abrir){
        window.APPIWhatsApp.abrir('https://wa.me/' + String(tel).replace(/\D/g,'') + '?text=' + encodeURIComponent(texto));
        abierto = true;
      }
      if (abierto){
        reempMarcar(p);
        if (li && li.classList) li.classList.add('ht-hecho');
      }
    };
  }
  function tarjetaReempadronar(){
    var lista = personasAReempadronar();
    if (!lista.length) return null;
    var hoy = new Date();
    var MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
    var mesNom = MESES[hoy.getMonth()];
    var anio = hoy.getFullYear();
    var n = lista.length;
    var filas = [];
    var items = [];
    lista.forEach(function(p){
      var a = parseAlta(p);
      var hecho = reempYa(p);
      filas.push('<li data-reemp-id="' + esc(reempId(p)) + '" class="' + (hecho ? 'ht-hecho' : '') + '"><span class="ht-li-nom">📝 <b>' + esc(nombreLindo(p.nombre) || p.nombre || '') + '</b></span><span class="ht-li-meta">' + esc(p.cat || '—') + ' · ' + esc(fechaAltaTxt(a)) + '</span></li>');
      items.push(escribirReempA(p, mesNom));
    });
    return {
      cat: 'reempadronar', icono: '📝', kicker: 'Reempadronar',
      titulo: n === 1
        ? '1 persona para reempadronar en ' + mesNom
        : n + ' personas para reempadronar en ' + mesNom,
      html: '<p class="ht-nota">Tocá un nombre para escribirle. Mantené la tarjeta para enviar el listado.</p>' +
            '<ul class="ht-lista">' + filas.join('') + '</ul>',
      items: items,
      alMantener: function(){ enviarReempadronar(lista, mesNom, anio); },
      cta: null
    };
  }

  function tarjetaEquipo(){
    var cul = culturaMes();
    var faltaPb = Math.max(0, cul.metaPb - cul.pb);
    var faltaInv = Math.max(0, cul.metaInv - cul.invitados);
    if (!faltaPb && !faltaInv) return null;
    var dia = new Date().getDate();
    if (dia <= 3 && cul.pb === 0 && cul.invitados === 0) return null; // el mes recién arranca: sin reproches
    var partes = [];
    if (faltaPb) partes.push('<b>' + String(faltaPb).replace('.', ',') + ' PB</b>');
    if (faltaInv) partes.push('<b>' + faltaInv + ' invitado' + (faltaInv === 1 ? '' : 's') + '</b>');
    var prospecto = faltaInv ? prospectosEquipo()[0] : null;
    var ref = faltaInv ? colaVigentesParaReferido()[0] : null;
    var extra = '';
    if (prospecto) extra += '<ul class="ht-lista"><li>🌱 <b>' + esc(nombreLindo(prospecto.nombre)) + '</b> · para invitar</li></ul>';
    else if (ref) extra += '<ul class="ht-lista"><li>🌱 Pedile un nombre a <b>' + esc(nombreLindo(ref.usuario)) + '</b></li></ul>';
    return {
      cat: 'equipo', icono: '👥', kicker: 'Mi Equipo',
      titulo: faltaInv ? 'Sumá gente a tu equipo' : 'La Cultura del mes te está esperando',
      html: '<p class="ht-frase">Te falta' + (partes.length > 1 ? 'n' : '') + ' ' + partes.join(' y ') + ' para completar el mes.</p>' + extra +
            '<div class="ht-chips"><span>💎 ' + String(cul.pb).replace('.', ',') + ' / ' + cul.metaPb + '</span><span>🤝 ' + cul.invitados + ' / ' + cul.metaInv + '</span></div>',
      items: prospecto ? [abrirContacto(prospecto)] : (ref ? [pedirReferidoA(ref)] : null),
      cta: null // v805: sin botón abajo — la acción vive en la fila
    };
  }

  function tarjetaPanel(){
    var hoy = hoyKey();
    var nuevos = contactosGestion().filter(function(c){ return c && c.estado === 'nuevo'; });
    var vencidos = contactosGestion().filter(function(c){
      return c && c.proximo_contacto && c.proximo_contacto < hoy && ['seguimiento','presentacion'].indexOf(c.estado) >= 0;
    });
    if (!nuevos.length && !vencidos.length) return null;
    var ficha = function(c){ return function(){
      if (window.APPIGestion && window.APPIGestion.abrirContacto) window.APPIGestion.abrirContacto(c.id);
      else if (typeof window.openMiGestion === 'function') window.openMiGestion();
    }; };
    var vistaHoy = function(){
      if (typeof window.openMiGestion === 'function') window.openMiGestion();
      setTimeout(function(){ try{ if (window.APPIGestion && window.APPIGestion.setView) window.APPIGestion.setView('hoy'); }catch(e){} }, 450);
    };
    var filas = [], items = [];
    nuevos.slice(0, 4).forEach(function(c){
      filas.push('<li>✨ <b>' + esc(c.nombre || 'Sin nombre') + '</b> · sin el primer contacto</li>');
      items.push(ficha(c));
    });
    if (nuevos.length > 2){ filas.push('<li>✨ … y ' + (nuevos.length - 2) + ' nuevos más</li>'); items.push(vistaHoy); }
    if (vencidos.length){ filas.push('<li>⏰ <b>' + vencidos.length + '</b> con la fecha pasada</li>'); items.push(vistaHoy); }
    return {
      cat: 'panel', icono: '📇', kicker: 'Panel de Contactos',
      titulo: 'Hay gente esperando tu mensaje',
      html: '<p class="ht-nota">Tocá a la persona y se abre su ficha.</p><ul class="ht-lista">' + filas.join('') + '</ul>',
      items: items,
      cta: null // v805: sin botón abajo — la ficha vive en la fila
    };
  }

  function tarjetaUsuarios(){
    try{
      if (!window.APPIMensajes || !window.APPIMensajes.resumenHoy) return null;
      var r = window.APPIMensajes.resumenHoy();
      if (!r.total) return null;
      var alCarrusel = function(motivoId){ return function(){
        if (typeof window.showView === 'function') window.showView('view-usuarios');
        setTimeout(function(){ try{ window.APPIMensajes.abrirFila(motivoId); }catch(e){} }, 480);
      }; };
      var verJornada = function(){ if (typeof window.showView === 'function') window.showView('view-usuarios'); };
      // v804: como la tarjeta de reempadronamiento — sin botones por fila.
      // La marca se hace en la tarea (Usuarios) y la fila refleja el estado
      // en color: verde = ya la hice, roja = no la hice, neutra = pendiente.
      var filas = [], items = [];
      var grupos = (window.APPIMensajes.deHoy ? window.APPIMensajes.deHoy() : []);
      if(!grupos.length && window.APPIMensajes.pendientes) grupos = window.APPIMensajes.pendientes();
      grupos.forEach(function(g){
        g.gente.forEach(function(u){
          var m = null;
          try{ m = window.APPIMensajes.marcaDe(g.motivo.id, u); }catch(e){}
          var cls = m ? (m.e === 'hecha' ? 'ht-hecho' : 'ht-no-hecha') : '';
          filas.push('<li class="' + cls + '">' +
            '<span class="ht-li-nom">' + g.motivo.icono + ' <b>' + esc(nombreLindo(u.usuario)) + '</b></span>' +
            '<span class="ht-li-meta">' + esc(g.motivo.uno || g.motivo.varios || '') + '</span>' +
          '</li>');
          items.push(alCarrusel(g.motivo.id));
        });
      });
      // v913: si no hay diez clientes elegibles, la misma tarjeta se completa
      // con acciones comerciales reales. Nunca queda en 1–9 ni inventa gente.
      try{
        var ra = window.APPIMensajes.resumenAcc ? window.APPIMensajes.resumenAcc() : { acciones:[], map:{} };
        (ra.acciones || []).forEach(function(a){
          var cls = ra.map && ra.map[a.id] ? 'ht-hecho' : '';
          filas.push('<li class="' + cls + '">' +
            '<span class="ht-li-nom">' + esc(a.ico || '🎯') + ' <b>' + esc(a.txt || '') + '</b></span>' +
            '<span class="ht-li-meta">Acción comercial</span></li>');
          items.push(verJornada);
        });
      }catch(e){}
      if (!filas.length) return null;
      var todas = r.pendientes === 0;
      var titulo = todas
        ? (r.noHechas === 0 ? '¡Todas hechas! Bien jugado' : 'Fin del día: ' + r.hechas + ' ✓ y ' + r.noHechas + ' ✗')
        : (r.pendientes === 1 ? 'Queda 1 de ' + r.total : 'Quedan ' + r.pendientes + ' de ' + r.total);
      return {
        cat: 'usuarios', icono: '💧', kicker: 'Usuarios',
        titulo: titulo,
        html: '<p class="ht-nota"><b>' + (r.clientes || 0) + ' con usuarios + ' + (r.comerciales || 0) + ' comerciales.</b> Verde = hecha · Roja = no realizada.</p>' +
              '<ul class="ht-lista">' + filas.join('') + '</ul>' +
              '<div class="ht-chips"><span>✓ ' + r.hechas + '</span><span>✗ ' + r.noHechas + '</span><span>quedan ' + r.pendientes + '</span></div>',
        items: items,
        cta: null // v805: sin botón abajo — el carrusel vive en la fila
      };
    }catch(e){ return null; }
  }

  function tarjetaMetodoEnvio(){
    try{
      if (window.APPITel && window.APPITel.cuidado && window.APPITel.cuidado.vioMetodo && window.APPITel.cuidado.vioMetodo()) return null;
    }catch(e){}
    var tope = topeHoy();
    try{
      if (window.APPITel && window.APPITel.cuidado && window.APPITel.cuidado.TOPE) tope = window.APPITel.cuidado.TOPE;
    }catch(e){}
    var entendido = function(){
      try{
        if (window.APPITel && window.APPITel.cuidado && window.APPITel.cuidado.marcarMetodoVisto){
          window.APPITel.cuidado.marcarMetodoVisto();
        }
      }catch(e){}
      if (mazo){ mazo.tarjetas = armarTarjetas(); pintar(); }
    };
    return {
      cat: 'metodo', icono: '⚠️', kicker: 'Atención · tu WhatsApp',
      titulo: 'WhatsApp puede suspender tu línea',
      html: '<p class="ht-frase">Si le escribís a mucha gente el mismo mensaje, uno atrás del otro.</p>' +
            '<ol class="ht-pasos">' +
            '<li><b>Por eso, de a uno.</b> APPI te abre el chat. No es un envío masivo.</li>' +
            '<li><b>' + tope + ' personas distintas por día.</b> A la misma podés escribirle de nuevo.</li>' +
            '<li><b>Un minuto entre cada una.</b> Mañana otros ' + tope + '. En dos semanas, ' + (tope * 14) + ' — y tu número sigue vivo.</li>' +
            '</ol>',
      cta: null // v805: sin botón abajo (aviso informativo)
    };
  }

  // Campus aparece dentro del mazo cuando la jornada base está completa.
  // El popup del módulo se dispara al marcar la décima acción; esta carta deja
  // una puerta permanente para retomarlo si se cerró la celebración.
  function tarjetaCampus(){
    try{
      if (!window.APPICampusPSA || !window.APPICampusPSA.desafioDisponible || !window.APPICampusPSA.desafioDisponible()) return null;
      if (window.APPICampusPSA.retoDesbloqueado && window.APPICampusPSA.retoDesbloqueado()) return null;
      return {
        cat:'campus', icono:'🎓', kicker:'Campus Appi',
        titulo:'¡Día cumplido! ¿Vamos por 3 más?',
        html:'<p class="ht-nota">Completaste tus 10 acciones base. Respondé 5 preguntas de tu categoría y desbloqueá hasta 3 nuevas prioridades reales para hoy.</p><div class="ht-chips"><span>✓ 10 acciones</span><span>✦ 5 aciertos</span><span>⚡ +3 oportunidades</span></div>',
        cta:{ label:'Ganar 3 más 🎓', go:function(){ if (window.openCampusPSA) window.openCampusPSA(); setTimeout(function(){ try{ if(window.APPICampusPSA) window.APPICampusPSA.iniciarDesafio(); }catch(e){} }, 120); } }
      };
    }catch(e){ return null; }
  }

  // v644 · Sin cuenta MI PSA no hay rastreo propio del Campus: la tarjeta
  // invita a cargarla (popup existente) en el único hueco que necesita.
  function tarjetaCampusCuenta(){
    try{
      var c = window.APPICampusPSA;
      if (!c || typeof c.estadoContenido !== 'function') return null;
      if (c.estadoContenido() !== 'sinCuenta') return null;
      return {
        cat: 'campusCuenta', icono: '🔑', kicker: 'Campus PSA · tu cuenta',
        titulo: 'Cargá tu cuenta MI PSA',
        html: '<p class="ht-nota">El contenido de tu Campus se arma con tus propios datos de distribuidor: clases, audios y vivos siempre al día. Se guarda una sola vez, sólo en tu dispositivo.</p><div class="ht-chips"><span>🔒 Sólo en tu equipo</span><span>⚡ 1 sola vez</span></div>',
        cta: { label: 'Cargar mi MI PSA 🔑', go: function(){
          if (window.APPICampusPSA && typeof window.APPICampusPSA.abrirCuentaPSA === 'function') window.APPICampusPSA.abrirCuentaPSA();
          else if (typeof window.mostrarPopupPSA === 'function') window.mostrarPopupPSA();
          else if (typeof window.psaAbrirPopup === 'function') window.psaAbrirPopup();
        } }
      };
    }catch(e){ return null; }
  }

  // v642 · Capacitación: el mazo llena UN hueco (nunca más de ~25% y jamás
  // antes que las tarjetas del negocio) con la próxima clase real del Campus
  // PSA, elegida por el momento que vive el distribuidor hoy.
  function contextoCapacitacion(){
    try{
      var us = JSON.parse(localStorage.getItem('usuarios_garantias') || '[]');
      if (Array.isArray(us) && us.some(function(u){ return u && u.estado === 'vencida'; })) return 'canje';
    }catch(e){}
    try{
      var eq = (typeof personasEquipo === 'function') ? personasEquipo() : [];
      if (eq.length <= 2) return 'equipo';
    }catch(e){}
    return 'pb';
  }
  function tarjetaCapacitacion(){
    try{
      var c = window.APPICampusPSA;
      if (!c || typeof c.proximaClase !== 'function') return null;
      // v644: sin cuenta MI PSA manda el aviso de cuenta (tarjetaCampusCuenta).
      if (typeof c.estadoContenido === 'function' && c.estadoContenido() === 'sinCuenta') return null;
      if (!c.contenido || !c.contenido()){
        if (typeof c.cargarContenido === 'function' && !window.__htCapPidiendo){
          window.__htCapPidiendo = true;
          c.cargarContenido().then(function(){ window.__htCapPidiendo = false; refrescarPorCapacitacion(); })
            .catch(function(){ window.__htCapPidiendo = false; });
        }
        return null;
      }
      var clase = c.proximaClase(contextoCapacitacion());
      if (!clase) return null; // todo visto: el negocio manda y el hueco no se llena
      var res = (typeof c.avanceResumen === 'function') ? c.avanceResumen() : { total:0, vistas:0, pct:0 };
      return {
        cat: 'capacitacion', icono: '🎓', kicker: 'Campus PSA · capacitación',
        titulo: clase.titulo,
        html: '<p class="ht-nota">Clase de ' + esc(clase.area) + (clase.seccion ? ' · ' + esc(clase.seccion) : '') + '. Se ve acá mismo, sin salir de APPI, y se marca sola al 90%.</p>' +
              '<div class="ht-chips">' +
              (clase.duracion ? '<span>⏱ ' + esc(clase.duracion) + '</span>' : '') +
              '<span>✓ ' + res.vistas + ' de ' + res.total + ' vistas</span>' +
              (clase.autor ? '<span>👤 ' + esc(clase.autor) + '</span>' : '') +
              '</div>',
        cta: { label:'Ver clase 🎓', go:function(){ try{ c.abrirClase(clase); }catch(e){} } }
      };
    }catch(e){ return null; }
  }

  // v645 · Vivo PSA (v655: sólo el miércoles): el mazo ubica el vivo
  // semanal con su previa y el botón para entrar desde el Campus. En cuanto
  // termina el directo (y el resto de la semana) la tarjeta no aparece.
  function tarjetaVivoPsa(){
    try{
      var c = window.APPICampusPSA;
      if (!c || typeof c.proximoVivoPsa !== 'function') return null;
      var ref = c.proximoVivoPsa();
      if (!ref || (ref.estado !== 'hoy' && ref.estado !== 'vivo')) return null;
      var previa = (typeof c.audioPreviaVivo === 'function') ? c.audioPreviaVivo(ref.ini) : null;
      var vivoAhora = ref.estado === 'vivo';
      var hora = ref.hora || (typeof c.horaVivoPsa === 'function' ? c.horaVivoPsa(ref.ini) : '15:00');
      var tienePrevia = !!(previa && previa.stream);
      var titulo = vivoAhora ? '🔴 El Vivo PSA está en vivo' : 'Hoy ' + hora + ' · Vivo PSA';
      var nota = vivoAhora
        ? 'La transmisión ya arrancó en el Campus: mirala desde APPI, sin salir.'
        : 'El vivo de la semana arranca a las ' + hora + '. Escuchá la previa mientras tanto.';
      var chips = '';
      if (tienePrevia) chips += '<span>🎧 ' + esc(previa.titulo) + '</span>';
      chips += '<span>📅 Miércoles ' + hora + '</span>';
      return {
        cat: 'vivoPsa', icono: vivoAhora ? '🔴' : '📅', kicker: 'Campus PSA · vivo',
        titulo: titulo,
        html: '<p class="ht-nota">' + esc(nota) + '</p><div class="ht-chips">' + chips + '</div>',
        cta: {
          label: vivoAhora ? 'Ver el vivo 🔴' : 'Ver Vivo PSA 📅',
          go: function(){
            try{
              if (typeof window.showView === 'function') window.showView('view-campus');
              else if (c.abrir) c.abrir();
            }catch(e){}
          }
        }
      };
    }catch(e){ return null; }
  }

  // v646 · Racha del Campus: días seguidos con al menos una clase completada.
  // Si hoy todavía no hiciste ninguna, avisa que falta 1 para no cortarla.
  function tarjetaRacha(){
    try{
      var c = window.APPICampusPSA;
      if (!c || typeof c.rachaDeClases !== 'function') return null;
      var r = c.rachaDeClases();
      if (!r || !r.actual) return null;
      if (r.hoyHecha && r.actual < 3) return null; // ya cumpliste hoy y no hay nada que recordar
      var n = r.actual;
      var titulo, nota, cta;
      if (r.hoyHecha){
        titulo = '¡' + n + ' días seguidos! 🔥';
        nota = 'Constancia real en el Campus: ' + n + ' día' + (n === 1 ? '' : 's') + ' con clase completada. Mañana sumás uno más.';
        cta = { label:'Ver mi avance 🎓', go:function(){ try{ if (window.openCampusPSA) window.openCampusPSA(); }catch(e){} } };
      } else {
        titulo = 'Te falta 1 clase para mantener la racha';
        nota = 'Ya van ' + n + ' día' + (n === 1 ? '' : 's') + ' seguido' + (n === 1 ? '' : 's') + ' con clase. Con una sola de hoy no se corta.';
        cta = { label:'Hacer mi clase de hoy 🎓', go:function(){
          try{
            var clase = (typeof c.proximaClase === 'function') ? c.proximaClase('') : null;
            if (clase && c.abrirClase) c.abrirClase(clase);
            else if (window.openCampusPSA) window.openCampusPSA();
          }catch(e){}
        } };
      }
      return {
        cat: 'racha', icono: '🔥', kicker: 'Campus PSA · racha',
        titulo: titulo,
        html: '<p class="ht-nota">' + esc(nota) + '</p><div class="ht-chips"><span>🔥 ' + n + ' día' + (n === 1 ? '' : 's') + ' seguido' + (n === 1 ? '' : 's') + '</span>' + (r.max > n ? '<span>🏆 máx. ' + r.max + '</span>' : '') + '</div>',
        cta: cta
      };
    }catch(e){ return null; }
  }

  function tarjetaGanaste(){
    var p = partidoDe();
    if (!p.ganado) return null;
    var n = rachaDe();
    var extra = n > 1 ? ' Venís ' + n + ' días ganados.' : '';
    return {
      cat: 'ganaste', icono: '✅', kicker: 'Partido de hoy',
      titulo: 'Hoy ganaste',
      html: '<p class="ht-frase">Mañana otros 10.' + extra + '</p>',
      cta: null
    };
  }

  function tarjetaLlegamos(){
    if (quedanLinea() > 0) return null;
    var tope = topeHoy();
    return {
      cat: 'llegamos', icono: '✅', kicker: 'Tope de WhatsApp',
      titulo: 'Hoy llegamos: ' + tope + ' de ' + tope,
      html: '<p class="ht-frase">Escribiste a ' + tope + ' personas distintas. Mañana otros ' + tope + '. Así WhatsApp no te toca la línea.</p>',
      cta: null
    };
  }

  function tarjetaDuchaRinnova(){
    if (!quedanLinea()) return null;
    var lista = colaDuchaRinnova();
    if (!lista.length) return null;
    var filas = [], items = [];
    lista.slice(0, 5).forEach(function(u){
      var prod = String(u.producto || '').trim();
      filas.push('<li>🚿 <b>' + esc(nombreLindo(u.usuario || u.nombre)) + '</b>' +
        (prod ? ' · ' + esc(prod) : '') + '</li>');
      items.push(mandarRinnovaA(u));
    });
    if (lista.length > 3){
      filas.push('<li>… y ' + (lista.length - 3) + ' más</li>');
      items.push(mandarRinnovaA(lista[3]));
    }
    return {
      cat: 'rinnova', icono: '🚿', kicker: 'PSA Ducha · 5 días',
      titulo: lista.length === 1 ? 'Mandale el video de Rinnova' : 'Mandales el video de Rinnova',
      html: '<p class="ht-nota">Vigentes y vencidos. Un toque y sale el video.</p>' +
            '<ul class="ht-lista">' + filas.join('') + '</ul>',
      items: items,
      cta: null // v805: sin botón abajo — el envío vive en la fila
    };
  }

  function tarjetaPromoBotella(){
    if (!ventanaPromoBotella()) return null;
    if (!quedanLinea()) return null;
    var lista = colaPromoBotella();
    var modoFallback = false;
    // Si no hay inactivos <5 PB, igual mostramos la promo: proponemos a cualquiera del equipo
    if (!lista.length){
      try{
        var todosEquipo = personasEquipo().filter(function(p){ return p && p.nivel !== 0; });
        // ordenar por PB asc para que igual proponga a los más flojos primero
        todosEquipo.sort(function(a,b){ return (Number(a.pnAct)||0) - (Number(b.pnAct)||0); });
        if (todosEquipo.length){
          lista = todosEquipo.slice(0, 5);
          modoFallback = true;
        }
      }catch(e){}
    }
    // Sin equipo en absoluto -> tarjeta genérica para compartir con cualquiera
    if (!lista.length){
      var promoImgTag2 = '<img class="ht-foto ht-foto-promo" src="' + PROMO_BOTELLA_IMG + '" alt="Botella térmica PSA 500 ml" loading="lazy" onerror="this.style.display=\'none\'">';
      var textoGen = textoPromoBotella({ nombre: '' });
      var compartirGenerico = function(){
        // Sin nombre concreto: deja elegir contacto en WhatsApp
        if (window.APPITel && window.APPITel.abrir){
          // truco: abrir con texto genérico y sin tel concreto -> wa.me/?text=
          window.open('https://wa.me/?text=' + encodeURIComponent(textoGen), '_blank', 'noopener');
          try{ getPromoImgBlob().then(function(blob){
            if (!blob || !(navigator.clipboard && window.ClipboardItem)) return;
            var mime = blob.type || 'image/jpeg'; var it={}; it[mime]=blob;
            navigator.clipboard.write([new window.ClipboardItem(it)]).then(function(){
              if (window.showToast) window.showToast('Foto copiada ✓ — pegala en el chat');
            }).catch(function(){});
          }); }catch(e){}
        } else {
          window.open('https://wa.me/?text=' + encodeURIComponent(textoGen), '_blank', 'noopener');
        }
      };
      return {
        cat: 'promo', icono: '🎁', kicker: 'Promo PSA · 9 al 17 de septiembre',
        titulo: 'Compartí la promo de la botella',
        html: '<div class="ht-promo">' + promoImgTag2 + '<div class="ht-promo-txt"><p class="ht-frase">Con 5 PB personales se lleva la botella térmica blanca de 500 ml. Es la excusa perfecta para volver a hablar.</p>' +
              '<p class="ht-nota">No detectamos equipo en tu planilla, pero podés reenviar la promo a cualquier contacto — la foto queda copiada para pegarla 📎</p></div></div>',
        items: null,
        cta: null,
        fab: { label: 'PSA', go: compartirGenerico }
      };
    }
    var filas = [], items = [];
    lista.slice(0, 5).forEach(function(p){
      var pb = Number(p.pnAct || 0);
      var pbTxt = String(pb).replace('.', ',');
      var crudo = p.tel || p.telefono || p.telf || '';
      var tel = (window.APPITel && window.APPITel.primeroValido) ? (window.APPITel.primeroValido(crudo) || crudo) : crudo;
      var ok = !!(tel && window.APPITel && window.APPITel.esValido && window.APPITel.esValido(tel));
      filas.push('<li>' + (ok ? '🎁' : '📵') + ' <b>' + esc(nombreLindo(p.nombre)) + '</b> · ' + pbTxt + ' PB' + (ok ? '' : ' <i>sin teléfono</i>') + '</li>');
      if (ok) items.push(mandarPromoBotellaA(p));
      else {
        (function(persona){
          items.push(function(){
            var nombre = pilaDe(persona.nombre) || 'Esta persona';
            var t = telDeEquipo(persona);
            if (window.APPITel && window.APPITel.avisarInvalido) window.APPITel.avisarInvalido(t, nombre, persona);
            else if (window.APPIDialog && window.APPIDialog.alert) window.APPIDialog.alert(nombre + ' no tiene un teléfono válido cargado en la planilla de Línea Descendente. Cuando subas una planilla con su número, el mensaje sale a un toque.', { title: 'Sin teléfono en la planilla', icon: '📵' });
            else abrirEquipo();
          });
        })(p);
      }
    });
    if (lista.length > 5){
      filas.push('<li>… y ' + (lista.length - 5) + ' más</li>');
      items.push(function(){ abrirEquipo(); });
    }
    // Si estamos en fallback (no había <5 PB) contamos todos los que había antes
    try{
      if (modoFallback){
        var totalEquipo = personasEquipo().filter(function(p){ return p && p.nivel !== 0; }).length;
        if (totalEquipo > 5){
          // ya agregamos el … y N más arriba, no duplicar
        }
      }
    }catch(e){}
    var promoImgTag = '<img class="ht-foto ht-foto-promo" src="' + PROMO_BOTELLA_IMG + '" alt="Botella térmica PSA 500 ml" loading="lazy" onerror="this.style.display=\'none\'">';
    var nota = modoFallback
      ? '<p class="ht-nota">No hay inactivos con &lt;5 PB, pero estos son de tu equipo — tocá un nombre y sale el mensaje con la foto 📎</p>'
      : '<p class="ht-nota">Tocá un nombre: abre WhatsApp con el texto y la foto queda copiada — pegala en el chat 📎</p>';
    var titulo = lista.length === 1 ? 'Reactivá a ' + (pilaDe(lista[0].nombre) || 'tu equipo') + ' con la botella' : 'Reactivá a ' + lista.length + ' de tu equipo';
    if (modoFallback && lista.length > 1) titulo = 'Compartí la promo con tu equipo';
    return {
      cat: 'promo', icono: '🎁', kicker: 'Promo PSA · 9 al 17 de septiembre',
      titulo: titulo,
      html: '<div class="ht-promo">' + promoImgTag + '<div class="ht-promo-txt"><p class="ht-frase">Con 5 PB personales se lleva la botella térmica blanca de 500 ml. Es la excusa perfecta para volver a hablar.</p>' +
            nota + '</div></div>' +
            '<ul class="ht-lista">' + filas.join('') + '</ul>',
      items: items,
      cta: null,
      fab: { label: 'PSA', go: (function(){
        var textoGen = textoPromoBotella({ nombre: '' });
        return function(){
          window.open('https://wa.me/?text=' + encodeURIComponent(textoGen), '_blank', 'noopener');
          try{ getPromoImgBlob().then(function(blob){
            if (!blob || !(navigator.clipboard && window.ClipboardItem)) return;
            var mime = blob.type || 'image/jpeg'; var it={}; it[mime]=blob;
            navigator.clipboard.write([new window.ClipboardItem(it)]).then(function(){
              if (window.showToast) window.showToast('Foto copiada ✓ — pegala en el chat');
            }).catch(function(){});
          }); }catch(e){}
        };
      })() }
    };
  }

  /* ---------- tarjeta PB del Equipo (Hoy y Acumulado del Mes) ---------- */
  function tarjetaPbEquipo(){
    var eq = personasEquipo();
    if (!eq || !eq.length) return null;

    var hoy = hoyKey();

    // PB Total Acumulado del equipo en el mes
    var sumaPersonas = 0;
    var snapActual = {};
    eq.forEach(function(p){
      if (!p) return;
      var pb = Number(p.pnAct != null ? p.pnAct : (p.pbPersonal || 0));
      if (!isNaN(pb)) sumaPersonas += pb;
      var cod = String(p.codigo || p.id || p.nombre || "").trim();
      if (cod) snapActual[cod] = pb;
    });
    // Sincronizar con el valor oficial del banner de Mi Negocio (Reporte de Bonos PSA)
    var pbOficial = (typeof window.embudoKpiLiderPB === "function") ? window.embudoKpiLiderPB() : null;
    var totalAcumulado = (pbOficial != null && !isNaN(pbOficial)) ? pbOficial : sumaPersonas;

    // Tracking de PB hechos hoy:
    // Compara el snapshot guardado al inicio del día con el estado actual
    var snapKey = "appi_pb_start_day_" + hoy;
    var snapDia = leerLS(snapKey, null);
    if (!snapDia) {
      try { localStorage.setItem(snapKey, JSON.stringify(snapActual)); } catch(e){}
      snapDia = snapActual;
    }

    // Calcular cuánto se sumó hoy en todo el equipo
    var pbHoy = 0;
    var movimientosHoy = [];
    Object.keys(snapActual).forEach(function(cod){
      var actual = Number(snapActual[cod]) || 0;
      var inicio = snapDia && snapDia[cod] !== undefined ? (Number(snapDia[cod]) || 0) : 0;
      if (actual > inicio) {
        var delta = actual - inicio;
        pbHoy += delta;
        var p = eq.find(function(item){ return String(item.codigo || item.id || item.nombre || "").trim() === cod; });
        if (p) movimientosHoy.push({ nombre: nombreLindo(p.nombre) || "Distribuidor", delta: delta, total: actual, cat: p.cat || "" });
      }
    });

    function fmtPB(n) {
      var num = Number(n) || 0;
      return num % 1 === 0 ? num.toLocaleString("es-AR", { maximumFractionDigits: 0 }) : num.toLocaleString("es-AR", { minimumFractionDigits: 1, maximumFractionDigits: 2 });
    }

    // v653: el registro diario (el mismo que alimenta los avisos "⚡ sumó +X PB")
    // es la fuente del feed — cada movimiento uno a uno, con hora.
    var feedHoy = [];
    try {
      if (window.appiPBDiario && typeof window.appiPBDiario.dias === "function") {
        var diasPB = window.appiPBDiario.dias();
        feedHoy = (diasPB && diasPB[hoy]) ? diasPB[hoy].slice() : [];
      }
    } catch(e){}
    var pbFeed = 0;
    feedHoy.forEach(function(m){ pbFeed += (Number(m.pb) || 0); });
    if (pbFeed > pbHoy) pbHoy = pbFeed;

    // v653: racha — días seguidos con al menos un PB, como la del Campus.
    function diaConPB(dias, key){
      var arr = dias && dias[key];
      if (!arr || !arr.length) return false;
      for (var i = 0; i < arr.length; i++) if ((Number(arr[i].pb) || 0) > 0) return true;
      return false;
    }
    var racha = 0;
    var hoyConPB = false;
    try {
      var diasRacha = (window.appiPBDiario && typeof window.appiPBDiario.dias === "function") ? window.appiPBDiario.dias() : null;
      if (diasRacha) {
        hoyConPB = diaConPB(diasRacha, hoy);
        var dRacha = new Date();
        if (!hoyConPB) dRacha.setDate(dRacha.getDate() - 1); // si hoy todavía no sumó, la racha se sostiene desde ayer
        for (var g = 0; g < 400; g++) {
          var kRacha = dRacha.getFullYear() + "-" + String(dRacha.getMonth() + 1).padStart(2, "0") + "-" + String(dRacha.getDate()).padStart(2, "0");
          if (!diaConPB(diasRacha, kRacha)) break;
          racha++;
          dRacha.setDate(dRacha.getDate() - 1);
        }
      }
    } catch(e){}

    // v653: récord — el día con más PB sumados (histórico). Si hoy es el
    // récord, la tarjeta lo festeja y cuenta cuál batieron.
    var rec = null;
    try { rec = (window.appiPBDiario && typeof window.appiPBDiario.record === "function") ? window.appiPBDiario.record() : null; } catch(e){}
    var esRecord = !!(rec && rec.dia === hoy && (Number(rec.pb) || 0) > 0);
    function fechaCorta(iso){
      try {
        var partes = String(iso).split("-");
        var meses = ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
        return Number(partes[2]) + " " + (meses[Number(partes[1]) - 1] || "");
      } catch(e){ return String(iso || ""); }
    }

    var activos = eq.filter(function(p){ return Number(p.pnAct != null ? p.pnAct : (p.pbPersonal || 0)) > 0; }).length;
    var pctActivos = eq.length ? Math.round((activos / eq.length) * 100) : 0;

    // Top 3 distribuidores destacados para llenar el espacio con contenido valioso
    var topProductores = [...eq].filter(function(p){
      return Number(p.pnAct != null ? p.pnAct : (p.pbPersonal || 0)) > 0;
    }).sort(function(a,b){
      return (Number(b.pnAct != null ? b.pnAct : (b.pbPersonal || 0))) - (Number(a.pnAct != null ? a.pnAct : (a.pbPersonal || 0)));
    }).slice(0, 3);

    var bloqueDetalle = "";
    if (feedHoy.length > 0) {
      var filasFeed = feedHoy.slice(-6).reverse().map(function(m){
        var hora = "";
        try { hora = m.ts ? new Date(m.ts).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" }) : ""; } catch(e){}
        return '<div class="ht-pb-mov-row"><span>' + esc(hora ? (hora + " · " + m.n) : m.n) + '</span><b>+' + fmtPB(m.pb) + ' PB</b></div>';
      }).join("");
      var restoFeed = feedHoy.length - 6;
      bloqueDetalle = '<div class="ht-pb-destacados">' +
        '<span class="ht-pb-dest-tit">⚡ Sumando PB, uno a uno:</span>' +
        '<div class="ht-pb-mov-list">' + filasFeed +
          (restoFeed > 0 ? '<div class="ht-pb-mov-row ht-pb-mov-mas"><span>…y ' + restoFeed + ' movimiento' + (restoFeed === 1 ? "" : "s") + ' más</span></div>' : "") +
        '</div>' +
      '</div>';
    } else if (movimientosHoy.length > 0) {
      bloqueDetalle = '<div class="ht-pb-destacados">' +
        '<span class="ht-pb-dest-tit">🔥 Sumaron hoy:</span>' +
        '<div class="ht-pb-mov-list">' +
          movimientosHoy.slice(0, 3).map(function(m){
            return '<div class="ht-pb-mov-row"><span>' + esc(m.nombre) + (m.cat ? ' <small>(' + m.cat + ')</small>' : '') + '</span><b>+' + fmtPB(m.delta) + ' PB</b></div>';
          }).join("") +
        '</div>' +
      '</div>';
    } else if (topProductores.length > 0) {
      bloqueDetalle = '<div class="ht-pb-destacados">' +
        '<span class="ht-pb-dest-tit">🏆 Mayor volumen acumulado:</span>' +
        '<div class="ht-pb-mov-list">' +
          topProductores.map(function(p, i){
            var medallas = ["🥇", "🥈", "🥉"];
            var v = Number(p.pnAct != null ? p.pnAct : (p.pbPersonal || 0));
            return '<div class="ht-pb-mov-row"><span>' + medallas[i] + ' ' + esc(nombreLindo(p.nombre) || "Distribuidor") + (p.cat ? ' <small>(' + p.cat + ')</small>' : '') + '</span><b>' + fmtPB(v) + ' PB</b></div>';
          }).join("") +
        '</div>' +
      '</div>';
    }

    var sumaronHoy = feedHoy.length || movimientosHoy.length;
    var lineaRacha = "";
    if (racha > 0) {
      lineaRacha = hoyConPB
        ? '<div class="ht-pb-racha">🔥 ' + racha + (racha === 1 ? " día" : " días") + (racha === 1 ? " seguido" : " seguidos") + ' con PB</div>'
        : '<div class="ht-pb-racha">Sumá PB hoy para mantener la racha de ' + racha + (racha === 1 ? " día" : " días") + ' 🔥</div>';
    }
    var bandaRecord = "";
    if (esRecord) {
      bandaRecord = '<div class="ht-pb-record">🏆 ¡Mejor día del equipo! ' +
        (rec.ant ? ('Superaron el récord de ' + fmtPB(rec.ant.pb) + ' PB (' + esc(fechaCorta(rec.ant.dia)) + ')') : 'Nunca habían sumado tanto') +
        ' 🎉</div>';
    }

    var html = bandaRecord + '<div class="ht-pb-grid">' +
      '<div class="ht-pb-card pb-hoy">' +
        '<span class="ht-pb-card-lbl">⚡ PB de Hoy</span>' +
        '<b class="ht-pb-card-val">' + (pbHoy > 0 ? ("+" + fmtPB(pbHoy)) : "0") + ' <small>PB</small></b>' +
        '<span class="ht-pb-card-sub">' + (pbHoy > 0 ? (sumaronHoy + (sumaronHoy === 1 ? " sumó hoy" : " sumaron hoy")) : "Sin cargas hoy") + '</span>' +
      '</div>' +
      '<div class="ht-pb-card pb-acum">' +
        '<span class="ht-pb-card-lbl">📈 Total del Mes</span>' +
        '<b class="ht-pb-card-val">' + fmtPB(totalAcumulado) + ' <small>PB</small></b>' +
        '<span class="ht-pb-card-sub">' + activos + ' de ' + eq.length + ' activos (' + pctActivos + '%)</span>' +
      '</div>' +
    '</div>' + lineaRacha + bloqueDetalle;

    return {
      cat: "pb_equipo",
      icono: "⭐",
      kicker: "Producción · Mi Equipo",
      titulo: esRecord
        ? ("🏆 ¡Mejor día! El equipo sumó " + fmtPB(pbHoy) + " PB 🎉")
        : (pbHoy > 0 ? ("¡Hoy el equipo sumó " + fmtPB(pbHoy) + " PB!") : "Producción del Equipo"),
      html: html,
      fab: null,
      cta: {
        label: "Ver Mi Equipo 👥",
        go: function(){ if (typeof window.openEquipo === "function") window.openEquipo(); else if (typeof window.showView === "function") window.showView("view-equipo"); }
      }
    };
  }

    function armarTarjetas(){
    var lista = [tarjetaEspecial()];
    try{ if (window.APPIMensajes && window.APPIMensajes.registrarPartido) window.APPIMensajes.registrarPartido(); }catch(e){}
    // v805: mazo unificado sobre el modelo de reempadronamiento (lista de
    // gente + colores por estado, sin botones abajo). "Hoy te conviene" se
    // quitó a pedido y el Plan Canje vive dentro de la tarjeta Usuarios.
    [tarjetaPbEquipo(), tarjetaJornada(), tarjetaPromoBotella(), tarjetaGanaste(), tarjetaRacha(), tarjetaVivoPsa(), tarjetaCampus(), tarjetaCampusCuenta(), tarjetaCapacitacion(), tarjetaMetodoEnvio(), tarjetaLlegamos(), tarjetaDuchaRinnova(), tarjetaCumples(), tarjetaReempadronar(), tarjetaEquipo(), tarjetaPanel(), tarjetaUsuarios()].forEach(function(t){
      if (t) lista.push(t);
    });
    return lista;
  }
  function cuantasNovedades(){ return armarTarjetas().length - 1; } // la especial no cuenta como "pendiente"

  /* ---------- el mazo ---------- */
  var mazo = null; // { tarjetas, i }

  function css(){
    if (document.getElementById('htEstilos')) return;
    var st = document.createElement('style');
    st.id = 'htEstilos';
    st.textContent = [
      '#htOverlay{position:relative;margin:0 0 14px;padding:14px 12px 12px;border-radius:22px;background:linear-gradient(160deg,rgba(91,141,239,.09),rgba(58,208,164,.08));border:1px solid rgba(255,255,255,.7)}',
      'body.dark #htOverlay{background:linear-gradient(160deg,rgba(91,141,239,.13),rgba(58,208,164,.11));border-color:rgba(255,255,255,.08)}',
      '.ht-top{display:flex;align-items:center;gap:10px;padding:0 4px 10px}',
      '.ht-top b{font-size:14px;color:#30303d}.ht-top span{font-size:11px;color:#777887;font-weight:800;margin-left:auto;margin-right:2px}',
      '.ht-tope{display:block;font-size:10px;color:#777887;font-weight:800;letter-spacing:.2px}',
      'body.dark .ht-top b{color:#f2f2f7}',
      '.ht-centro{display:flex;flex-direction:column;align-items:center;gap:11px}',
      '.ht-deck{position:relative;width:100%;max-width:400px;height:min(56vh,440px);margin:0 auto}',
      '.ht-card{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:flex-start;padding:14px 16px 12px;border-radius:24px;background:linear-gradient(160deg,#ffffff,#f4f6ff);box-shadow:0 22px 60px rgba(10,12,40,.35);touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab;will-change:transform;transition:transform .32s var(--ease-appi),opacity .32s ease}',
      '.ht-card.ht-cat-promo{overflow:visible}',
      '.ht-card,.ht-card *{touch-action:none;-webkit-user-drag:none}',
      '.ht-card.demo{animation:htVaiven 1.1s ease .08s 1}',
      '@keyframes htVaiven{0%,100%{transform:none}22%{transform:translateX(34px) rotate(2.5deg)}60%{transform:translateX(-30px) rotate(-2.2deg)}}',
      '.ht-card.detras1{transform:translateY(15px) scale(.95);opacity:.75;pointer-events:none}',
      '.ht-card.detras2{transform:translateY(28px) scale(.9);opacity:.45;pointer-events:none}',
      '.ht-card.arrastre{transition:none;cursor:grabbing}',
      '.ht-card.volver{transition:transform .34s cubic-bezier(.28,1.45,.45,1)}',
      '.ht-card.vuela{transition:transform .46s cubic-bezier(.3,.7,.4,1),opacity .4s ease-out;opacity:0;pointer-events:none}',
      '.ht-cab{display:flex;align-items:center;gap:8px;margin-bottom:2px}',
      '.ht-cab .ht-ico{font-size:24px;line-height:1}',
      '.ht-card .ht-kicker{flex:1;min-width:0;color:#3d63c9;font-size:11.5px;font-weight:950;letter-spacing:.7px;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.ht-card h3{margin:4px 0 8px;color:#1d1d2c;font-size:21px;line-height:1.2;letter-spacing:-.4px;min-height:2.4em;flex:0 0 auto}',
      '.ht-cuerpo{flex:1 1 auto;display:flex;flex-direction:column;justify-content:flex-start;gap:8px;overflow:hidden;min-height:0;z-index:0}',
      '.ht-frase{margin:0;color:#41424f;font-size:17.5px;line-height:1.55;font-weight:700}',
      '.ht-lista{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;flex:1 1 auto;gap:6px;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:none;overscroll-behavior:contain}',
      '.ht-lista li{display:flex;align-items:center;gap:8px;flex:0 0 auto;height:46px;padding:0 12px;border-radius:14px;background:rgba(91,141,239,.08);color:#33343f;font-size:14px;font-weight:750;cursor:pointer;overflow:hidden;transition:background .14s}',
      '.ht-lista li:hover{background:rgba(91,141,239,.16)}',
      '.ht-li-nom{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.ht-li-meta{flex:0 0 auto;font-size:12px;font-weight:700;opacity:.9;white-space:nowrap}',
      '.ht-lista li::after{content:"›";margin-left:auto;color:#3d63c9;font-weight:900;font-size:17px}',
      '.ht-lista.ht-plain li{cursor:default}',
      '.ht-lista.ht-plain li::after{content:none}',
      '.ht-lista li.ht-hecho{background:#6ee7b7 !important;color:#064e3b !important;border:1px solid #34d399 !important;font-weight:800 !important;text-decoration:none}',
      '.ht-lista li.ht-hecho::after{content:"✓";color:#168765}',
      'body.dark .ht-lista li.ht-hecho{background:#10b981 !important;color:#ecfdf5 !important;border:1px solid #34d399 !important;text-decoration:none}',
      'body.dark .ht-lista li.ht-hecho::after{color:#3ad0a4}',
      '.ht-lista li.ht-no-hecha{background:#fca5a5 !important;color:#7f1d1d !important;border:1px solid #ef4444 !important;font-weight:800 !important}',
      '.ht-lista li.ht-no-hecha::after{content:"✗";color:#b91c1c}',
      'body.dark .ht-lista li.ht-no-hecha{background:#b91c1c !important;color:#fee2e2 !important;border:1px solid #ef4444 !important}',
      'body.dark .ht-lista li.ht-no-hecha::after{color:#fecaca}',
      '.ht-lista li i{color:#c0392b;font-style:normal;font-size:12px;font-weight:900}',
      '.ht-nota{margin:0;color:#8a8b98;font-size:12.5px;line-height:1.35;flex:0 0 auto}',
      '.ht-pasos{margin:12px 0 0;padding:0;list-style:none;display:grid;gap:8px}',
      '.ht-pasos li{padding:11px 13px;border-radius:14px;background:rgba(91,141,239,.08);color:#33343f;font-size:14.5px;line-height:1.4;font-weight:650}',
      '.ht-pasos li b{font-weight:900}',
      'body.dark .ht-pasos li{background:rgba(255,255,255,.07);color:#d4d5e2}',
      '.ht-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;flex:0 0 auto}',
      '.ht-chips span{padding:7px 12px;border-radius:999px;background:rgba(91,141,239,.1);color:#3d63c9;font-size:12.5px;font-weight:900}',
      '.ht-cta{margin-top:auto;flex:0 0 auto;position:relative;z-index:2;min-height:48px;border:0;border-radius:15px;background:linear-gradient(135deg,#0b5878,#3ad0a4);color:#fff;font:inherit;font-size:15px;font-weight:900;cursor:pointer}',
      '.ht-foto{display:block;width:100%;height:148px;object-fit:contain;background:#eef2f7;border-radius:16px;margin:0 0 12px}',
      '.ht-promo{display:flex;gap:12px;align-items:stretch;margin:0 0 12px}',
      '.ht-promo .ht-foto-promo{flex:0 0 42%;width:42%;height:auto;min-height:156px;max-height:188px;object-fit:cover;object-position:center;background:#eef2f7;border-radius:16px;margin:0;display:block}',
      '.ht-promo .ht-promo-txt{flex:1;display:flex;flex-direction:column;justify-content:center;gap:8px;min-width:0}',
      '.ht-promo .ht-promo-txt .ht-frase{margin:0;font-size:15px;line-height:1.38}',
      '.ht-promo .ht-promo-txt .ht-nota{margin:0}',
      '@media(max-width:360px){.ht-promo{flex-direction:column}.ht-promo .ht-foto-promo{width:100%;height:148px;flex:none;min-height:148px}}',
      '.ht-psa-fab{position:absolute !important;top:12px !important;right:12px !important;left:auto !important;bottom:auto !important;z-index:10 !important;width:38px !important;height:38px !important;border-radius:50% !important;border:0 !important;background:#25D366 !important;color:#fff !important;display:grid !important;place-items:center !important;box-shadow:0 8px 18px rgba(0,0,0,.18) !important;cursor:pointer !important;transition:transform .12s !important;pointer-events:auto !important;transform:none !important}',
      '.ht-psa-fab:hover{transform:scale(1.06)}',
      '.ht-psa-fab:active{transform:scale(.96)}',
      '.ht-card.ht-cat-promo .ht-cab{padding-right:48px}',
      /* La tarjeta especial se viste distinta: fondo pleno, frase grande y
         centrada, chips vidriosos y el corazón de marca de agua (v325). */
      '.ht-card.ht-esp{background:linear-gradient(150deg,#1278a0,#0b5878 58%,#063652);}',
      'body.dark .ht-card.ht-esp{background:linear-gradient(150deg,#0e6a90,#0b5878 58%,#041f37)}',
      '.ht-card.ht-esp .ht-kicker{color:rgba(255,255,255,.9)}',
      '.ht-card.ht-esp h3{color:#fff;text-shadow:0 1px 6px rgba(20,20,60,.25)}',
      '.ht-card.ht-esp .ht-cuerpo{display:flex;flex-direction:column;justify-content:flex-start;gap:8px;flex:1 1 auto;min-height:0}',
      '.ht-esp-centro{margin:0;flex:1 1 auto;display:flex;flex-direction:column;justify-content:center;align-items:stretch;position:relative;padding:0;min-height:0}',
      '.ht-esp-comilla{display:inline;margin-right:10px;font-size:30px;line-height:1;color:rgba(255,255,255,.55);font-weight:900;vertical-align:-4px;pointer-events:none}',
      '.ht-esp-cierre{display:inline;margin-left:10px;font-size:30px;line-height:1;color:rgba(255,255,255,.55);font-weight:900;vertical-align:-4px;pointer-events:none}',
      '.ht-esp-frase{margin:0;padding:0;color:#fff;font-size:21px;line-height:1.45;font-weight:800;letter-spacing:-.2px;text-shadow:0 1px 8px rgba(20,20,60,.22)}',
      '.ht-card.ht-esp .ht-chips{margin-top:auto;margin-bottom:0;flex:0 0 auto}',
      '.ht-card.ht-esp .ht-chips span{background:rgba(255,255,255,.18);color:#fff;border:1px solid rgba(255,255,255,.22)}',
      '.ht-esp-marca{position:absolute;right:10px;bottom:2px;font-size:74px;line-height:1;opacity:.16;pointer-events:none}',
      'body.dark .ht-card.ht-esp .ht-esp-frase{color:#fff}',
      '.ht-hint{text-align:center;color:#9a9ba8;font-size:10.5px;font-weight:800}',
      '.ht-card.ht-hoy{background:linear-gradient(160deg,#fffdf6,#fff3d6);border:2px solid #e8b84a;box-shadow:0 22px 60px rgba(180,130,20,.28)}',
      'body.dark .ht-card.ht-hoy{background:linear-gradient(160deg,#3a3218,#2c2818);border-color:#e8b84a}',
      '.ht-card.ht-hoy .ht-kicker{color:#a67c12}',
      '.ht-card.ht-hoy .ht-cta{background:linear-gradient(135deg,#e8b84a,#d4891a)}',
      '.ht-card.ht-alerta{background:linear-gradient(155deg,#fff4e0,#ffd7a8 55%,#ffc078);box-shadow:0 22px 60px rgba(180,70,0,.38);border:2px solid #f08a1a}',
      'body.dark .ht-card.ht-alerta{background:linear-gradient(155deg,#5a3208,#7a4010 55%,#9a4e12);border-color:#f0a040}',
      '.ht-card.ht-alerta .ht-kicker{color:#b04600}',
      'body.dark .ht-card.ht-alerta .ht-kicker{color:#ffc078}',
      '.ht-card.ht-alerta h3{color:#7a2e00}',
      'body.dark .ht-card.ht-alerta h3{color:#fff3e0}',
      '.ht-card.ht-alerta .ht-frase{color:#5c2e0a;font-size:15.5px;line-height:1.45}',
      'body.dark .ht-card.ht-alerta .ht-frase{color:#ffe0b8}',
      '.ht-card.ht-alerta .ht-pasos li{background:rgba(176,70,0,.12);color:#5c2e0a}',
      'body.dark .ht-card.ht-alerta .ht-pasos li{background:rgba(255,200,120,.12);color:#ffe8c8}',
      '.ht-card.ht-alerta .ht-cta{background:linear-gradient(135deg,#f08a1a,#e04a12);box-shadow:0 8px 20px rgba(200,70,10,.35)}',
      '.ht-card.ht-ganaste{background:linear-gradient(160deg,#f3fff8,#d8f5e6);border:2px solid #3ad0a4;box-shadow:0 22px 60px rgba(18,140,126,.22)}',
      'body.dark .ht-card.ht-ganaste{background:linear-gradient(160deg,#1a3328,#152820);border-color:#3ad0a4}',
      '.ht-card.ht-ganaste .ht-kicker{color:#178a6c}',
      '.ht-pb-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:6px 0 10px}',
      '.ht-pb-card{background:rgba(255,255,255,.9);border:1.5px solid rgba(11,88,120,.12);border-radius:18px;padding:12px 10px;display:flex;flex-direction:column;align-items:center;text-align:center;box-shadow:0 4px 14px rgba(0,0,0,.05)}',
      '.ht-pb-card.pb-hoy{background:linear-gradient(145deg,rgba(254,249,195,.75),rgba(255,255,255,.95));border-color:rgba(234,179,8,.35)}',
      '.ht-pb-card.pb-acum{background:linear-gradient(145deg,rgba(238,242,255,.75),rgba(255,255,255,.95));border-color:rgba(99,102,241,.3)}',
      '.ht-pb-card-lbl{font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:.3px;color:#71717a;margin-bottom:3px}',
      '.ht-pb-card.pb-hoy .ht-pb-card-lbl{color:#b45309}',
      '.ht-pb-card.pb-acum .ht-pb-card-lbl{color:#4338ca}',
      '.ht-pb-card-val{font-size:23px;font-weight:950;line-height:1.15;color:#1e293b}',
      '.ht-pb-card.pb-hoy .ht-pb-card-val{color:#d97706}',
      '.ht-pb-card.pb-acum .ht-pb-card-val{color:#4f46e5}',
      '.ht-pb-card-val small{font-size:11px;font-weight:900;opacity:.85}',
      '.ht-pb-card-sub{font-size:10px;font-weight:750;color:#64748b;margin-top:3px;line-height:1.2}',
      '.ht-pb-destacados{background:rgba(255,255,255,.65);border:1px solid rgba(0,0,0,.06);border-radius:14px;padding:9px 12px;margin-top:4px;display:flex;flex-direction:column;gap:5px}',
      '.ht-pb-dest-tit{font-size:10.5px;font-weight:900;color:#475569;text-align:left;letter-spacing:.2px}',
      '.ht-pb-mov-list{display:flex;flex-direction:column;gap:5px}',
      '.ht-pb-mov-row{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11.5px;font-weight:800;color:#1e293b}',
      '.ht-pb-mov-row span{display:flex;align-items:center;gap:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.ht-pb-mov-row span small{font-size:9.5px;color:#64748b;font-weight:700}',
      '.ht-pb-mov-row b{color:#0b5878;font-size:12px;font-weight:950;flex:none}',
      '.ht-pb-mov-row.ht-pb-mov-mas{color:#64748b;font-style:italic}',
      '.ht-pb-racha{font-size:11.5px;font-weight:900;color:#b45309;background:rgba(254,249,195,.55);border:1px dashed rgba(234,179,8,.45);border-radius:12px;padding:6px 10px;margin:2px 0 6px;text-align:center}',
      '.ht-pb-record{font-size:12px;font-weight:900;color:#146b54;background:linear-gradient(145deg,rgba(212,250,229,.85),rgba(255,255,255,.9));border:1.5px solid rgba(58,208,164,.5);border-radius:14px;padding:8px 12px;margin:2px 0 8px;text-align:center;line-height:1.35}',
      'body.dark .ht-pb-card{background:#232536;border-color:rgba(255,255,255,.1)}',
      'body.dark .ht-pb-card.pb-hoy{background:linear-gradient(145deg,rgba(180,83,9,.25),#232536);border-color:rgba(245,158,11,.35)}',
      'body.dark .ht-pb-card.pb-acum{background:linear-gradient(145deg,rgba(79,70,229,.25),#232536);border-color:rgba(99,102,241,.35)}',
      'body.dark .ht-pb-card-val{color:#f8fafc}',
      'body.dark .ht-pb-card.pb-hoy .ht-pb-card-val{color:#fbbf24}',
      'body.dark .ht-pb-card.pb-acum .ht-pb-card-val{color:#818cf8}',
      'body.dark .ht-pb-card-sub{color:#94a3b8}',
      'body.dark .ht-pb-destacados{background:rgba(35,37,54,.7);border-color:rgba(255,255,255,.08)}',
      'body.dark .ht-pb-dest-tit{color:#cbd5e1}',
      'body.dark .ht-pb-mov-row{color:#f1f5f9}',
      'body.dark .ht-pb-mov-row span small{color:#94a3b8}',
      'body.dark .ht-pb-mov-row b{color:#38bdf8}',
      'body.dark .ht-pb-mov-row.ht-pb-mov-mas{color:#94a3b8}',
      'body.dark .ht-pb-racha{color:#fbbf24;background:rgba(180,83,9,.2);border-color:rgba(245,158,11,.4)}',
      'body.dark .ht-pb-record{color:#d8f5e6;background:linear-gradient(145deg,rgba(26,51,40,.85),#232536);border-color:rgba(58,208,164,.45)}',
      'body.dark .ht-card.ht-ganaste .ht-kicker{color:#3ad0a4}',
      '.ht-card.ht-ganaste h3{color:#146b54}',
      'body.dark .ht-card.ht-ganaste h3{color:#d8f5e6}',
      'body.dark .ht-card{background:linear-gradient(160deg,#262838,#1f2130)}',
      'body.dark .ht-card h3{color:#f2f2f7}body.dark .ht-frase{color:#c9cad8}body.dark .ht-lista li{background:rgba(255,255,255,.07);color:#d4d5e2}',
      '.ht-card.ht-poster,.ht-card.ht-poster.ht-esp,.ht-card.ht-poster.ht-hoy,.ht-card.ht-poster.ht-alerta,.ht-card.ht-poster.ht-ganaste{overflow:hidden;color:#fff;border:0}',
      'body:not(.dark) .ht-card.ht-poster::after{content:\"\";position:absolute;inset:0;border-radius:inherit;background:rgba(0,0,0,.28);pointer-events:none}',
      'body:not(.dark) .ht-card.ht-poster>:not(.ht-marca){position:relative;z-index:1}',
      'body:not(.dark) .ht-card.ht-poster .ht-marca,.ht-card.ht-poster .ht-marca{position:absolute;right:-8px;bottom:-18px;z-index:0;font-size:118px;line-height:1;opacity:.18;pointer-events:none}',
      'body .ht-card.ht-poster .ht-kicker,body .ht-card.ht-poster.ht-esp .ht-kicker,body .ht-card.ht-poster.ht-hoy .ht-kicker,body .ht-card.ht-poster.ht-alerta .ht-kicker,body .ht-card.ht-poster.ht-ganaste .ht-kicker{color:#fff}',
      'body:not(.dark) .ht-card.ht-poster .ht-kicker,body:not(.dark) .ht-card.ht-poster.ht-hoy .ht-kicker,body:not(.dark) .ht-card.ht-poster.ht-alerta .ht-kicker,body:not(.dark) .ht-card.ht-poster.ht-ganaste .ht-kicker,body:not(.dark) .ht-card.ht-poster.ht-esp .ht-kicker{color:#fff;text-shadow:0 1px 1px rgba(0,0,0,.7),0 0 10px rgba(0,0,0,.45)}',
      'body .ht-card.ht-poster h3,body .ht-card.ht-poster.ht-esp h3,body .ht-card.ht-poster.ht-hoy h3,body .ht-card.ht-poster.ht-alerta h3,body .ht-card.ht-poster.ht-ganaste h3{color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.55),0 2px 12px rgba(0,0,0,.35)}',
      'body:not(.dark) .ht-card.ht-poster h3,body:not(.dark) .ht-card.ht-poster.ht-esp h3,body:not(.dark) .ht-card.ht-poster.ht-hoy h3,body:not(.dark) .ht-card.ht-poster.ht-alerta h3,body:not(.dark) .ht-card.ht-poster.ht-ganaste h3{color:#fff;text-shadow:0 1px 1px rgba(0,0,0,.75),0 2px 14px rgba(0,0,0,.5)}',
      'body .ht-card.ht-poster .ht-frase,body .ht-card.ht-poster .ht-esp-frase,body .ht-card.ht-poster.ht-alerta .ht-frase,body .ht-card.ht-poster.ht-hoy .ht-frase,body .ht-card.ht-poster.ht-ganaste .ht-frase{color:#fff}',
      'body:not(.dark) .ht-card.ht-poster .ht-frase,body:not(.dark) .ht-card.ht-poster .ht-esp-frase,body:not(.dark) .ht-card.ht-poster.ht-alerta .ht-frase{color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.65)}',
      'body .ht-card.ht-poster .ht-lista li,body .ht-card.ht-poster.ht-hoy .ht-lista li,body .ht-card.ht-poster.ht-alerta .ht-lista li{background:rgba(0,0,0,.28);color:#fff}',
      'body:not(.dark) .ht-card.ht-poster .ht-lista li{background:rgba(0,0,0,.38);color:#fff}',
      'body .ht-card.ht-poster .ht-lista li:hover{background:rgba(0,0,0,.4)}',
      'body .ht-card.ht-poster .ht-lista li::after,body .ht-card.ht-poster .ht-lista li i{color:#fff}',
      'body .ht-card.ht-poster .ht-lista li.ht-hecho{background:rgba(0,0,0,.32);color:#fff}',
      'body .ht-card.ht-poster .ht-lista li.ht-hecho::after{color:#fff}',
      'body .ht-card.ht-poster .ht-nota,body .ht-card.ht-poster.ht-alerta .ht-nota{color:#fff}',
      'body:not(.dark) .ht-card.ht-poster .ht-nota{color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.6)}',
      'body .ht-card.ht-poster .ht-pasos li,body .ht-card.ht-poster.ht-alerta .ht-pasos li{background:rgba(0,0,0,.28);color:#fff}',
      'body:not(.dark) .ht-card.ht-poster .ht-pasos li,body:not(.dark) .ht-card.ht-poster.ht-alerta .ht-pasos li{background:rgba(0,0,0,.38);color:#fff}',
      'body .ht-card.ht-poster .ht-chips span,body .ht-card.ht-poster.ht-esp .ht-chips span{background:rgba(0,0,0,.28);color:#fff;border:1px solid rgba(255,255,255,.4)}',
      'body:not(.dark) .ht-card.ht-poster .ht-chips span,body:not(.dark) .ht-card.ht-poster.ht-esp .ht-chips span{background:rgba(0,0,0,.4);color:#fff;border:1px solid rgba(255,255,255,.5)}',
      'body .ht-card.ht-poster .ht-cta,body .ht-card.ht-poster.ht-hoy .ht-cta,body .ht-card.ht-poster.ht-alerta .ht-cta,body .ht-card.ht-poster.ht-ganaste .ht-cta{background:#fff;color:#111;box-shadow:0 10px 22px rgba(0,0,0,.22)}',
      'body .ht-card.ht-poster .ht-esp-comilla,body .ht-card.ht-poster .ht-esp-cierre{color:rgba(255,255,255,.55)}',
      'body .ht-card.ht-poster .ht-foto{background:rgba(0,0,0,.18);border:1px solid rgba(255,255,255,.28)}',
      '.ht-marca{position:absolute;right:-8px;bottom:-18px;font-size:118px;line-height:1;opacity:.18;pointer-events:none}',
      '.ht-card.ht-poster.ht-cat-especial,body.dark .ht-card.ht-poster.ht-cat-especial{background:linear-gradient(150deg,#0e6a8c,#0b5878) !important;box-shadow:0 22px 60px rgba(11,88,120,.38) !important}',
      '.ht-card.ht-poster.ht-cat-hoy,body.dark .ht-card.ht-poster.ht-cat-hoy{background:linear-gradient(150deg,#8a6410,#6b4e0c) !important;border:0;box-shadow:0 22px 60px rgba(107,78,12,.4) !important}',
      '.ht-card.ht-poster.ht-cat-ganaste,body.dark .ht-card.ht-poster.ht-cat-ganaste,.ht-card.ht-poster.ht-cat-llegamos,body.dark .ht-card.ht-poster.ht-cat-llegamos{background:linear-gradient(150deg,#157a60,#0f5a46) !important;border:0;box-shadow:0 22px 60px rgba(15,90,70,.4) !important}',
      '.ht-card.ht-poster.ht-cat-metodo,body.dark .ht-card.ht-poster.ht-cat-metodo{background:linear-gradient(150deg,#b03e12,#8e2e0e) !important;border:0;box-shadow:0 22px 60px rgba(142,46,14,.4) !important}',
      '.ht-card.ht-poster.ht-cat-canje,body.dark .ht-card.ht-poster.ht-cat-canje{background:linear-gradient(150deg,#3d63c9,#2c4aa3) !important}',
      '.ht-card.ht-poster.ht-cat-jornada,body.dark .ht-card.ht-poster.ht-cat-jornada{background:linear-gradient(150deg,#8a6410,#6b4e0c) !important}',
      '.ht-card.ht-poster.ht-cat-oportunidades,body.dark .ht-card.ht-poster.ht-cat-oportunidades{background:linear-gradient(150deg,#7a2e7a,#5e225e) !important}',
      '.ht-card.ht-poster.ht-cat-cumples,body.dark .ht-card.ht-poster.ht-cat-cumples{background:linear-gradient(150deg,#9a2d58,#7a2145) !important}',
      '.ht-card.ht-poster.ht-cat-reempadronar,body.dark .ht-card.ht-poster.ht-cat-reempadronar{background:linear-gradient(150deg,#2f5d4a,#234538) !important}',
      '.ht-card.ht-poster.ht-cat-equipo,body.dark .ht-card.ht-poster.ht-cat-equipo{background:linear-gradient(150deg,#1f4e79,#173a5a) !important}',
      '.ht-card.ht-poster.ht-cat-panel,body.dark .ht-card.ht-poster.ht-cat-panel{background:linear-gradient(150deg,#3a4a6b,#2c3852) !important}',
      '.ht-card.ht-poster.ht-cat-usuarios,body.dark .ht-card.ht-poster.ht-cat-usuarios{background:linear-gradient(150deg,#6d28d9,#4c1d95) !important}',
      '.ht-card.ht-poster.ht-cat-rinnova,body.dark .ht-card.ht-poster.ht-cat-rinnova{background:linear-gradient(150deg,#7f1d1d,#5b1313) !important}',
      '.ht-card.ht-poster.ht-cat-promo,body.dark .ht-card.ht-poster.ht-cat-promo{background:linear-gradient(150deg,#0e6a8c,#0b5878 58%,#1a9ab0) !important;border:0;box-shadow:0 22px 60px rgba(14,106,140,.34) !important}',
      '.ht-card.ht-poster.ht-cat-otra,body.dark .ht-card.ht-poster.ht-cat-otra{background:linear-gradient(150deg,#0e6a8c,#0b5878) !important}',
    '.ht-card.ht-poster.ht-cat-vivoPsa,body.dark .ht-card.ht-poster.ht-cat-vivoPsa{background:linear-gradient(150deg,#b0321f,#8e2416) !important;border:0;box-shadow:0 22px 60px rgba(140,40,25,.36) !important}',
    '.ht-card.ht-poster.ht-cat-racha,body.dark .ht-card.ht-poster.ht-cat-racha{background:linear-gradient(150deg,#c2560c,#93400a) !important;border:0;box-shadow:0 22px 60px rgba(160,70,15,.36) !important}',
      'body.dark .ht-card.ht-poster h3,body.dark .ht-card.ht-poster.ht-esp h3,body.dark .ht-card.ht-poster.ht-hoy h3,body.dark .ht-card.ht-poster.ht-alerta h3,body.dark .ht-card.ht-poster.ht-ganaste h3{color:#fff}',
      'body.dark .ht-card.ht-poster .ht-frase,body.dark .ht-card.ht-poster.ht-alerta .ht-frase,body.dark .ht-card.ht-poster .ht-kicker,body.dark .ht-card.ht-poster.ht-hoy .ht-kicker,body.dark .ht-card.ht-poster.ht-alerta .ht-kicker,body.dark .ht-card.ht-poster.ht-ganaste .ht-kicker{color:#fff}',
      'body.dark .ht-card.ht-poster .ht-lista li,body.dark .ht-card.ht-poster .ht-pasos li,body.dark .ht-card.ht-poster.ht-alerta .ht-pasos li{background:rgba(0,0,0,.28);color:#fff}',
      'body.dark .ht-card.ht-poster .ht-nota{color:#fff}',
      '.ht-arrow{display:none}',
      '@media(min-width:1024px){#htOverlay.ht-cover-on{overflow:hidden;padding:12px 56px 18px}#htOverlay.ht-cover-on .ht-centro{position:relative;width:100%}#htOverlay.ht-cover-on .ht-arrow{display:grid;place-items:center;position:absolute;top:50%;z-index:70;width:48px;height:48px;margin-top:-24px;border:0;border-radius:50%;background:#0b5878;color:#fff;font-size:30px;font-weight:900;line-height:1;cursor:pointer;box-shadow:0 10px 24px rgba(11,88,120,.3)}#htOverlay.ht-cover-on .ht-arrow:hover{transform:scale(1.08);background:#09485f}#htOverlay.ht-cover-on .ht-arrow:active{transform:scale(.94)}#htOverlay.ht-cover-on .ht-arrow-prev{left:4px}#htOverlay.ht-cover-on .ht-arrow-next{right:4px}#htOverlay.ht-cover-on .ht-deck{max-width:none;width:100%;height:460px;perspective:1000px;perspective-origin:50% 50%;overflow:hidden;transform-style:preserve-3d} #htOverlay.ht-cover-on .ht-card{position:absolute;inset:auto;top:50%;left:50%;right:auto;bottom:auto;width:420px;height:400px;margin:0;padding:16px 18px;transform:translate(-50%,-50%);transform-origin:center center;transform-style:preserve-3d;backface-visibility:hidden;-webkit-backface-visibility:hidden;cursor:default!important;touch-action:auto;-webkit-user-drag:none;user-select:none;box-shadow:0 16px 40px rgba(10,12,40,.25)}#htOverlay.ht-cover-on .ht-card.ht-front,#htOverlay.ht-cover-on .ht-card.arrastre,#htOverlay.ht-cover-on .ht-card.ht-side{cursor:default!important}#htOverlay.ht-cover-on .ht-card,#htOverlay.ht-cover-on .ht-card *{touch-action:auto}#htOverlay.ht-cover-on .ht-cta,#htOverlay.ht-cover-on .ht-lista li{cursor:pointer!important}#htOverlay.ht-cover-on .ht-card h3{font-size:21px;line-height:1.2}#htOverlay.ht-cover-on .ht-frase{font-size:18px;line-height:1.5}#htOverlay.ht-cover-on .ht-esp-frase{font-size:22px;line-height:1.4}#htOverlay.ht-cover-on .ht-chips{gap:8px}#htOverlay.ht-cover-on .ht-card.detras1,#htOverlay.ht-cover-on .ht-card.detras2{transform:translate(-50%,-50%);opacity:1;pointer-events:auto}#htOverlay.ht-cover-on .ht-card.demo{animation:none}#htOverlay.ht-cover-on .ht-card.ht-front{cursor:default;box-shadow:0 24px 56px rgba(11,88,120,.3)}#htOverlay.ht-cover-on .ht-card.ht-side .ht-cta,#htOverlay.ht-cover-on .ht-card.ht-side .ht-lista{pointer-events:none}#htOverlay.ht-cover-on .ht-hint{font-size:12px;color:#686977}}'
    ].join('');
    document.head.appendChild(st);
  }

  var inlineAbierto = false;
  var abriendo = false;
  function abrir(reusar){
    if (abriendo) return false;
    if (!sesionDeDistribuidor()) return false;
    abriendo = true;
    try{
      css();
      var home = document.getElementById('homeLimpio');
      if (!home) return false;
      if (!(reusar && mazo && mazo.tarjetas && mazo.tarjetas.length)){
        var tarjetas = armarTarjetas();
        if (!tarjetas.length) return false;
        mazo = { tarjetas: tarjetas, i: 0 };
      }
      var previo = document.getElementById('htOverlay');
      if (previo) previo.remove();
      var ov = document.createElement('div');
      ov.id = 'htOverlay';
      if (esPC()) ov.classList.add('ht-cover-on');
      ov.innerHTML = '<div class="ht-top"><div><b id="htCupo">' + esc(textoMarcador()) + '</b><small class="ht-tope" id="htSubCupo">' + esc(textoSubMarcador()) + '</small></div><span id="htPos"></span></div>' +
        '<div class="ht-centro">' +
        '<button type="button" class="ht-arrow ht-arrow-prev" id="htPrev" aria-label="Anterior">‹</button>' +
        '<div class="ht-deck" id="htDeck"></div>' +
        '<button type="button" class="ht-arrow ht-arrow-next" id="htNext" aria-label="Siguiente">›</button>' +
        '<div class="ht-hint" id="htHint">' + (esPC() ? 'Usá las flechas para pasar las cartas' : '← Deslizá para un lado o para el otro: las tarjetas dan la vuelta →') + '</div></div>';
      home.insertBefore(ov, home.firstChild);
      inlineAbierto = true;
      mazo.entrada = true; // al aterrizar recién se anima el deal (v622)
      pintar();
      cablearFlechas();
      return true;
    }catch(e){ return false; }
    finally{ abriendo = false; }
  }

  function cerrar(){
    var ov = document.getElementById('htOverlay');
    if (ov) ov.remove();
    mazo = null;
    inlineAbierto = false;
  }

  function ajustarFraseEspecial(el){
    var caja = el && el.querySelector('.ht-esp-centro');
    var frase = el && el.querySelector('.ht-esp-frase');
    if (!caja || !frase) return;
    frase.style.fontSize = '';
    var h = caja.clientHeight, w = caja.clientWidth;
    if (h < 20 || w < 40) return;
    var lo = 16, hi = Math.min(30, Math.max(22, Math.round(w / 13))), best = 16, n;
    for (n = 0; n < 12; n++){
      var mid = (lo + hi) / 2;
      frase.style.fontSize = mid.toFixed(1) + 'px';
      if (frase.scrollHeight <= h + 1 && frase.scrollWidth <= w + 1){ best = mid; lo = mid; }
      else hi = mid;
    }
    frase.style.fontSize = best.toFixed(1) + 'px';
  }
  function ajustarFrasesDelMazo(){
    var deck = document.getElementById('htDeck');
    if (!deck) return;
    deck.querySelectorAll('.ht-card.ht-esp').forEach(ajustarFraseEspecial);
  }


  if (!window.__htFraseResize){
    window.__htFraseResize = 1;
    window.addEventListener('resize', function(){
      if (document.getElementById('htOverlay')) ajustarFrasesDelMazo();
    });
  }

  function crearCarta(t){
    var el = document.createElement('div');
    var cat = t && t.cat ? t.cat : 'otra';
    el.className = 'ht-card ht-poster ht-cat-' + cat +
      (cat === 'especial' ? ' ht-esp' : '') +
      (cat === 'metodo' ? ' ht-alerta' : '') +
      (cat === 'hoy' ? ' ht-hoy' : '') +
      (cat === 'ganaste' || cat === 'llegamos' ? ' ht-ganaste' : '');
    el.innerHTML = '<span class="ht-marca" aria-hidden="true">' + (t.icono || '') + '</span>' +
      (t.fab ? '<button type="button" class="ht-psa-fab" title="Compartir promo por WhatsApp" aria-label="Compartir por WhatsApp"><svg width="20" height="20" viewBox="0 0 24 24" fill="white" aria-hidden="true"><path d="M19.05 4.94A9.91 9.91 0 0 0 12.02 2C6.58 2 2.15 6.45 2.15 11.89c0 1.74.46 3.45 1.32 4.95L2 22l5.26-1.38a8.2 8.2 0 0 0 4.76 1.21h.01c5.44 0 9.88-4.44 9.88-9.89a9.86 9.86 0 0 0-2.86-6.99zm-7.03 14.6a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3.12.82.82-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.41c0-4.53 3.69-8.22 8.23-8.22a8.18 8.18 0 0 1 5.81 2.41 8.18 8.18 0 0 1 2.41 5.82c0 4.54-3.69 8.23-8.21 8.23zm6.83-6.17c-.37-.19-2.2-1.09-2.54-1.21-.34-.12-.59-.19-.84.19-.25.37-.96 1.21-1.18 1.46-.22.25-.44.28-.81.09-.37-.19-1.57-.58-2.99-1.85-1.11-.99-1.85-2.21-2.07-2.58-.22-.37-.02-.57.16-.76.16-.16.37-.42.56-.63.19-.21.25-.37.37-.62.12-.25.06-.46-.03-.64-.09-.19-.84-2.02-1.15-2.77-.3-.72-.6-.62-.84-.63l-.72-.01c-.25 0-.64.09-.98.46-.34.37-1.29 1.26-1.29 3.08s1.32 3.57 1.5 3.82c.19.25 2.6 3.97 6.3 5.57.88.38 1.57.61 2.11.78.89.28 1.69.24 2.33.15.71-.11 2.2-.9 2.51-1.77.31-.87.31-1.62.22-1.77-.09-.16-.34-.25-.71-.43z"/></svg></button>' : '') +
      '<div class="ht-cab"><span class="ht-ico">' + t.icono + '</span>' +
      '<span class="ht-kicker">' + esc(t.kicker) + '</span></div>' +
      '<h3>' + esc(t.titulo) + '</h3>' +
      '<div class="ht-cuerpo">' + t.html + '</div>' +
      (t.cta ? '<button type="button" class="ht-cta">' + esc(t.cta.label) + '</button>' : '');
    if (t && t.cat === 'reempadronar') pintarVerdesReemp(el);
    return el;
  }

  // Mientras se arrastra, atrás asoma la tarjeta que de verdad viene: si el
  // gesto va a la izquierda asoma la siguiente, si va a la derecha asoma la
  // anterior. Antes asomaba siempre la siguiente y al volver aparecía otra
  // cosa: quedaba feo (v324).
  function asomar(dir){
    if (esPC()) return;
    if (!mazo) return;
    var deck = document.getElementById('htDeck');
    if (!deck) return;
    var len = mazo.tarjetas.length;
    if (len < 2) return;
    var top = deck.querySelector('.ht-card:not(.detras1):not(.detras2):not(.ht-fantasma)');
    if (!top) return;
    deck.querySelectorAll('.ht-card.detras1, .ht-card.detras2').forEach(function(n){ n.remove(); });
    var offs = dir < 0 ? [-1, -2] : [1, 2];
    for (var j = Math.min(2, len - 1); j >= 1; j--){
      var k = ((mazo.i + offs[j - 1]) % len + len) % len;
      var el = crearCarta(mazo.tarjetas[k]);
      el.classList.add(j === 1 ? 'detras1' : 'detras2');
      deck.insertBefore(el, top);
    }
  }

  function coverPuedeMover(){
    if (!mazo || mazo.coverBusy) return false;
    mazo.coverBusy = true;
    setTimeout(function(){ if (mazo) mazo.coverBusy = false; }, 620);
    return true;
  }
  function cablearFlechas(){
    var prev = document.getElementById('htPrev');
    var next = document.getElementById('htNext');
    if (prev && !prev.__ok){ prev.__ok = true; prev.onclick = function(){ volver(); }; }
    if (next && !next.__ok){ next.__ok = true; next.onclick = function(){ pasar(); }; }
    if (!window.__htKeys){
      window.__htKeys = true;
      document.addEventListener('keydown', function(e){
        if (!esPC() || !esHome() || !document.getElementById('htOverlay')) return;
        var tag = (e.target && e.target.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (e.key === 'ArrowLeft'){ e.preventDefault(); volver(); }
        if (e.key === 'ArrowRight'){ e.preventDefault(); pasar(); }
      });
    }
  }
  function esPC(){
    try{ return window.matchMedia('(min-width:1024px)').matches; }catch(e){ return false; }
  }
  function reduceMotion(){
    try{ return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }catch(e){ return false; }
  }
  function offsetCover(k, i, len){
    var d = k - i;
    if (d > len / 2) d -= len;
    if (d < -len / 2) d += len;
    return d;
  }
  function transformCover(d, stageW){
    var c = 'translate(-50%,-50%) ';
    var step = Math.max(170, Math.min(230, (stageW || 900) * 0.22));
    if (d === 0) return c + 'translateX(0) translateZ(28px) rotateY(0deg) scale(1)';
    var dir = d < 0 ? -1 : 1;
    var a = Math.abs(d);
    var x = dir * step * a;
    var ry = dir * (26 + Math.min(a, 3) * 7);
    var z = -56 * a;
    var sc = a === 1 ? 0.78 : Math.max(0.62, 0.78 - (a - 1) * 0.1);
    return c + 'translateX(' + Math.round(x) + 'px) translateZ(' + z + 'px) rotateY(' + ry + 'deg) scale(' + sc + ')';
  }
  function irACover(k){
    if (!mazo) return;
    var len = mazo.tarjetas.length;
    if (!len) return;
    mazo.i = ((k % len) + len) % len;
    pintarCover(false);
  }
  function pintarCover(deal){
    if (!mazo) return;
    var deck = document.getElementById('htDeck');
    var pos = document.getElementById('htPos');
    var cupoEl = document.getElementById('htCupo');
    if (cupoEl) cupoEl.textContent = textoMarcador();
    var subEl = document.getElementById('htSubCupo');
    if (subEl) subEl.textContent = textoSubMarcador();
    var ov = document.getElementById('htOverlay');
    if (ov) ov.classList.add('ht-cover-on');
    cablearFlechas();
    var hint = document.getElementById('htHint');
    if (hint) hint.textContent = 'Usá las flechas para pasar las cartas';
    if (!deck) return;
    var len = mazo.tarjetas.length;
    if (!len){ cerrar(); return; }
    mazo.i = ((mazo.i % len) + len) % len;
    if (pos) pos.textContent = (mazo.i + 1) + ' de ' + len;
    if (!mazo.coverDOM || deck.getAttribute('data-cover') !== '1' || deck.querySelectorAll('.ht-card').length !== len){
      deck.innerHTML = '';
      deck.setAttribute('data-cover', '1');
      mazo.tarjetas.forEach(function(t, k){
        var el = crearCarta(t);
        el.dataset.k = String(k);
        deck.appendChild(el);
      });
      mazo.coverDOM = true;
    }
    var cards = deck.querySelectorAll('.ht-card');
    var stageW = deck.clientWidth || 800;
    var cardW = Math.round(Math.min(460, Math.max(380, stageW * 0.40)));
    var cardH = Math.round(Math.min(420, Math.max(360, cardW * 0.92)));
    var reducir = reduceMotion();
    if (deal && reducir) deal = false;
    cards.forEach(function(el){
      var k = Number(el.dataset.k);
      var d = offsetCover(k, mazo.i, len);
      var abs = Math.abs(d);
      el.style.width = cardW + 'px';
      el.style.height = cardH + 'px';
      el.style.top = '50%';
      el.style.left = '50%';
      el.style.right = 'auto';
      el.style.bottom = 'auto';
      el.style.margin = '0';
      el.style.zIndex = String(50 - abs);
      el.classList.toggle('ht-front', d === 0);
      el.classList.toggle('ht-side', d !== 0);
      el.style.pointerEvents = abs > 2 ? 'none' : 'auto';
      el.draggable = false;
      el.setAttribute('draggable','false');
      if (!el.__noDrag){
        el.__noDrag = true;
        el.addEventListener('dragstart', function(ev){ ev.preventDefault(); });
      }
      if (d === 0) cablearTope(el, mazo.tarjetas[k]);
      var dest = transformCover(d, stageW);
      var op = abs > 2 ? '0' : (d === 0 ? '1' : String(Math.max(0.62, 0.95 - abs * 0.14)));
      if (deal){
        el.style.transition = 'none';
        el.style.transform = 'translate(-50%,-50%) translateZ(-220px) rotateY(0deg) scale(.42)';
        el.style.opacity = '0';
      } else {
        el.style.transition = 'transform .6s var(--ease-appi), opacity .45s ease';
        el.style.transform = dest;
        el.style.opacity = op;
      }
    });
    if (deal){
      mazo.coverDeal = true;
      requestAnimationFrame(function(){
        requestAnimationFrame(function(){
          cards.forEach(function(el){
            var k = Number(el.dataset.k);
            var d = offsetCover(k, mazo.i, len);
            var abs = Math.abs(d);
            var op = abs > 2 ? '0' : (d === 0 ? '1' : String(Math.max(0.62, 0.95 - abs * 0.14)));
            el.style.transition = 'transform .7s var(--ease-appi) ' + (abs * 50) + 'ms, opacity .45s ease ' + (abs * 50) + 'ms';
            el.style.transform = transformCover(d, stageW);
            el.style.opacity = op;
          });
          ajustarFrasesDelMazo();
        });
      });
    } else {
      requestAnimationFrame(function(){ ajustarFrasesDelMazo(); });
    }
  }

  function pintar(){
    if (!mazo) return;
    var deck = document.getElementById('htDeck');
    var pos = document.getElementById('htPos');
    var cupoEl = document.getElementById('htCupo');
    if (cupoEl) cupoEl.textContent = textoMarcador();
    var subEl = document.getElementById('htSubCupo');
    if (subEl) subEl.textContent = textoSubMarcador();
    if (!deck) return;
    if (esPC()){ mazo.entrada = false; pintarCover(!mazo.coverDeal); return; }
    var ovOff = document.getElementById('htOverlay');
    if (ovOff) ovOff.classList.remove('ht-cover-on');
    mazo.coverDOM = false;
    deck.removeAttribute('data-cover');
    deck.querySelectorAll('.ht-card:not(.ht-fantasma)').forEach(function(n){ n.remove(); });
    var len = mazo.tarjetas.length;
    if (!len){ cerrar(); return; }
    // El mazo es un bucle: el índice siempre da la vuelta.
    mazo.i = ((mazo.i % len) + len) % len;
    if (pos) pos.textContent = (mazo.i + 1) + ' de ' + len;
    // Se pintan la de arriba y hasta dos de atrás; con el bucle, después de la
    // última asoma de nuevo la primera.
    var entrar = !!mazo.entrada;          // primera pintada tras abrir el mazo
    mazo.entrada = false;
    var animo = entrar && !reduceMotion();
    var demoAtrasada = null;
    for (var off = Math.min(2, len - 1); off >= 0; off--){
      var k = (mazo.i + off) % len;
      var t = mazo.tarjetas[k];
      var el = crearCarta(t);
      if (off > 0) el.classList.add(off === 1 ? 'detras1' : 'detras2');
      if (off === 0){
        cablearTope(el, t);
        // La primera vez, la tarjeta se hamaca sola: así se entiende el gesto.
        // Si venía la entrada animada, el vaivén espera a que aterrice.
        if (mazo.i === 0 && !mazo.demoHecha){ mazo.demoHecha = true; demoAtrasada = el; }
      }
      deck.appendChild(el);
    }
    if (animo){
      // Las cartas entran en cascada igual que el deal de escritorio: la de
      // arriba aterriza primero y las de atrás la siguen un paso en cámara
      // lenta; cada una asoma desde abajo con una leve respiración de escala.
      var fichas = deck.querySelectorAll('.ht-card');
      var total = fichas.length;
      fichas.forEach(function(c, i){
        c.style.transition = 'none';
        c.style.opacity = '0';
        c.style.transform = 'translateY(' + (30 + i * 12) + 'px) scale(.96)';
      });
      void deck.offsetWidth; // forzar el punto de partida antes de animar
      fichas.forEach(function(c, i){
        var paso = ((total - 1 - i) * 70);
        c.style.transition = 'transform .5s var(--ease-appi) ' + paso + 'ms, opacity .35s ease ' + paso + 'ms';
        c.style.opacity = '';
        c.style.transform = '';
      });
      setTimeout(function(){
        fichas.forEach(function(c){
          if (!c.isConnected) return;
          c.style.transition = ''; c.style.opacity = ''; c.style.transform = '';
        });
        if (demoAtrasada && demoAtrasada.isConnected) demoAtrasada.classList.add('demo');
      }, 900);
    } else if (demoAtrasada){
      demoAtrasada.classList.add('demo');
    }
    requestAnimationFrame(function(){ ajustarFrasesDelMazo(); });
  }

  function cablearTope(el, t){
    if (!el || el.__cableada) return;
    el.__cableada = true;
    // La acción se ejecuta con el mazo quieto: las tarjetas quedan donde
    // estaban, listas para seguir cuando se vuelve al Home (v323).
    var ejecutar = function(ir){ return function(){ try{ ir(); }catch(e){} }; };
    if (t && t.fab){
      var fab = el.querySelector('.ht-psa-fab');
      if (fab) fab.onclick = ejecutar(t.fab.go);
    }
    if (t && t.cta){
      var cta = el.querySelector('.ht-cta');
      if (cta) cta.onclick = ejecutar(t.cta.go);
    }
    el.querySelectorAll('.ht-lista li').forEach(function(li, i){
      var accion = (t.items && t.items[i]) || (t.cta && t.cta.go);
      if (accion){
        (function(fn, fila){
          li.onclick = function(){ try{ fn(fila); }catch(e){} };
        })(accion, li);
      }
    });
    if (t && typeof t.alMantener === 'function'){
      var holdT = null;
      var clearHold = function(){ if (holdT){ clearTimeout(holdT); holdT = null; } };
      el.addEventListener('pointerdown', function(e){
        if (e.target.closest('button, a, .ht-lista li')) return;
        clearHold();
        holdT = setTimeout(function(){
          holdT = null;
          if (el.__arrastro) return;
          try{ if (navigator.vibrate) navigator.vibrate(18); }catch(err){}
          try{ t.alMantener(); }catch(err){}
        }, 550);
      });
      el.addEventListener('pointerup', clearHold);
      el.addEventListener('pointercancel', clearHold);
      el.addEventListener('pointermove', function(){ if (el.__arrastro) clearHold(); });
      el.addEventListener('contextmenu', function(e){ e.preventDefault(); });
    }
    if (!esPC()) activarArrastre(el);
  }

  function pasar(){
    if (!mazo) return false;
    var len = mazo.tarjetas.length;
    if (len < 2) return false;                   // con una sola no hay a dónde ir
    if (esPC()){ if (!coverPuedeMover()) return false; mazo.i = (mazo.i + 1) % len; pintarCover(false); return true; }
    var deck = document.getElementById('htDeck');
    var top = deck && deck.querySelector('.ht-card:not(.detras1):not(.detras2):not(.ht-fantasma)');
    if (top){
      top.classList.add('vuela');
      top.style.transform = 'translateX(-130vw) translateY(-4vh) rotate(-22deg)';
      // Las de atrás suben a su nuevo lugar mientras la de arriba vuela:
      // la transición base de .ht-card hace el resto.
      var d1 = deck.querySelector('.ht-card.detras1');
      var d2 = deck.querySelector('.ht-card.detras2');
      if (d1){ d1.classList.remove('detras1'); cablearTope(d1, mazo.tarjetas[(mazo.i + 1) % len]); }
      if (d2){ d2.classList.remove('detras2'); d2.classList.add('detras1'); }
      setTimeout(function(){ if (mazo){ mazo.i = (mazo.i + 1) % len; pintar(); } }, 330);
    } else {
      mazo.i = (mazo.i + 1) % len; pintar();
    }
    return true;
  }

  // Deslizar a la derecha va a la tarjeta anterior con el MISMO vuelo que al
  // pasar, pero espejado: la de arriba vuela girando hacia la derecha y la
  // anterior sube desde atrás a su lugar. El mazo es un bucle para los dos
  // lados: desde la primera aparece la última.
  function volver(){
    if (!mazo || mazo.tarjetas.length < 2) return false;
    if (esPC()){ if (!coverPuedeMover()) return false; mazo.i = (mazo.i - 1 + mazo.tarjetas.length) % mazo.tarjetas.length; pintarCover(false); return true; }
    var deck = document.getElementById('htDeck');
    var top = deck && deck.querySelector('.ht-card:not(.detras1):not(.detras2):not(.ht-fantasma)');
    if (top){
      // La que se va queda volando por encima del mazo mientras abajo ya
      // está pintada la anterior; al terminar el vuelo, desaparece.
      top.classList.add('ht-fantasma', 'vuela');
      top.style.zIndex = '30';
      top.style.transform = 'translateX(130vw) translateY(-4vh) rotate(22deg)';
      setTimeout(function(){ if (top.parentNode) top.parentNode.removeChild(top); }, 470);
    }
    mazo.i = (mazo.i - 1 + mazo.tarjetas.length) % mazo.tarjetas.length;
    pintar();
    var nuevo = deck && deck.querySelector('.ht-card:not(.detras1):not(.detras2):not(.ht-fantasma)');
    if (nuevo){
      // Arranca un pasito atrás y sube a su lugar: igual que cuando se pasa.
      nuevo.classList.add('detras1');
      void nuevo.offsetWidth;                    // forzar el punto de partida
      nuevo.classList.remove('detras1');
    }
    return true;
  }

  function activarArrastre(el){
    if (esPC()) return;
    // La carta toma el dedo enseguida (capture), desde título, lista o botón.
    // Si no, el scroll de la lista cancela el gesto y solo se agarra arriba.
    var x0 = 0, y0 = 0, lastY = 0, dx = 0, dy = 0, arrastrando = false, dir = 0, modo = '';
    var lista = null;
    el.addEventListener('pointerdown', function(e){
      if (e.button != null && e.button !== 0) return;
      el.classList.remove('demo');
      // Deja sin efectos la entrada en cascada si el usuario agarra la carta
      // en pleno vuelo: el dedo debe mandar enseguida (v622).
      el.style.transition = ''; el.style.opacity = ''; el.style.transform = '';
      arrastrando = true; modo = '';
      x0 = e.clientX; y0 = e.clientY; lastY = e.clientY; dx = 0; dy = 0; dir = 0; el.__arrastro = false;
      lista = (e.target && e.target.closest) ? e.target.closest('.ht-lista') : null;
      el.__downTarget = e.target;
      try{ el.setPointerCapture(e.pointerId); }catch(err){}
    }, true);
    el.addEventListener('pointermove', function(e){
      if (!arrastrando) return;
      dx = e.clientX - x0;
      dy = e.clientY - y0;
      if (!modo){
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        if (Math.abs(dx) >= Math.abs(dy) + 1) modo = 'swipe';
        else if (lista) modo = 'scroll';
        else modo = 'swipe';
      }
      if (modo === 'swipe'){
        if (e.cancelable) e.preventDefault();
        if (!el.__arrastro){
          el.__arrastro = true;
          el.classList.add('arrastre');
        }
        if (dx !== 0){
          var nueva = dx < 0 ? 1 : -1;
          if (nueva !== dir){ dir = nueva; asomar(dir); }
          el.style.transform = 'translateX(' + dx + 'px) rotate(' + (dx / 20) + 'deg)';
        }
      } else if (modo === 'scroll' && lista){
        lista.scrollTop += (lastY - e.clientY);
        lastY = e.clientY;
        if (e.cancelable) e.preventDefault();
      }
    }, { capture: true, passive: false });
    el.addEventListener('touchmove', function(e){
      if (arrastrando && modo){ if (e.cancelable) e.preventDefault(); }
    }, { capture: true, passive: false });
    function soltar(){
      if (!arrastrando) return;
      arrastrando = false;
      el.classList.remove('arrastre');
      if (el.__arrastro && dx < -80 && pasar()){ /* pasó */ }
      else if (el.__arrastro && dx > 80 && volver()){ /* volvió */ }
      else if (el.__arrastro){
        el.classList.add('volver'); el.style.transform = '';
        setTimeout(function(){ el.classList.remove('volver'); }, 360);
        if (dir === -1) asomar(1);
      }
      dir = 0;
      el.__arrastro = false; // un gesto que no pasó no bloquea el próximo toque
    }
    el.addEventListener('pointerup', soltar, true);
    el.addEventListener('pointercancel', soltar, true);
    el.addEventListener('click', function(e){
      if (el.__arrastro || (modo === 'scroll' && Math.abs(dy) > 10)){
        e.stopPropagation(); e.preventDefault(); return;
      }
      // El setPointerCapture del arrastre puede hacer que el click final
      // llegue a la CARTA en vez del renglón/botón tocado (lo que dejaba
      // muertas las filas de la lista). Si el toque empezó en un elemento
      // accionable, se re-dirige el click a ese elemento.
      if (e.target.closest && e.target.closest('.ht-lista li')) return; // llegó directo a la fila: curso normal
      var orig = el.__downTarget;
      if (!orig || orig === el) return;
      var acc = orig;
      while (acc && acc !== el && !acc.onclick) acc = acc.parentNode;
      if (acc && acc !== el && acc.onclick){
        e.stopPropagation(); e.preventDefault();
        try{ acc.onclick(e); }catch(err){}
      }
    }, true);
  }

  /* ---------- integración con el Home ---------- */
  function esHome(){
    var v = document.getElementById('view-home');
    return !!(v && v.classList.contains('active'));
  }
  // El mazo es del distribuidor logueado: nunca sobre el candado, nunca
  // para la sesión administradora, nunca sin perfil cargado.
  function sesionDeDistribuidor(){
    try{
      var lock = document.getElementById('lockScreen');
      if (lock && !lock.classList.contains('hidden')) return false;
      if (window.APPIAuth && window.APPIAuth.isEnabled && window.APPIAuth.isEnabled()){
        var p = window.APPIAuth.currentProfile ? window.APPIAuth.currentProfile() : null;
        if (!p || p.rol === 'admin') return false;
      }
      return true;
    }catch(e){ return false; }
  }
  var autoAbierto = false;
  // v919 · El mazo es la función estrella: aparece en cuanto la app dejó de
  // estar cubierta, sin pantalla de arranque y sin la elección de titular/socio
  // abierta. YA NO espera a la sesión autorizada contra la nube. Las tarjetas se
  // arman con lo que hay en el teléfono (`listaUsuariosHome()` lee la planilla
  // de localStorage) y `repintarSiCambio()` las completa cuando llega la
  // sincronización. Antes esta puerta exigía `isLocallyAuthorized()`, que con la
  // sesión de más de `offlineDays` —lo habitual en quien abre la app cada
  // tanto— depende de un pedido a la nube sin tiempo máximo: medido, el mazo
  // salía a los 9,4 s con 4G débil y NO salía nunca si la nube no contestaba.
  function appTerminoDeCargar(){
    try{
      var boot = document.getElementById('bootScreen');
      if (boot && !boot.classList.contains('gone') && boot.offsetParent !== null) return false;
      var persona = document.getElementById('personChoiceOverlay');
      if (persona && !persona.hidden) return false;
      if (window.__appiCubriendoInicio) return false;
      // La elección de titular/socio sí bloquea: sin eso las tarjetas mostrarían
      // los números de otra persona.
      if (window.APPIAuth && window.APPIAuth.isEnabled && window.APPIAuth.isEnabled()){
        if (window.APPIAuth.needsPersonChoice && window.APPIAuth.needsPersonChoice()) return false;
      }
      return true;
    }catch(e){ return false; }
  }
  // v919 · La espera no se rinde más. Cortaba a los 6,4 s (400 × 16 ms) y, como
  // `autoAbierto` ya estaba en true, el mazo no volvía a abrirse en toda la
  // visita: con la red lenta la distribuidora se quedaba sin tarjetas hasta
  // salir del Home y volver a entrar. Ahora reintenta mientras la app viva, con
  // un escalonado que abre al instante cuando se puede y no gasta batería
  // después: 16 ms los primeros 2 s, 250 ms hasta los 10 s, 1 s de ahí en más.
  var esperandoApertura = false;
  function alEntrarAlHome(){
    if (!sesionDeDistribuidor() || !esHome()) return;
    css();
    if (autoAbierto || esperandoApertura) return;
    autoAbierto = true;
    if (localStorage.getItem('appi_tarjetas_auto') === '0') return;
    esperandoApertura = true;
    var empezo = Date.now();
    (function esperar(){
      if (document.getElementById('htOverlay')){ esperandoApertura = false; return; }
      // Si se fue del Home la espera queda en suspenso (no se cancela): al volver
      // abre el mazo sin depender de otro `showView`.
      if (esHome() && appTerminoDeCargar()){
        if (abrir()){ esperandoApertura = false; return; }
      }
      var paso = Date.now() - empezo;
      setTimeout(esperar, paso < 2000 ? 16 : (paso < 10000 ? 250 : 1000));
    })();
  }

  function envolver(){
    if (window.__htWrapped) return;
    if (typeof window.showView !== 'function') return;
    window.__htWrapped = true;
    var orig = window.showView;
    window.showView = function(id){
      var r = orig.apply(this, arguments);
      try{
        // v804: al volver al Home, home-limpio reconstruye #homeLimpio (con el
        // mazo adentro) y alEntrarAlHome re-abre el mazo con tarjetas nuevas:
        // el listado del día y sus colores (verde/rojo) quedan a punto.
        if (id === 'view-home'){ autoAbierto = false; alEntrarAlHome(); }
        else { autoAbierto = false; }
      }catch(e){}
      return r;
    };
    if (esHome()) alEntrarAlHome();
    if (!window.__htCoverMq && window.matchMedia){
      window.__htCoverMq = window.matchMedia('(min-width:1024px)');
      var onMq = function(){ try{ if (mazo && esHome()){ mazo.coverDOM = false; mazo.coverDeal = false; pintar(); } }catch(e){} };
      if (window.__htCoverMq.addEventListener) window.__htCoverMq.addEventListener('change', onMq);
      else if (window.__htCoverMq.addListener) window.__htCoverMq.addListener(onMq);
    }
    // Si el Home se repintó con el mazo abierto, se vuelve a montar donde
    // estaba, conservando la tarjeta en la que se había quedado.
    setInterval(function(){
      if (!esHome()) return;
      if (inlineAbierto && mazo && !document.getElementById('htOverlay')) abrir(true);
    }, 2500);
  }

  window.APPIHomeTarjetas = {
    abrir: abrir,
    cerrar: cerrar,
    pasar: pasar,
    volver: volver,
    armarTarjetas: armarTarjetas,
    mejorAccionHoy: mejorAccionHoy,
    cuantasNovedades: cuantasNovedades,
    fraseDelDia: fraseDelDia,
    FRASES: FRASES,
    ventanaRinnova: ventanaRinnova,
    ventanaPromoBotella: ventanaPromoBotella,
    esDucha: esDucha,
    colaDuchaRinnova: colaDuchaRinnova,
    colaCanje: colaCanje,
    colaPromoBotella: colaPromoBotella,
    textoPromoBotella: textoPromoBotella,
    enLasDiez: enLasDiez,
    topeHoy: topeHoy,
    tarjetaMetodoEnvio: tarjetaMetodoEnvio,
    tarjetaLlegamos: tarjetaLlegamos,
    tarjetaGanaste: tarjetaGanaste,
    tarjetaCampus: tarjetaCampus,
    tarjetaCapacitacion: tarjetaCapacitacion,
    tarjetaVivoPsa: tarjetaVivoPsa,
    tarjetaRacha: tarjetaRacha,
    tarjetaPbEquipo: tarjetaPbEquipo,
    contextoCapacitacion: contextoCapacitacion,
    tarjetaPromoBotella: tarjetaPromoBotella,
    textoMarcador: textoMarcador
  };

  window.addEventListener('appi-campus-unlocked', function(){
    try{
      if (typeof window.renderHomeCompleto === 'function') window.renderHomeCompleto();
      if (!esHome() || !mazo) return;
      var nuevas = armarTarjetas();
      mazo.i = nuevas.length ? Math.min(mazo.i, nuevas.length - 1) : 0;
      mazo.tarjetas = nuevas;
      pintar();
    }catch(e){}
  });

  function repintarSiCambio(){
    try{
      if (!document.getElementById('htOverlay') || !mazo || !mazo.tarjetas) return;
      // La sync/refresco trajo (o no) data nueva: si no cambió nada, no repintar —
      // repintar crea las cartas desde cero y mata el "hamaca" de demo.
      var nuevas = armarTarjetas();
      var cambió = nuevas.length !== mazo.tarjetas.length;
      if (!cambió){
        for (var i = 0; i < nuevas.length; i++){
          if ((nuevas[i].html || '') !== (mazo.tarjetas[i].html || '') || (nuevas[i].cat || '') !== (mazo.tarjetas[i].cat || '')){ cambió = true; break; }
        }
      }
      if (!cambió) return;
      mazo.i = nuevas.length ? (mazo.i % nuevas.length) : 0;
      mazo.tarjetas = nuevas;
      mazo.demoHecha = true; // el vaivén ya se vio al abrir; no lo re-encendemos
      // v644: si la lista cambió con la misma cantidad de tarjetas (p. ej. la
      // capacitación sale y entra la de cuenta MI PSA), el DOM del cover hay
      // que rearmarlo: sin esto las cartas viejas quedan pegadas.
      mazo.coverDOM = false;
      pintar();
    }catch(e){}
  }

  window.addEventListener('appi-datasync-applied', repintarSiCambio);
  window.addEventListener('appi-linea-cambiaron', function(){ setTimeout(repintarSiCambio, 120); });
  window.addEventListener('appi-bonos-cambiaron', function(){ setTimeout(repintarSiCambio, 120); });
  // v919: la planilla se analiza en segundo plano (a los 8 s del arranque, o al
  // entrar a la vista Usuarios). Con el mazo abierto enseguida —que ahora se
  // arma con lo que hay en el teléfono— faltaba este aviso: sin él las tarjetas
  // de clientes y de garantía seguían con la lista sin agrupar hasta que una
  // sincronización cualquiera las repintara.
  window.addEventListener('appi-usuarios-cambiaron', function(){ setTimeout(repintarSiCambio, 120); });

  // v642 · El mazo se refresca cuando llega el contenido del Campus o cuando
  // avanza el avance de una clase (la tarjeta cambia sus chips al instante).
  function refrescarPorCapacitacion(){
    try{
      if (!mazo || !mazo.tarjetas) return;
      if (!document.getElementById('htOverlay')){ mazo.tarjetas = armarTarjetas(); return; }
      repintarSiCambio();
    }catch(e){}
  }
  try{
    if (window.APPICampusPSA && typeof window.APPICampusPSA.cargarContenido === 'function'){
      window.APPICampusPSA.cargarContenido().then(refrescarPorCapacitacion).catch(function(){});
    }
  }catch(e){}
  window.addEventListener('appi-campus-avance', function(){ setTimeout(refrescarPorCapacitacion, 80); });
  // v644: cuando cambia el estado de la cuenta MI PSA entra/sale la tarjeta
  // de aviso y la de capacitación se reevalúa.
  window.addEventListener('appi-campus-estado', function(){ setTimeout(refrescarPorCapacitacion, 80); });
  window.addEventListener('appi-campus-contenido', function(){ setTimeout(refrescarPorCapacitacion, 80); });

  function intentarEnvolver(){
    try{ css(); }catch(e){}
    envolver();
    if (window.__htWrapped) return;
    setTimeout(intentarEnvolver, 16);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', intentarEnvolver);
  else intentarEnvolver();
})();
