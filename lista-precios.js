/* APPI · Lista de precios tienda PSA + presupuesto PDF */
(function () {
  'use strict';

  var LS = 'appi_lista_carrito_v1';
  var LS_DESC = 'appi_lista_desc_v1';
  var LS_FAB = 'appi_lista_fab_v1';
  try { localStorage.removeItem(LS_FAB); } catch (e) {}
  var LS_PAGO = 'appi_lista_pago_v1';
  var LS_BOT = 'appi_lista_bot_v1';
  var CAT = null;
  var BENEFICIOS = { campanas: [] };
  var descuentoAbierto = '';
  var BOT_G = 44;
  var BOT_ANIOS = 450;
  var BOT_M2 = 0.018;
  var BOT_PETROLEO = 1.9;
  var VIDA = [
    { k: ['SENIOR4', 'SENIOR 4'], litros: 36000, meses: 36, kit: 1, purif: 1 },
    { k: ['S-1000', 'S·1000', 'S•1000'], litros: 80000, meses: 36, kit: 1, purif: 1 },
    { k: ['QUANTUM'], litros: 30000, meses: 36, purif: 1 },
    { k: ['IONTRIX'], litros: 40000, meses: 24 },
    { k: ['SENIK'], litros: 8000, meses: 18, purif: 1 },
    { k: ['VERO'], litros: 15000, meses: 18, kit: 1, purif: 1 },
    { k: ['MINI'], litros: 12000, meses: 12, kit: 1, purif: 1 },
    { k: ['RINNOVA', 'DUCHA'], litros: 150000, meses: 6 },
    { k: ['C3'], litros: 2000, meses: 6 },
    { k: ['SENIOR'], litros: 36000, meses: 36, kit: 1, purif: 1 },
    { k: ['STOPPER'], litros: 0, meses: 6 }
  ];
  var ENV_L = 1371;
  var ENV_G = 45;
  var ENV_ESC = [
    { l: 2, t: '2 litros diarios', s: 'hogar soltero' },
    { l: 4, t: '4 litros diarios', s: 'hogar con o sin bebé' },
    { l: 8, t: '8 litros diarios', s: 'hogar familia tipo' }
  ];
  var TRATA_INTRO = 'Hoy esa familia toma lo que sale de la canilla. Mañana puede tomar lo que el equipo deja pasar. La diferencia no se juega en un vaso: se juega en años, mate a mate.';
  var TRATA = {
    cloro: { nom: 'Cloro', txt: 'La red lo pone para que el agua viaje sin microbios. En casa ya no hace falta: queda gusto a pileta, reseca piel, pelo y mucosas, irrita ojos en la ducha y, al calentar (mate, té, comida), forma THM. Tomarlo todos los días es tragar el desinfectante y sus derivados. Bajarlo es el primer paso entre el agua que venís tomando y el agua que vas a tomar.' },
    thm: { nom: 'THM (trihalometanos)', txt: 'Se forman solos cuando el cloro se junta con materia orgánica. No se ven ni se huelen. En cada vaso, cada mate y cada comida entran al cuerpo. Con el consumo de años se los relaciona con más riesgo en vejiga e hígado. No es un susto de un día: es lo invisible de la canilla, todos los días.' },
    hierro: { nom: 'Hierro', txt: 'Sale de caños viejos o de agua de pozo. Da gusto metálico, mancha ropa y sanitarios, y en exceso puede sentar mal el estómago. No es el más grave, pero es la señal de que el agua arrastra lo que hay en las cañerías. Sacarlo es paladar limpio y menos óxido en lo que tomás.' },
    plomo: { nom: 'Plomo', txt: 'Puede salir de caños o soldaduras antiguas. No se ve, no se siente, no tiene gusto. El cuerpo no lo elimina bien: se acumula. En chicos afecta el desarrollo y el aprendizaje; en grandes, tensión y riñón. No hay una dosis “segura” para crecer. Por eso conviene no pasarlo en el agua de todos los días.' },
    solidos: { nom: 'Sólidos en suspensión', txt: 'Tierra, óxido y partículas del tanque o de la red. El agua se ve turbia o deja poso: eso también se toma. Pueden llevar microbios y tapan los medios de adentro. Si se ve sucia, no es “solo tierra”: es lo que está entrando al vaso.' },
    dureza: { nom: 'Sarro / dureza', txt: 'Calcio y magnesio. No es un veneno, pero el consumo constante deja sarro en el cuerpo de la casa: cafetera, termo, flor de ducha, caños, y la piel queda áspera. Tratarlo es otra agua al tacto y menos incrustación. El estudio dice si esa casa la tiene dura.' },
    arsenico: { nom: 'Arsénico', txt: 'En varias zonas de Argentina (también Córdoba) está en el agua de pozo, de origen natural. No se ve ni se siente. Tomarlo años se asocia a lesiones en la piel y a más riesgo de cáncer de piel, pulmón y vejiga. No es un maybe de un vaso: es el agua de esa casa, todos los días.' },
    algas: { nom: 'Bacterias y algas (pileta)', txt: 'En la pileta se reproducen con el calor y el uso. Tragar esa agua o bañarse con exceso de cloro irrita ojos, piel y puede sentar mal la panza. Ionizar es otra agua para el cuerpo que se mete a nadar, con menos químico.' },
    aire_particulas: { nom: 'Ácaros, polvo y alérgenos', txt: 'Partículas microscópicas en suspensión en ambientes cerrados. Provocan alergias respiratorias, congestión y asma. Retenerlas con filtro HEPA purifica el aire que respirás en tu hogar u oficina todo el día.' },
    aire_humo_olores: { nom: 'Humo, COV y malos olores', txt: 'Gases de combustión, humo de tabaco, compuestos orgánicos volátiles y olor a encierro o humedad. Su inhalación continua afecta las vías respiratorias. El carbón activado los neutraliza eficazmente.' },
    gasificado_salud: { nom: 'Consumo de gaseosas y plásticos', txt: 'Las bebidas comerciales contienen exceso de sodio, azúcares y conservantes, además de generar miles de botellas plásticas descartables. Preparar soda en casa con agua purificada cuida tu salud y el planeta.' },
    sarro_vivienda: { nom: 'Incrustaciones en cañerías y artefactos', txt: 'El agua dura genera sarro que obstruye termotanques, calderas, lavarropas y griferías, aumentando el consumo de gas/luz y arruinando prendas y vajilla. Ablandar el agua protege toda la instalación.' },
    hidra_toxinas: { nom: 'Bisfenol A (BPA) y microplásticos', txt: 'Las botellas plásticas descartables liberan toxinas y microplásticos en el agua que bebemos. Utilizar recipientes reutilizables seguros y térmicos protege tu cuerpo y mantiene tu agua siempre fresca.' }
  };
  var TRATA_ORDEN = ['cloro', 'thm', 'hierro', 'plomo', 'solidos', 'dureza', 'arsenico', 'algas'];
  var TRATA_EQ = [
    { k: ['SENIOR4', 'SENIOR 4'], keys: ['cloro', 'thm', 'hierro', 'plomo'] },
    { k: ['S-1000', 'S·1000', 'S•1000'], keys: ['cloro', 'thm', 'hierro', 'plomo'] },
    { k: ['SENIK'], keys: ['arsenico', 'cloro', 'thm', 'hierro', 'plomo'] },
    { k: ['QUANTUM'], keys: ['dureza', 'cloro', 'thm'] },
    { k: ['IONTRIX'], keys: ['algas'] },
    { k: ['VERO'], keys: ['cloro', 'thm', 'hierro', 'plomo'] },
    { k: ['MINI'], keys: ['cloro', 'solidos'] },
    { k: ['POLI'], keys: ['cloro', 'hierro', 'plomo', 'dureza'] },
    { k: ['RINNOVA', 'DUCHA'], keys: ['cloro', 'hierro', 'plomo'] },
    { k: ['C3'], keys: ['cloro', 'thm', 'solidos'] },
    { k: ['SENIOR'], keys: ['cloro', 'thm', 'hierro', 'plomo'] },
    { k: ['STOPPER'], keys: ['solidos'] },
    { k: ['PORTÁTIL', 'PORTATIL'], keys: ['cloro'] },
    { k: ['POLI 2', 'POLI2'], keys: ['dureza'] },
    { k: ['ROPOT', 'OSMOSIS', 'ÓSMOSIS'], keys: ['arsenico', 'dureza', 'cloro', 'thm', 'hierro', 'plomo'] },
    { k: ['AIRE'], keys: ['aire_particulas', 'aire_humo_olores'] },
    { k: ['SODA', 'BURBY'], keys: ['gasificado_salud'] },
    { k: ['DOMUS'], keys: ['dureza', 'sarro_vivienda'] },
    { k: ['DUO'], keys: ['cloro', 'thm'] },
    { k: ['GRIFERÍA', 'GRIFERIA', 'BICOMANDO'], keys: ['cloro', 'plomo'] },
    { k: ['BOTELLA', 'TERMO', 'MATE'], keys: ['hidra_toxinas'] }
  ];
  // PDF oficiales que PSA publica en DIP. El workflow de precios controla el
  // hash de cada PDF y regenera estas imágenes cuando PSA reemplaza el archivo
  // aun si conserva el mismo enlace.
  var CMP_OFICIAL_SKU = {
    '611010510': 'senior4', // Senior4 Bianco
    '611010530': 'senior4', // Senior4 Nero
    '611010560': 'senior4', // Senior4 Grigio
    '611010730': 'senior4', // Senior4 Terra
    '611010580': 'senior',
    '611120200': 's1000',
    '611120210': 's1000',
    '611120220': 's1000',
    '611030540': 'senik',
    '611030560': 'senik',
    '617110040': 'burby',
    '617110050': 'burby'
  };
  var TRATA_CORTO = {
    cloro: 'Mejora el olor y el sabor del agua.',
    thm: 'Compuestos derivados de la cloración.',
    hierro: 'Reduce sabor metálico y manchas.',
    plomo: 'Metal que puede acumularse en el cuerpo.',
    solidos: 'Disminuye partículas en suspensión.',
    dureza: 'Reduce sarro e incrustaciones.',
    arsenico: 'Contaminante invisible del agua.',
    gasificado_salud: 'Menos envases y bebidas comerciales.'
  };
  var PLANES = { cuotas: [3, 6, 9, 12, 15, 18], bancos: [], vigencia: '' };
  // Medios de pago y cuotas según la Lista de Precios PSA (lpm.psa.com.ar).
  // No trae fechas de vigencia: la vigencia aplicable sigue siendo la del
  // legal auditado de psa-planes.json.
  var MEDIOS_LPM = null;
  var filtro = 'todos';
  var busca = '';
  var GRUPOS = [
    { id: 'todos', t: 'Todos' },
    { id: 'ingreso', t: 'Opciones de ingreso' },
    { id: 'packs', t: 'Packs PSA' },
    { id: 'Purificadores', t: 'Purificadores' },
    { id: 'Gasificador', t: 'Gasificador' },
    { id: 'Purificador Osmosis Inversa', t: 'Ósmosis Inversa' },
    { id: 'Purificador de Aire', t: 'Purificador de Aire' },
    { id: 'Accesorios para la instalación', t: 'Instalación y Canillas' },
    { id: 'Reposiciones', t: 'Reposiciones' },
    { id: 'Repuestos/mantenim. productos', t: 'Repuestos y Mantenimiento' },
    { id: 'Servicios', t: 'Servicios' },
    { id: 'Botellas', t: 'Botellas y Mates' },
    { id: 'Material Promocional', t: 'Material Promocional' },
    { id: 'Análisis de laboratorio', t: 'Análisis de Laboratorio' },
    { id: 'Olivare', t: 'Olivare' }
  ];
  var GRUPO_TIT = {
    ingreso: 'Opciones de ingreso',
    packs: 'Packs PSA',
    'Purificadores': 'Purificadores',
    'Gasificador': 'Gasificador',
    'Purificador Osmosis Inversa': 'Purificador Ósmosis Inversa',
    'Purificador de Aire': 'Purificador de Aire',
    'Accesorios para la instalación': 'Accesorios para la Instalación',
    'Reposiciones': 'Reposiciones',
    'Repuestos/mantenim. productos': 'Repuestos y Mantenimiento de Productos',
    'Servicios': 'Servicios',
    'Botellas': 'Botellas',
    'Material Promocional': 'Material Promocional',
    'Análisis de laboratorio': 'Análisis de Laboratorio',
    'Olivare': 'Olivare'
  };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(n) { return '$' + Math.round(Number(n) || 0).toLocaleString('es-AR'); }

  // Las promociones de producto viven separadas de los precios base. De este
  // modo vencen solas y nunca convierten un precio temporal en precio de lista.
  function fechaArgentinaISO() {
    try {
      if (window.__APPI_FECHA_PROMO__) return String(window.__APPI_FECHA_PROMO__).slice(0, 10);
      var partes = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Argentina/Buenos_Aires', year: 'numeric', month: '2-digit', day: '2-digit'
      }).formatToParts(new Date());
      var out = {};
      partes.forEach(function (x) { if (x.type !== 'literal') out[x.type] = x.value; });
      return out.year + '-' + out.month + '-' + out.day;
    } catch (e) {
      var d = new Date();
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }
  }
  function promoRango(campana) {
    var desde = String((campana && campana.desde) || '').split('-');
    var hasta = String((campana && campana.hasta) || '').split('-');
    if (desde.length < 3 || hasta.length < 3) return '';
    var d1 = Number(desde[2]), d2 = Number(hasta[2]);
    var m1 = Number(desde[1]), m2 = Number(hasta[1]);
    return m1 === m2 ? (d1 + ' al ' + d2 + '/' + m2) : (d1 + '/' + m1 + ' al ' + d2 + '/' + m2);
  }
  function beneficioProducto(p, modalidad) {
    if (!p || !BENEFICIOS || !Array.isArray(BENEFICIOS.campanas)) return null;
    var hoy = fechaArgentinaISO();
    var sku = String(p.sku || '');
    var nombre = String(p.nombre || '').trim().toUpperCase();
    for (var i = 0; i < BENEFICIOS.campanas.length; i++) {
      var c = BENEFICIOS.campanas[i] || {};
      if (!c.desde || !c.hasta || hoy < c.desde || hoy > c.hasta) continue;
      var productosPromo = Array.isArray(c.productos) ? c.productos : [];
      for (var j = 0; j < productosPromo.length; j++) {
        var regla = productosPromo[j] || {};
        var modalidades = Array.isArray(regla.aplica) ? regla.aplica : (Array.isArray(c.aplica) ? c.aplica : ['normal', 'canje']);
        if (modalidad && modalidades.indexOf(modalidad) < 0) continue;
        var coincideSku = !!sku && (regla.skus || []).map(String).indexOf(sku) >= 0;
        var coincideNombre = !!nombre && (regla.nombres || []).map(function (n) { return String(n || '').trim().toUpperCase(); }).indexOf(nombre) >= 0;
        // La extensión CyberWeek alcanza a cualquier precio de Plan Canje
        // habilitado. Las reglas específicas están antes y ganan, por lo que
        // Iontrix 3 conserva el 25% y Senior4 su 10%, sin acumular descuentos.
        var coincideCanjeGeneral = regla.todos_con_canje === true && modalidad === 'canje' && Number(p.plan_canje) > 0;
        if (!coincideSku && !coincideNombre && !coincideCanjeGeneral) continue;
        var pct = Number(regla.porcentaje) || 0;
        if (pct <= 0 || pct >= 100) continue;
        return {
          id: c.id || '', nombre: c.nombre || 'Promoción', desde: c.desde, hasta: c.hasta,
          porcentaje: pct, familia: regla.familia || '', modalidad: modalidad || '',
          noAcumulable: c.no_acumulable !== false
        };
      }
    }
    return null;
  }
  function productoConBeneficio(p) {
    if (!p) return p;
    var benNormal = beneficioProducto(p, 'normal');
    var benCanje = beneficioProducto(p, 'canje');
    if (!benNormal && !benCanje) return p;
    var out = Object.assign({}, p);
    var precioBase = Number(p.precio) || 0;
    var canjeBase = Number(p.plan_canje) || 0;
    if (benNormal && precioBase > 0) {
      out.precio_original = precioBase;
      out.precio = Math.round(precioBase * (1 - benNormal.porcentaje / 100));
      out.beneficio_producto = benNormal;
    }
    if (benCanje && canjeBase > 0) {
      out.plan_canje_original = canjeBase;
      out.plan_canje = Math.round(canjeBase * (1 - benCanje.porcentaje / 100));
      out.beneficio_canje = benCanje;
    }
    return out;
  }
  function sinMarca(s) {
    return String(s || '')
      .replace(/\bAPPI\b/gi, '')
      .replace(/\bPSA\b/gi, '')
      .replace(/\s{2,}/g, ' ')
      .replace(/\s+([·\-,])/g, '$1')
      .replace(/^[\s·\-—]+|[\s·\-—]+$/g, '')
      .trim();
  }


  function descuentos() {
    try { return JSON.parse(localStorage.getItem(LS_DESC) || '{}') || {}; } catch (e) { return {}; }
  }
  function guardarDescuentos(d) {
    try { localStorage.setItem(LS_DESC, JSON.stringify(d)); } catch (e) {}
  }
  function getDesc(sku) { return Number(descuentos()[sku]) || 0; }
  function setDesc(sku, pct) {
    var d = descuentos();
    pct = Number(pct) || 0;
    if (pct <= 0) delete d[sku];
    else d[sku] = pct;
    guardarDescuentos(d);
  }

  function carrito() {
    try { return JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) { return {}; }
  }
  function guardarCarrito(c) {
    try { localStorage.setItem(LS, JSON.stringify(c)); } catch (e) {}
  }
  function qty(sku) { return Math.max(0, Number(carrito()[sku]) || 0); }
  function setQty(sku, n) {
    var c = carrito();
    n = Math.max(0, Math.round(Number(n) || 0));
    if (n <= 0) delete c[sku];
    else c[sku] = n;
    guardarCarrito(c);
  }

  // La Lista de precios no ofrece líneas promocionales: se excluyen tanto los
  // productos marcados por el catálogo como los combos/promos que el proveedor
  // publique sin metadatos. El resto del catálogo conserva su precio publicado.
  function esProductoPromocional(p) {
    if (!p) return false;
    var nombre = String(p.nombre || '').toUpperCase();
    // La tienda también marca como `promo` productos normales con un beneficio
    // temporal (Senik y Soda, por ejemplo). Sólo se ocultan las líneas cuyo
    // nombre oficial es realmente un combo o una promoción independiente.
    return !p.lista_oficial && /\b(?:PROMO|COMBO)\b/.test(nombre);
  }
  function productos() {
    return (CAT && CAT.productos ? CAT.productos : []).filter(function (p) {
      return !esProductoPromocional(p);
    });
  }
  // Clave de carrito: el sku; para los productos que solo figuran en la
  // lista con acuerdo (sin sku de tienda) se usa el nombre, para que cada
  // uno tenga su propia línea en el presupuesto.
  var _catClaves = null, _skusDuplicados = {};
  function claveSku(p) {
    if (_catClaves !== CAT) {
      _catClaves = CAT;
      _skusDuplicados = {};
      var conteo = {};
      (CAT && CAT.productos || []).forEach(function (item) {
        if (item && item.sku) conteo[item.sku] = (conteo[item.sku] || 0) + 1;
      });
      Object.keys(conteo).forEach(function (sku) { if (conteo[sku] > 1) _skusDuplicados[sku] = true; });
    }
    if (p && p.sku && !_skusDuplicados[p.sku]) return p.sku;
    return 'n:' + String((p && p.nombre) || '').toLowerCase().trim();
  }
  // Líneas "Plan canje" de la lista con acuerdo: sublínea del mismo
  // producto al precio de canje (el PDF las imprime debajo del producto).
  // En la Lista de precios figuran como línea propia para poder cotizar
  // al precio de canje (buscá "canje" y aparecen todas).
  var CANJE_SUF = '::canje';
  function esClaveCanje(key) { return String(key || '').slice(-CANJE_SUF.length) === CANJE_SUF; }
  function lineaCanje(p) {
    return {
      clave: claveSku(p) + CANJE_SUF, sku: p.sku || '',
      nombre: p.nombre + ' (PLAN CANJE)', precio: p.plan_canje,
      precio_original: p.plan_canje_original || p.plan_canje,
      beneficio_producto: p.beneficio_canje || null,
      foto: p.foto, grupo: p.grupo, seccion: p.seccion, canje: true, precio_verificado_pdf: p.canje_verificado_pdf,
      lpm: p.lpm || null
    };
  }
  function lineasLista() {
    var out = [];
    productos().forEach(function (base) {
      var p = productoConBeneficio(base);
      var canjeValido = Number(p.plan_canje) > 0 && Number(p.plan_canje) < Number(p.precio);
      out.push({
        clave: claveSku(p),
        sku: p.sku || '',
        nombre: p.nombre,
        precio: p.precio,
        precio_verificado_pdf: p.precio_verificado_pdf,
        canje_verificado_pdf: p.canje_verificado_pdf,
        precio_original: p.precio_original || p.precio,
        beneficio_producto: p.beneficio_producto || null,
        beneficio_canje: p.beneficio_canje || null,
        foto: p.foto,
        grupo: p.grupo,
        seccion: p.seccion,
        composicion: p.composicion || '',
        url: p.url || '',
        plan_canje: canjeValido ? Number(p.plan_canje) : 0,
        plan_canje_original: canjeValido ? Number(p.plan_canje_original || p.plan_canje) : 0,
        canjeClave: canjeValido ? claveSku(p) + CANJE_SUF : '',
        lpm: p.lpm || null
      });
    });
    return out;
  }
  function porSku(sku) {
    var list = productos();
    if (esClaveCanje(sku)) {
      var base = String(sku).slice(0, -CANJE_SUF.length);
      for (var j = 0; j < list.length; j++) {
        var pCanje = productoConBeneficio(list[j]);
        if (pCanje.plan_canje && claveSku(pCanje) === base) return lineaCanje(pCanje);
      }
      return null;
    }
    for (var i = 0; i < list.length; i++) {
      if (claveSku(list[i]) === sku) return productoConBeneficio(list[i]);
    }
    return null;
  }
  function filtrados() {
    var q = busca.trim().toLowerCase();
    var list = lineasLista();
      var res = list.filter(function (L) {
        if (filtro === 'todos') {
          // Packs y Opciones de ingreso no se mezclan con el catálogo
          // general: sólo aparecen cuando se pica su píldora. El buscador
          // tampoco los trae en "Todos".
          if (L.grupo === 'ingreso' || L.grupo === 'packs') return false;
        } else if (L.grupo !== filtro) {
          return false;
        }
      if (!q) return true;
      return (L.nombre || '').toLowerCase().indexOf(q) >= 0 || String(L.sku).indexOf(q) >= 0;
    });
    // Mantener el orden original dentro de cada bloque, con canje primero.
    return res.filter(function (L) { return Number(L.plan_canje) > 0; })
      .concat(res.filter(function (L) { return !(Number(L.plan_canje) > 0); }));
  }
  function resumen() {
    var c = carrito(), n = 0, tot = 0, lineas = [];
    Object.keys(c).forEach(function (sku) {
      var p = porSku(sku);
      var q = Number(c[sku]) || 0;
      if (!p || q <= 0) return;
      n += q;
      var beneficio = p.beneficio_producto || null;
      // Las promociones Cyber no se acumulan con el descuento manual del presupuesto.
      var pctDesc = beneficio ? 0 : getDesc(sku);
      var precioBase = Number(p.precio) || 0;
      var precioOriginal = beneficio ? Number(p.precio_original || precioBase) : precioBase;
      var precioFinal = pctDesc > 0 ? Math.round(precioBase * (1 - pctDesc / 100)) : precioBase;
      tot += q * precioFinal;
      lineas.push({
        p: p, q: q, descPct: pctDesc, promoPct: beneficio ? beneficio.porcentaje : 0,
        beneficio: beneficio, precioOriginal: precioOriginal, precioFinal: precioFinal
      });
    });
    return { n: n, tot: tot, lineas: lineas };
  }


  function cerrarFotoModal() {
    var m = $('lpFotoModal');
    if (!m) return;
    m.classList.remove('open');
    setTimeout(function () { m.style.display = 'none'; }, 200);
  }

  function compartirFlyerWA(src, tit, ficha) {
    try {
      var txt = '';
      if (ficha) {
        txt = '📄 *FICHA TÉCNICA OFICIAL PSA*\n\n' +
          '💧 *' + (ficha.nombre || tit || 'Producto PSA') + '*\n' +
          (ficha.sub ? '_' + ficha.sub + '_\n\n' : '\n') +
          '⏱ *Rendimiento:* ' + ficha.rendimiento + '\n' +
          '🛡 *Garantía:* ' + ficha.garantia + '\n' +
          '🔬 *Medios activos:* ' + ficha.medios + '\n' +
          '🚰 *Qué retiene:* ' + ficha.retiene + '\n' +
          '⚡ *Caudal:* ' + ficha.caudal + '\n' +
          '🏅 *Certificación:* ' + ficha.cert + '\n\n' +
          '🔗 *Más información y manual oficial:* ' + ficha.manual;
      } else {
        txt = '¡Mirá este producto oficial de PSA! 🔥\n*' + (tit || 'Producto PSA') + '*\n' + (src || '');
      }
      var waUrl = 'https://api.whatsapp.com/send?text=' + encodeURIComponent(txt);
      window.open(waUrl, '_blank');
    } catch(e) {}
  }

  function obtenerFichaTecnica(tit, sub, sku) {
    var t = (String(tit || '') + ' ' + String(sub || '') + ' ' + String(sku || '')).toUpperCase();
    
    if (t.indexOf('SENIOR 4') >= 0 || t.indexOf('SENIOR4') >= 0) {
      return {
        nombre: 'PSA Senior 4',
        sub: 'Purificador sobre/bajo mesada para beber, cocinar y lavar alimentos',
        rendimiento: '36.000 litros · 36 meses',
        garantia: '36 meses de garantía oficial',
        medios: 'Carbón Activado Granular (CAG), CAG con plata, KDF® y Zeolita natural',
        retiene: 'Cloro (>90%), Trihalometanos (>70%), metales pesados (plomo, hierro, aluminio) y microplásticos (>97%)',
        caudal: '100 l/h (aprox. 36 seg. por litro de agua)',
        cert: 'ANMAT RNPUD Nº 0250026 · Norma IRAM 27.300',
        manual: 'https://info.psa.com.ar/landings/manuales/psa-senior_4/psa-senior_4.html'
      };
    }
    if (t.indexOf('SENIOR') >= 0 && (t.indexOf('BIANCO') >= 0 || t.indexOf('S-1000') < 0)) {
      return {
        nombre: 'PSA Senior',
        sub: 'Purificador clásico sobre mesada para agua pura en tu cocina',
        rendimiento: '36.000 litros · 36 meses',
        garantia: '36 meses de garantía oficial',
        medios: 'Carbón activado granular impregnado en plata y KDF®',
        retiene: 'Cloro, sedimentos, turbidez, malos olores, sabores y metales',
        caudal: '250 l/h con regulador de caudal',
        cert: 'Aprobado por ANMAT · Norma IRAM 27.300',
        manual: 'https://info.psa.com.ar/landings/manuales/seniorCR/seniorCR.html'
      };
    }
    if (t.indexOf('QUANTUM') >= 0) {
      return {
        nombre: 'PSA Quantum 2',
        sub: 'Especial para agua dura: reduce sarro e incrustaciones',
        rendimiento: '20.000 litros · 24 meses',
        garantia: '24 meses de garantía oficial',
        medios: 'Resina catiónica (ablandamiento), KDF®, CAG con plata y prefiltro bacteriostático',
        retiene: 'Dureza mineral (sarro), cloro, trihalometanos, plomo y sedimentos',
        caudal: 'Caudal controlado para intercambio catiónico eficiente',
        cert: 'ANMAT RNPUD Nº 0250015 · Norma IRAM 27.300',
        manual: 'https://info.psa.com.ar/landings/manuales/quantum2/PSAquantum2.html'
      };
    }
    if (t.indexOf('SENIK') >= 0) {
      return {
        nombre: 'PSA Senik',
        sub: 'Especial para aguas con arsénico y metales pesados',
        rendimiento: '8.000 litros · 18 meses',
        garantia: '18 meses de garantía oficial',
        medios: 'Resina adsorbente específica para arsénico, CAG con plata y KDF®',
        retiene: 'Arsénico (reduce hasta 10 veces el límite del CAA), cloro y metales',
        caudal: 'Tiempo de contacto regulado',
        cert: 'Autorizado por INAL / Ministerio de Salud de la Nación',
        manual: 'https://info.psa.com.ar/landings/manuales/senik/senik.html'
      };
    }
    if (t.indexOf('ROPOT') >= 0 || t.indexOf('OSMOSIS') >= 0) {
      return {
        nombre: 'PSA Ropot · Ósmosis Inversa',
        sub: 'Sistema inteligente de ósmosis inversa para mesada sin instalación fija',
        rendimiento: 'Membrana RO + filtros de reposición programada',
        garantia: '36 meses de garantía oficial',
        medios: '4 etapas: Sedimentos, Bloque de Carbón, Membrana RO y Post-Carbón',
        retiene: 'Arsénico, nitratos, flúor, plomo, sodio, dureza, sulfatos y cloro',
        caudal: 'Jarra interna con sensor TDS y pantalla digital interactiva',
        cert: 'ANMAT RNPUD Nº 0830022 · Norma IRAM 27.300',
        manual: 'https://info.psa.com.ar/landings/manuales/ropot/ropot.html'
      };
    }
    if (t.indexOf('S-1000') >= 0 || t.indexOf('S1000') >= 0) {
      return {
        nombre: 'PSA S-1000 II',
        sub: 'Acondicionador de gran volumen para alto rendimiento familiar o comercial',
        rendimiento: '40.000 litros · 36 meses',
        garantia: '36 meses de garantía oficial',
        medios: 'Doble lecho de CAG con plata, aleación KDF® y prefiltro bacteriostático',
        retiene: 'Cloro, sedimentos, turbidez, sabores, olores desagradables y metales',
        caudal: '250 l/h (aprox. 15 seg. por litro)',
        cert: 'ANMAT RNPUD Nº 0250019 · ISO 9001:2015',
        manual: 'https://info.psa.com.ar/landings/manuales/s10002/s10002.html'
      };
    }
    if (t.indexOf('RINNOVA') >= 0 || (t.indexOf('DUCHA') >= 0 && t.indexOf('FLOR') < 0 && t.indexOf('ADAPT') < 0 && t.indexOf('CAMPANA') < 0)) {
      return {
        nombre: 'PSA Ducha Rinnova',
        sub: 'Purificador de ducha para agua caliente sin cloro ni sarro',
        rendimiento: '150.000 litros · 12 meses',
        garantia: '12 meses de garantía oficial',
        medios: 'KDF® (cobre y zinc) de alta pureza y polifosfatos anticalcáreos',
        retiene: 'Cloro libre en agua caliente, sarro en cañerías/flor y partículas suspendidas',
        caudal: 'Pleno flujo de baño confortable sin alterar la presión',
        cert: 'Garantía y aval oficial PSA',
        manual: 'https://info.psa.com.ar/landings/manuales/rinnova/rinnova.html'
      };
    }
    if (t.indexOf('C3') >= 0) {
      return {
        nombre: 'PSA C3 Grigio',
        sub: 'Acondicionador para bacha de baño (afeitado, higiene facial y bucal)',
        rendimiento: '12.000 litros · 12 meses',
        garantia: '12 meses de garantía oficial',
        medios: 'Carbón activado granular bacteriostático impregnado en plata',
        retiene: 'Cloro, sedimentos y olores molestos en el agua del lavamanos',
        caudal: 'Regulado para griferías de baño',
        cert: 'Aprobación oficial PSA · ANMAT RNPUD',
        manual: 'https://info.psa.com.ar/landings/manuales/c3/c3.html'
      };
    }
    if (t.indexOf('PORTATIL') >= 0 || t.indexOf('PORTÁTIL') >= 0 || t.indexOf('1-P') >= 0) {
      return {
        nombre: 'PSA Portátil (1-P)',
        sub: 'Purificador compacto ideal para viajes, motorhomes y traslados',
        rendimiento: '2.000 litros · 12 meses',
        garantia: '12 meses de garantía oficial',
        medios: 'Carbón activado granular impregnado en plata y membranas',
        retiene: 'Cloro, trihalometanos, turbidez, malos olores y sabores',
        caudal: 'Acople rápido universal a cualquier canilla de red',
        cert: 'ANMAT RNPUD Nº 0250005 · Ministerio de Salud',
        manual: 'https://www.psa.com.ar/sites/default/files/2024-04/PSA-Manual-web-Portatil.pdf'
      };
    }
    if (t.indexOf('MINI') >= 0 && t.indexOf('DOMUS') < 0) {
      return {
        nombre: 'PSA Mini',
        sub: 'Purificador compacto de sobre mesada',
        rendimiento: '18.000 litros · 18 meses',
        garantia: '18 meses de garantía oficial',
        medios: 'CAG impregnado en plata y elemento filtrante Fipor Nº 2',
        retiene: 'Cloro, contaminantes orgánicos y sedimentos',
        caudal: '180 a 200 l/h con sistema de autopurgado',
        cert: 'ANMAT RNPUD Nº 0250002 · ISO 9001:2015',
        manual: 'https://info.psa.com.ar/landings/manuales/mini/mini.html'
      };
    }
    if (t.indexOf('VERO') >= 0) {
      return {
        nombre: 'PSA Vero',
        sub: 'Purificador clásico para beber y cocinar',
        rendimiento: '12.000 litros · 12 meses',
        garantia: '12 meses de garantía oficial',
        medios: 'Carbón activado granular impregnado en plata y Fipor',
        retiene: 'Cloro, sedimentos, turbidez, sabores y olores',
        caudal: 'Caudal regulado para cocina',
        cert: 'ANMAT RNPUD Nº 0250010 · ISO 9001:2015',
        manual: 'https://info.psa.com.ar/landings/manuales/vero/vero.html'
      };
    }
    if (t.indexOf('IONTRIX') >= 0) {
      return {
        nombre: 'PSA Iontrix 3',
        sub: 'Purificador ionizador solar para piscinas',
        rendimiento: 'Ahorro de hasta un 90% en cloro y químicos',
        garantia: '24 meses de garantía oficial',
        medios: 'Panel solar fotovoltaico + electrodos de aleación metálica + potenciador',
        retiene: 'Bacterias, hongos y algas por ionización mineral permanente inocua',
        caudal: 'Apto piscinas de hasta 80.000 litros',
        cert: 'RNE Nº 020033995 · 100% Energía Renovable',
        manual: 'https://info.psa.com.ar/landings/manuales/iontrix3/iontrix3.html'
      };
    }
    if (t.indexOf('AIRE') >= 0 || t.indexOf('AIRPURIFIER') >= 0) {
      return {
        nombre: 'Purificador de Aire PSA',
        sub: 'Ambientes puros y libres de contaminantes, humo y alérgenos',
        rendimiento: 'Filtro HEPA H13 + Carbón Activo + Prefiltro G4',
        garantia: '24 meses de garantía oficial',
        medios: 'Prefiltro G4, Carbón activado granular, Filtro HEPA y Descarga de Iones Negativos',
        retiene: 'Polvo, polen, ácaros, bacterias, moho, humo de tabaco y olores',
        caudal: '3 velocidades y modo silencioso nocturno (bajo consumo 220V)',
        cert: 'Certificación de Seguridad Eléctrica IRAM',
        manual: 'https://info.psa.com.ar/landings/manuales/purificador_aire/index.html'
      };
    }
    if (t.indexOf('BURBY') >= 0 || t.indexOf('SODA') >= 0) {
      return {
        nombre: 'PSA SodaBurby',
        sub: 'Gasificador doméstico para preparar soda fresca al instante',
        rendimiento: 'Cilindro de CO2 rinde hasta 60 litros de soda',
        garantia: '12 meses de garantía oficial',
        medios: 'Sistema de gasificación por pulsos sin electricidad',
        retiene: 'Soda 100% pura y personalizada sobre Agua Purificada PSA',
        caudal: 'Instantáneo a demanda con botellas reutilizables libres de BPA',
        cert: 'Aval y garantía oficial PSA',
        manual: 'https://info.psa.com.ar/landings/garantia/certificado-garantia-sodaburby.pdf'
      };
    }
    if (t.indexOf('DOMUS') >= 0) {
      return {
        nombre: 'PSA Domus / Mini Domus',
        sub: 'Ablandador central inteligente para toda la casa',
        rendimiento: 'Regeneración automática volumétrica por salmuera',
        garantia: '24 meses de garantía oficial',
        medios: 'Resina catiónica de alta capacidad con cabezal programable',
        retiene: 'Sarro en toda la instalación, cañerías, termotanques, calderas y electrodomésticos',
        caudal: 'Flujo continuo domiciliario hasta 2.000 l/h',
        cert: 'RNE Nº 020033995 · Calidad industrial certificada',
        manual: 'https://info.psa.com.ar/landings/manuales/psa-domus/domus.html'
      };
    }
    if (t.indexOf('POLI') >= 0) {
      return {
        nombre: 'PSA Poli 2',
        sub: 'Prefiltro de sedimentos y partículas en suspensión',
        rendimiento: 'Cartucho lavable y reutilizable',
        garantia: '12 meses de garantía oficial',
        medios: 'Malla filtrante de polipropileno de alta densidad',
        retiene: 'Arenas, óxidos, tierra y sedimentos gruesos',
        caudal: 'Acompaña la instalación para proteger el purificador',
        cert: 'Certificación oficial PSA',
        manual: 'https://info.psa.com.ar/landings/manuales/poli/poli.html'
      };
    }
    if (t.indexOf('BICOMANDO') >= 0) {
      return {
        nombre: 'Grifería Bicomando PSA',
        sub: 'Agua fría, caliente y purificada en un solo comando sin perforaciones extra',
        rendimiento: 'Cierre cerámico de alta durabilidad',
        garantia: 'Garantía oficial PSA',
        medios: 'Cuerpo metálico cromado / nero con ductos independientes para agua purificada',
        retiene: 'Conexión directa bajo mesada para Senior 4, Quantum, Senik y S-1000',
        caudal: 'Flujo pleno sanitario y purificado',
        cert: 'RNE Nº 020033995',
        manual: 'https://info.psa.com.ar/landings/manuales/griferia-bicomando/griferia-bicomando.html'
      };
    }
    return null;
  }

  function abrirFotoModal(src, tit, sub, isFlyer, sku) {
    var m = $('lpFotoModal');
    if (!m) {
      m = document.createElement('div');
      m.id = 'lpFotoModal';
      m.innerHTML = '<div class="lp-foto-card">' +
        '<div class="lp-foto-card-header">' +
          '<span class="lp-foto-card-tag" id="lpFotoModalTag" style="display:none">🔥 Promoción Oficial</span>' +
          '<button type="button" class="lp-foto-card-x" id="lpFotoModalX">✕</button>' +
        '</div>' +
        '<img class="lp-foto-card-img" id="lpFotoModalImg" src="" alt="">' +
        '<div class="lp-foto-card-tit" id="lpFotoModalTit"></div>' +
        '<div class="lp-foto-card-sub" id="lpFotoModalSub"></div>' +
        '<div class="lp-foto-ficha-box" id="lpFotoModalFicha" style="display:none"></div>' +
        '<div class="lp-foto-card-actions">' +
          '<button type="button" class="lp-foto-card-wa" id="lpFotoModalWA"><span>💬</span> Compartir por WhatsApp</button>' +
          '<button type="button" class="lp-foto-card-close" id="lpFotoModalClose">Cerrar</button>' +
        '</div>' +
        '</div>';
      document.body.appendChild(m);
      m.addEventListener('click', function (e) {
        if (e.target === m || e.target.id === 'lpFotoModalClose' || e.target.id === 'lpFotoModalX') cerrarFotoModal();
      });
    }
    var img = $('lpFotoModalImg');
    var t = $('lpFotoModalTit');
    var s = $('lpFotoModalSub');
    var tag = $('lpFotoModalTag');
    var fBox = $('lpFotoModalFicha');
    var btnWa = $('lpFotoModalWA');
    if (img) img.src = src || '';
    if (t) t.textContent = tit || '';
    if (s) s.textContent = sub || '';
    if (tag) tag.style.display = isFlyer ? 'inline-block' : 'none';

    var ficha = !isFlyer ? obtenerFichaTecnica(tit, sub, sku) : null;
    if (fBox) {
      if (ficha) {
        fBox.style.display = 'block';
        fBox.innerHTML = '<div class="lp-ficha-head">' +
          '<span class="lp-ficha-badge">📄 Ficha Técnica Oficial</span>' +
          '<a href="' + esc(ficha.manual) + '" target="_blank" rel="noopener" class="lp-ficha-link">Manual oficial ↗</a>' +
        '</div>' +
        '<div class="lp-ficha-grid">' +
          '<div class="lp-ficha-row"><b>Rendimiento:</b> <span>' + esc(ficha.rendimiento) + '</span></div>' +
          '<div class="lp-ficha-row"><b>Garantía:</b> <span>' + esc(ficha.garantia) + '</span></div>' +
          '<div class="lp-ficha-row"><b>Medios activos:</b> <span>' + esc(ficha.medios) + '</span></div>' +
          '<div class="lp-ficha-row"><b>Retiene:</b> <span>' + esc(ficha.retiene) + '</span></div>' +
          '<div class="lp-ficha-row"><b>Caudal:</b> <span>' + esc(ficha.caudal) + '</span></div>' +
          '<div class="lp-ficha-row"><b>Certificación:</b> <span>' + esc(ficha.cert) + '</span></div>' +
        '</div>';
      } else {
        fBox.style.display = 'none';
        fBox.innerHTML = '';
      }
    }

    if (btnWa) {
      btnWa.innerHTML = ficha ? '<span>💬</span> Compartir Ficha por WhatsApp' : '<span>💬</span> Compartir por WhatsApp';
      btnWa.onclick = function() { compartirFlyerWA(src, tit, ficha); };
    }
    m.style.display = 'flex';
    requestAnimationFrame(function () { m.classList.add('open'); });
  }

  function estilo() {
    var css = '' +
      '#view-lista{background:#f3eee3}' +
      '.lp-wrap{padding:10px 12px calc(env(safe-area-inset-bottom) + 190px)}' +
      '.lp-img-panel{margin:12px 0 14px;border:1px solid rgba(11,88,120,.15);border-radius:18px;background:#fffaf4;box-shadow:0 8px 22px rgba(54,49,38,.07);overflow:hidden}' +
      '.lp-img-panel summary{list-style:none;cursor:pointer;padding:14px;display:flex;align-items:center;gap:11px;color:#183a47;font-size:13px;font-weight:900}.lp-img-panel summary::-webkit-details-marker{display:none}.lp-img-panel summary::after{content:"⌄";margin-left:auto;color:#0b5878;font-size:20px;transition:transform .2s}.lp-img-panel[open] summary::after{transform:rotate(180deg)}' +
      '.lp-img-icon{display:grid;place-items:center;flex:none;width:38px;height:38px;border-radius:12px;background:linear-gradient(145deg,#0b5878,#159c91);color:white;font-size:18px}.lp-img-panel-body{padding:0 13px 14px}.lp-img-note{margin:2px 0 12px;color:#686977;font-size:11px;line-height:1.45}.lp-img-warning{background:#fff2d7;border:1px solid #edcc85;color:#674300;padding:10px 11px;border-radius:12px;font-size:11px;line-height:1.45;margin-bottom:12px}' +
      '.lp-img-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:12px}.lp-img-card{padding:13px;border-radius:16px;border:1px solid #e5e0d8;background:#fff;box-shadow:0 5px 14px rgba(26,45,46,.05)}.lp-img-card h3{margin:0;color:#173c4b;font-size:13px;font-weight:900}.lp-img-card p{margin:5px 0 10px;color:#6c7382;font-size:11px;font-weight:700}.lp-img-preview{display:block;width:min(100%,250px);height:auto;margin:0 auto 12px;border-radius:10px;box-shadow:0 4px 12px rgba(11,88,120,.12)}' +
      '.lp-img-actions{display:flex;gap:8px;flex-wrap:wrap}.lp-img-actions button{flex:1 1 125px;min-height:44px;border-radius:12px;padding:9px 10px;font:inherit;font-size:12px;font-weight:850;cursor:pointer}.lp-img-share{border:1px solid #087a5b;background:#087a5b;color:#fff;box-shadow:0 5px 12px rgba(8,122,91,.18)}.lp-img-download{border:1px solid rgba(11,88,120,.3);background:#edf6f6;color:#0b5878}.lp-img-actions button:disabled{opacity:.6}.lp-img-source{display:inline-block;margin-top:13px;color:#0b5878;font-size:11px;font-weight:850}' +
      'body.dark .lp-img-panel{background:#25273a;border-color:rgba(255,255,255,.1)}body.dark .lp-img-panel summary,body.dark .lp-img-card h3{color:#f2f2f7}body.dark .lp-img-card{background:#303247;border-color:rgba(255,255,255,.1)}body.dark .lp-img-card p,body.dark .lp-img-note{color:#c4c8d8}body.dark .lp-img-warning{background:#443019;border-color:#9b722e;color:#fff1cd}body.dark .lp-img-download{background:#203b48;color:#c3f1f0;border-color:#44717a}body.dark .lp-img-source{color:#8fd8d5}' +
      '.lp-note{margin:0 0 10px;font-size:11px;font-weight:750;color:#686977;line-height:1.35;display:flex;align-items:center;gap:8px;flex-wrap:wrap}' +
      '.lp-actualizar{flex:0 0 auto;border:1px solid rgba(11,88,120,.22);border-radius:999px;padding:6px 10px;background:#fff;color:#0b5878;font:inherit;font-size:11px;font-weight:850;cursor:pointer}' +
      '.lp-actualizar:disabled{opacity:.55;cursor:wait}' +
      '.lp-actualizar.ok{background:#e6f4ee;color:#1a6b4a;border-color:rgba(26,107,74,.18)}' +
      '.lp-note small{font-size:10px;font-weight:700;color:#8a8d9e}' +
      '.lp-promo-strip{margin:0 0 10px;padding:9px 11px;border:1px solid #e8b43f;border-radius:13px;background:#fff3cb;color:#684300;font-size:10.5px;font-weight:850;line-height:1.35}' +
      '.lp-promo-strip b{font-weight:950}.lp-promo-strip small{display:block;margin-top:2px;font-size:9px;font-weight:750;color:#7b5b20}' +
      'body.dark .lp-promo-strip{background:#4f3908;border-color:#9a7424;color:#fff1bd}body.dark .lp-promo-strip small{color:#ead49c}' +
      '#lpPriceAlertOverlay{position:fixed;inset:0;z-index:30100;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(28,20,22,.62);backdrop-filter:blur(7px)}' +
      '#lpPriceAlertOverlay[hidden]{display:none!important}' +
      '.lp-price-alert{position:relative;width:min(100%,410px);max-height:min(88vh,88dvh);overflow:auto;border-radius:25px;background:#fffaf5;box-shadow:0 25px 75px rgba(70,12,12,.42);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}' +
      '.lp-price-alert-head{position:relative;overflow:hidden;padding:22px 50px 19px;background:linear-gradient(140deg,#bd463b,#8f292d);color:#fff;text-align:center}' +
      '.lp-price-alert-head:after{content:"$";position:absolute;right:15px;top:-32px;font-size:104px;font-weight:950;color:rgba(255,255,255,.07);transform:rotate(8deg)}' +
      '.lp-price-alert-close{position:absolute;z-index:2;right:13px;top:12px;width:34px;height:34px;border:1px solid rgba(255,255,255,.38);border-radius:50%;background:rgba(255,255,255,.13);color:#fff;font:700 20px/1 sans-serif;cursor:pointer}' +
      '.lp-price-alert-icon{position:relative;z-index:1;width:58px;height:58px;margin:0 auto 9px;border-radius:18px;background:#fff;color:#a43131;display:grid;place-items:center;font-size:31px;font-weight:950;box-shadow:0 8px 18px rgba(66,10,10,.22)}' +
      '.lp-price-alert-tag{position:relative;z-index:1;display:inline-block;margin-bottom:6px;padding:4px 8px;border-radius:999px;background:rgba(255,255,255,.17);font-size:9px;font-weight:950;letter-spacing:.08em;text-transform:uppercase}' +
      '.lp-price-alert h2{position:relative;z-index:1;margin:0;color:#fff;font-size:21px;line-height:1.15}' +
      '.lp-price-alert-body{padding:20px}' +
      '.lp-price-alert-body>p{margin:0;color:#51555b;font-size:14px;line-height:1.48;text-align:center}' +
      '.lp-price-alert-body>p b{color:#292c31}' +
      '.lp-price-alert-reason{display:flex;gap:9px;align-items:flex-start;margin:16px 0;padding:11px 12px;border:1px solid #efc2b9;border-radius:13px;background:#fff0eb;color:#7e3030;font-size:12px;line-height:1.35;font-weight:750}' +
      '.lp-price-alert-reason span:first-child{font-size:17px}' +
      '.lp-price-alert-primary{width:100%;min-height:49px;border:0;border-radius:14px;background:#a93232;color:#fff;font:950 13px/1.15 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;letter-spacing:.01em;box-shadow:0 7px 16px rgba(169,50,50,.25);cursor:pointer}' +
      'body.dark .lp-price-alert{background:#28242a}body.dark .lp-price-alert-body>p{color:#d7d1d4}body.dark .lp-price-alert-body>p b{color:#fff}body.dark .lp-price-alert-reason{background:#3c292b;border-color:#714044;color:#f2b9b4}' +
      '.lp-search{width:100%;min-height:44px;border:1px solid rgba(196,164,92,.45);border-radius:14px;padding:10px 12px;font:inherit;font-size:14px;background:#faf6ee;color:#2a2a32;margin:0 0 10px}' +
      '.lp-chips-wrap{position:relative;margin:0 0 6px}' +
      '.lp-chips-wrap.lp-more:after{content:"";position:absolute;right:0;top:0;bottom:10px;width:52px;pointer-events:none;background:linear-gradient(90deg,rgba(243,238,227,0),#f3eee3 70%)}' +
      '.lp-chips{display:flex;gap:8px;overflow-x:auto;overflow-y:hidden;padding:0 36px 10px 0;-webkit-overflow-scrolling:touch;scrollbar-width:none;-ms-overflow-style:none;overscroll-behavior-x:contain}' +
      '.lp-chips::-webkit-scrollbar{display:none;height:0;width:0}' +
      '.lp-chips-in{display:flex;gap:8px;width:max-content;padding-right:8px}' +
      '.lp-chip{flex:0 0 auto;border:0;border-radius:999px;padding:8px 14px;font:inherit;font-size:12px;font-weight:850;background:rgba(255,255,255,.7);color:#2a2a32;cursor:pointer}' +
      '.lp-chip.on{background:#0b5878;color:#fff}' +
      '@keyframes lpIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}' +
      '.lp-cuotas-in{animation:lpIn .35s ease}' +
      'body.dark .lp-chips-wrap.lp-more:after{background:linear-gradient(90deg,rgba(28,30,42,0),#1c1e2a)}' +
      '.lp-sec{margin:12px 0 6px;font-size:11px;font-weight:900;color:#0b5878;letter-spacing:.4px;text-transform:uppercase}' +
      '.lp-canje{ background:rgba(91,141,239,0.06); border-left:3px solid #5b8def; } .lp-canje .lp-item-txt b{ color:#3d63c9; } .lp-item{display:flex;align-items:center;gap:10px;padding:10px 12px;margin:0 0 8px;border-radius:16px;background:rgba(255,255,255,.72);border:1px solid rgba(255,255,255,.8);position:relative;transition:all .2s ease}' +
      '.lp-item-txt{flex:1;min-width:0}' +
      '.lp-costo-inline{display:block;margin:4px 0 0;text-align:center;color:#466b66;font-size:9px;font-weight:750;line-height:1.25;overflow-wrap:anywhere}' +
      '.lp-costo-inline strong{font-weight:900;white-space:nowrap}' +
      '.lp-price-col{min-width:0;display:flex;flex-direction:column;align-self:center}' +
      '.lp-costo-aviso{grid-column:1/-1;flex:0 0 100%;font-size:10px;line-height:1.3;color:#68746f;margin:4px 0 0;text-align:right}' +
      '.lp-perfil-costo{margin:7px 0 10px;font-size:11px;line-height:1.35;color:#526b6a}' +
      '.lp-meta-cotejo{margin:8px 0 12px;color:#4b666d;font-size:11px;line-height:1.4}' +
      '.lp-meta-cotejo summary{width:fit-content;padding:6px 9px;border-radius:9px;background:rgba(11,88,120,.06);font-weight:800;color:#315f6d}' +
      '.lp-meta-cotejo p{margin:7px 4px 0;max-width:650px;line-height:1.45}' +
      '.lp-medios-extra{margin:15px 0 14px;border:1px solid rgba(11,88,120,.15);border-radius:14px;background:rgba(11,88,120,.04);overflow:hidden}' +
      '.lp-medios-extra[hidden]{display:none!important}.lp-medios-extra summary{min-height:48px;padding:0 13px;color:#0b5878;font-size:12px;font-weight:850}' +
      '.lp-medios-extra .lp-plan-info{margin:0 8px 8px;background:transparent;border:0;padding:8px}' +
      'body.dark .lp-meta-cotejo summary,body.dark .lp-medios-extra summary{color:#a5dbe7;background:rgba(112,181,200,.12)}' +
      'body.dark .lp-costo-inline,body.dark .lp-costo-aviso,body.dark .lp-meta-cotejo{color:#c5e4e6}' +
      '.lp-item-has-canje{display:grid;grid-template-columns:44px minmax(0,1fr) repeat(2,minmax(0,min(160px,calc(28% - 5px))));align-items:center;column-gap:6px;row-gap:0}' +
      '.lp-item-has-canje.lp-item-no-photo{grid-template-columns:minmax(0,1fr) repeat(2,minmax(0,min(160px,calc(28% - 5px))))}' +
      '.lp-item-has-canje .lp-item-txt,.lp-item-has-canje.lp-item-no-photo .lp-item-txt{grid-column:auto}' +
      '.lp-price-options{grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;width:100%}' +
      '.lp-item-has-canje .lp-price-options{grid-column:auto;display:contents}' +
      '.lp-item-selected{background:rgba(11,88,120,.075)!important;border:1.5px solid rgba(11,88,120,.55)!important;box-shadow:0 3px 12px rgba(11,88,120,.12)!important}' +
      'body.dark .lp-item-selected{background:rgba(20,126,168,.14)!important;border-color:rgba(56,189,248,.48)!important;box-shadow:0 3px 12px rgba(0,0,0,.18)!important}' +
      '.lp-price-choice{box-sizing:border-box;width:100%;min-width:0;height:56px;min-height:56px;border:1px solid #0b5878;border-radius:12px;padding:6px 6px;background:#0b5878;color:#fff;text-align:center;font:inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;transition:transform .1s ease,filter .15s ease,box-shadow .15s ease}' +
      '.lp-price-choice:active{transform:scale(.98)}' +
      '.lp-price-choice-canje{background:#4169c8;border-color:#4169c8;color:#fff}' +
      '.lp-price-choice.is-in-cart{box-shadow:inset 0 0 0 2px rgba(255,255,255,.85),0 2px 7px rgba(0,0,0,.13);filter:brightness(1.08)}' +
      '.lp-price-choice-label{font-size:9px;font-weight:800;line-height:1.15}' +
      '.lp-price-choice strong{font-size:12px;font-weight:950;line-height:1.2;white-space:nowrap}' +
      '.lp-price-choice.has-product-promo{height:70px;min-height:70px;gap:1px}' +
      '.lp-price-choice.has-product-promo s{font-size:8px;font-weight:750;line-height:1.05;opacity:.78;white-space:nowrap}' +
      '.lp-price-choice.has-product-promo strong{font-size:13px}' +
      '.lp-price-choice-count{font-size:8px;font-weight:750;line-height:1.15;opacity:.88;color:#fff}' +
      'body.dark .lp-price-choice{background:#0e6b91;border-color:#0e6b91;color:#fff}' +
      'body.dark .lp-price-choice-canje{background:#4d68c8;border-color:#4d68c8;color:#fff}' +
      '.lp-item-txt b{display:block;font-size:13px;font-weight:900;color:#2a2a32;line-height:1.25}' +
      '.lp-item-txt span{display:block;margin-top:2px;font-size:11px;font-weight:750;color:#686977}' +
      '.lp-item-txt .lp-product-promo{display:inline-flex;align-items:center;margin-top:4px;padding:3px 7px;border-radius:999px;background:#fff0c7;color:#7b4b00;font-size:9px;font-weight:950;line-height:1.15;white-space:nowrap}' +
      'body.dark .lp-item-txt .lp-product-promo{background:#614000;color:#fff1c0}' +
      '.lp-item-txt em{display:block;margin-top:2px;font-size:13px;font-weight:950;color:#0b5878;font-style:normal}' +
      '.lp-item-pack-desc{display:block;margin-top:3px;font-size:10.5px;font-weight:700;color:#496677;line-height:1.3}' +
      'body.dark .lp-item-pack-desc{color:#8ea6b8}' +
      '.lp-item-is-pack{border-left:3px solid #1493a8;background:rgba(20,147,168,0.05)}' +
      '.lp-qty{display:flex;align-items:center;justify-content:flex-end;gap:5px;flex-shrink:0;width:82px;min-width:82px}' +
      '.lp-qty button{width:32px;height:32px;flex:none;border:0;border-radius:10px;background:#0b5878;color:#fff;font:inherit;font-size:18px;font-weight:900;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;transition:transform .1s ease}' +
      '.lp-qty button:active{transform:scale(0.92)}' +
      '.lp-qty button.ghost{background:rgba(11,88,120,.12);color:#0b5878}' +
      '.lp-qty i{width:18px;text-align:center;font-style:normal;font-size:13px;font-weight:900;color:#2a2a32;flex:none}' +
      '.lp-empty{padding:28px 8px;text-align:center;font-size:13px;font-weight:750;color:#686977}' +
      '@keyframes lpTrayAppear{0%{opacity:0;transform:translateX(-50%) translateY(110px) scale(.96)}58%{opacity:1}100%{opacity:1;transform:translateX(-50%) translateY(0) scale(1)}}' +
      '@keyframes lpTrayPulse{0%{transform:translateX(-50%) translateY(0)}45%{transform:translateX(-50%) translateY(-7px);box-shadow:0 18px 38px rgba(11,88,120,.28),0 0 0 5px rgba(235,106,31,.13)}100%{transform:translateX(-50%) translateY(0)}}' +
      '@keyframes lpBadgePop{0%{transform:scale(1)}50%{transform:scale(1.3) rotate(-6deg)}100%{transform:scale(1)}}' +
      '@keyframes lpCartReceive{0%{transform:scale(1) rotate(0)}35%{transform:scale(1.18) rotate(-8deg)}68%{transform:scale(.92) rotate(5deg)}100%{transform:scale(1) rotate(0)}}' +
      '.lp-fab{display:none;position:fixed;left:50%;right:auto;transform:translateX(-50%);top:auto;bottom:98px;bottom:calc(env(safe-area-inset-bottom) + 98px);z-index:55;width:calc(100% - 24px);max-width:720px;min-height:78px;grid-template-columns:minmax(0,1fr) 46px;align-items:center;gap:10px;border:1px solid #ffb16f;border-top:4px solid #0b5878;border-radius:24px 24px 18px 18px;padding:8px 10px 9px 14px;background-color:#ef6a1f;background-image:linear-gradient(135deg,#ff8a2c 0%,#ef6a1f 58%,#d94b12 100%);color:#fff;font:inherit;text-align:left;box-shadow:0 -5px 26px rgba(239,106,31,.22),0 12px 30px rgba(116,48,12,.28);cursor:pointer;touch-action:manipulation;user-select:none;-webkit-user-select:none;transition:box-shadow .15s ease,filter .15s ease}' +
      '.lp-fab.on{display:grid}' +
      '.lp-fab.anim-enter{animation:lpTrayAppear .72s cubic-bezier(.12,.95,.22,1) both}' +
      '.lp-fab.anim-bump{animation:lpTrayPulse .42s cubic-bezier(.34,1.56,.64,1) both}' +
      '.lp-fab:active{transform:translateX(-50%) scale(.985)!important;filter:brightness(.98)}' +
      '.lp-tray-info{min-width:0;display:flex;flex-direction:column;gap:5px;pointer-events:none}' +
      '.lp-tray-title{min-width:0;display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:950;line-height:1.15;color:#fff}' +
      '.lp-tray-title-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-shadow:0 1px 2px rgba(105,40,5,.25)}' +
      '.lp-fab.is-feedback .lp-tray-title-text{color:#e2ffea}' +
      '.lp-fab-badge{min-width:25px;height:25px;padding:0 7px;border-radius:999px;background:#fff;color:#d85212;font-style:normal;font-size:12px;font-weight:950;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(105,40,5,.24);pointer-events:none;transition:transform .2s ease;flex:none}' +
      '.lp-fab.anim-bump .lp-fab-badge{animation:lpBadgePop .38s cubic-bezier(.34,1.56,.64,1) both}' +
      '.lp-tray-meta{min-width:0;display:flex;align-items:center;justify-content:space-between;gap:10px}' +
      '.lp-tray-faces{display:flex;align-items:center;min-width:28px;height:29px;padding-left:1px}' +
      '.lp-tray-face{width:28px;height:28px;margin-left:-7px;border-radius:50%;overflow:hidden;border:2px solid #fff6ed;background:#f3eee3;box-shadow:0 2px 7px rgba(105,40,5,.25);display:inline-flex;align-items:center;justify-content:center;color:#0b5878;font-size:9px;font-weight:950}' +
      '.lp-tray-face:first-child{margin-left:0}.lp-tray-face img{width:100%;height:100%;object-fit:contain;background:#fff;display:block}.lp-tray-extra{background:#0b5878;color:#fff}' +
      '.lp-fab-tot{margin-left:auto;font-size:15px;font-weight:950;color:#fff;letter-spacing:-.25px;white-space:nowrap;pointer-events:none;text-shadow:0 1px 3px rgba(105,40,5,.35)}' +
      '.lp-tray-open{width:42px;height:42px;border-radius:13px;background:#087a5b;color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 5px 14px rgba(3,76,55,.34);border:1px solid rgba(255,255,255,.48);pointer-events:none;transform-origin:center}' +
      '.lp-tray-open svg{width:25px;height:25px;display:block;overflow:visible}.lp-fab.is-receiving .lp-tray-open{animation:lpCartReceive .62s cubic-bezier(.34,1.56,.64,1) both}' +
      '.lp-fly-product{position:fixed;z-index:140;width:54px;height:54px;border-radius:17px;overflow:hidden;border:3px solid #fff;background:#fff7ed;box-shadow:0 12px 28px rgba(79,32,8,.34),0 0 0 5px rgba(255,138,44,.24);display:flex;align-items:center;justify-content:center;color:#d85212;font-size:19px;font-weight:950;pointer-events:none;will-change:transform,opacity}' +
      '.lp-fly-product img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#fff}.lp-fly-product span{position:relative;z-index:0}' +
      'body.dark .lp-fab{background-color:#b44612;background-image:linear-gradient(135deg,#dc6423 0%,#b44612 62%,#8f320c 100%);color:#fff;border-color:rgba(255,255,255,.2);border-top-color:#65d6b3;box-shadow:0 -4px 24px rgba(0,0,0,.24),0 12px 30px rgba(0,0,0,.5)}' +
      'body.dark .lp-tray-title{color:#fff}body.dark .lp-fab-tot{color:#fff}body.dark .lp-tray-face{border-color:#ffd9bf;background:#1c1e2a}body.dark .lp-tray-open{background:#0a8b68}' +
      '#lpSheet{display:none;position:fixed;inset:0;z-index:80;background:rgba(20,24,32,.45);align-items:flex-end}' +
      '#lpSheet.open{display:flex}' +
      '.lp-sheet{width:100%;max-height:86%;overflow:auto;background:#f3eee3;border-radius:22px 22px 0 0;padding:14px 14px calc(18px + env(safe-area-inset-bottom))}' +
      '.lp-sheet h2{margin:0;font-size:16px;font-weight:950;color:#2a2a32}' +
      '.lp-sheet-top{display:flex;align-items:center;justify-content:space-between;margin:0 0 10px}' +
      '.lp-sheet-top-actions{display:flex;align-items:center;gap:10px}.lp-sheet-top button.lp-gan-toggle{background:#dcefe6;color:#075d52;border-radius:12px;padding:9px 12px;font-size:19px}.lp-sheet-top button.lp-gan-toggle[aria-expanded="true"]{background:#bbdfd1}' +
      '#lpSheetGanancia[hidden],.lp-desc-options[hidden]{display:none!important}.lp-line{flex-wrap:wrap}.lp-line-main{display:flex;align-items:baseline;gap:8px;width:100%}.lp-line-main b{min-width:0}.lp-line-actions{display:flex;align-items:center;justify-content:space-between;width:100%}.lp-desc-toggle{border:1px solid #a9c4c3;border-radius:10px;padding:6px 10px;color:#0b5878;background:#fff;font:inherit;font-size:12px;font-weight:850;cursor:pointer}.lp-desc-toggle.on{background:#0b5878;color:#fff}.lp-desc-options{display:flex;flex-wrap:wrap;gap:6px;padding:4px 0 10px}.lp-desc-options .lp-chip{padding:7px 11px}body.dark .lp-desc-toggle{background:#25273a;color:#d7f4f2;border-color:#557578}body.dark .lp-desc-toggle.on{background:#0e6b91;color:#fff}' +
      '.lp-sheet-top button{border:0;background:transparent;font-size:22px;line-height:1;color:#2a2a32;cursor:pointer}' +
      '.lp-gan{margin:0 0 14px;border:1px solid rgba(11,88,120,.22);border-radius:16px;background:linear-gradient(135deg,rgba(11,88,120,.07),rgba(58,208,164,.10));padding:12px 14px}' +
      '.lp-gan-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px}' +
      '.lp-gan-head b{font-size:11px;font-weight:950;color:#0b5878;letter-spacing:.4px}' +
      '.lp-gan-head span{font-size:10px;color:#686977;text-align:right;line-height:1.25}' +
      '.lp-gan-num{font-size:24px;font-weight:950;color:#0b5878;margin:2px 0 8px}' +
      '.lp-gan-num i{font-style:normal;font-size:11.5px;font-weight:850;color:#23826b;margin-left:8px}' +
      '.lp-gan-cards{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0 10px}' +
      '.lp-gan-card{background:#ffffff;border-radius:12px;padding:9px 10px;border:1px solid rgba(0,0,0,.08);box-shadow:0 2px 6px rgba(0,0,0,.04);display:flex;flex-direction:column}' +
      '.lp-gan-card-tit{font-size:10.5px;font-weight:800;color:#52525b;display:flex;align-items:center;gap:4px;margin-bottom:3px}' +
      '.lp-gan-card-val{font-size:15px;font-weight:950;color:#0b5878;line-height:1.2}' +
      '.lp-gan-card-sub{font-size:9.5px;color:#71717a;margin-top:3px;line-height:1.2}' +
      '.lp-gan-card.saldo-card .lp-gan-card-val{color:#059669}' +
      '.lp-gan-detalle{display:flex;flex-direction:column;gap:6px;margin:8px 0;max-height:160px;overflow:auto}' +
      '.lp-gan-row{background:rgba(255,255,255,.65);border-radius:10px;padding:7px 10px;border:1px solid rgba(0,0,0,.05);display:flex;flex-direction:column;gap:2px}' +
      '.lp-gan-row-top{display:flex;align-items:baseline;justify-content:space-between;gap:6px}' +
      '.lp-gan-row-tit{font-size:11px;font-weight:850;color:#27272a;text-align:left}' +
      '.lp-gan-row-val{font-size:11px;font-weight:750;color:#52525b;white-space:nowrap;text-align:right}' +
      '.lp-gan-row-val b{color:#0b5878}' +
      '.lp-gan-row-sub{font-size:9.5px;font-weight:800;color:#059669;text-align:left;letter-spacing:-0.1px}' +
      '.lp-gan-detalle em{font-style:normal;font-size:9px;background:#fff3cd;color:#8a6d1a;padding:1px 5px;border-radius:6px;font-weight:850}' +
      'body.dark .lp-gan-row{background:rgba(37,39,58,.7);border-color:rgba(255,255,255,.06)}' +
      'body.dark .lp-gan-row-tit{color:#f4f4f5}' +
      'body.dark .lp-gan-row-val{color:#d4d4d8}' +
      'body.dark .lp-gan-row-val b{color:#38bdf8}' +
      'body.dark .lp-gan-row-sub{color:#34d399}' +
      '.lp-gan-foot{font-size:10px;color:#85889a;margin-top:6px;line-height:1.4;text-align:center}' +
      'body.dark .lp-gan{background:rgba(11,88,120,.18);border-color:rgba(58,208,164,.35)}' +
      'body.dark .lp-gan-head b,body.dark .lp-gan-num,body.dark .lp-gan-num i{color:#3ad0a4}' +
      'body.dark .lp-gan-card{background:#25273a;border-color:rgba(255,255,255,.08)}' +
      'body.dark .lp-gan-card-tit{color:#a1a1aa}' +
      'body.dark .lp-gan-card-sub{color:#94a3b8}' +
      'body.dark .lp-gan-card-val{color:#38bdf8}' +
      'body.dark .lp-gan-card.saldo-card .lp-gan-card-val{color:#34d399}' +
      'body.dark .lp-gan-detalle span{color:#c9cbdb}' +
      'body.dark .lp-gan-detalle b{color:#3ad0a4}' +
      '.lp-para{width:100%;min-height:42px;border:1px solid rgba(196,164,92,.45);border-radius:12px;padding:8px 10px;font:inherit;font-size:14px;background:#faf6ee;margin:0 0 10px}' +
      '.lp-line{display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid rgba(42,42,50,.08)}' +
      '.lp-line b{flex:1;font-size:13px;font-weight:850;color:#2a2a32}' +
      '.lp-line span{font-size:12px;font-weight:900;color:#0b5878;white-space:nowrap}' +
      '.lp-tot{margin:12px 0;font-size:18px;font-weight:950;color:#0b5878}' +

      '.lp-eco{margin:8px 0 12px}' +
      '.lp-cmp-litro{display:block;margin:0 0 10px;font-size:11px;font-weight:800;color:#686977}' +
      '.lp-cmp-litro input{width:110px;min-height:36px;margin-left:6px;border:1px solid rgba(196,164,92,.45);border-radius:10px;padding:6px 8px;font:inherit;font-size:14px;background:#faf6ee}' +
      '.lp-cmp{background:#fff;border:1px solid rgba(11,88,120,.14);border-radius:18px;overflow:hidden;margin:0 0 12px;box-shadow:0 10px 28px rgba(11,88,120,.08)}' +
      '.lp-cmp-h{background:#0b5878;color:#fff;padding:11px 14px;font-size:13px;font-weight:950;letter-spacing:.2px}' +
      '.lp-cmp-pay{margin:0;padding:12px 14px;background:#fff4e8;color:#7a3b10;font-size:13px;font-weight:750;line-height:1.4}' +
      '.lp-cmp-pay b{color:#e56a17;font-size:15px}' +
      '.lp-cmp-sub{margin:0;padding:10px 14px 6px;font-size:12px;font-weight:750;color:#2a2a32}' +
      '.lp-cmp-sub b{color:#0b5878}' +
      '.lp-cmp-scroll{overflow-x:auto;-webkit-overflow-scrolling:touch;padding:0 8px 8px}' +
      '.lp-cmp-tb{width:100%;border-collapse:collapse;font-size:11px;min-width:500px}' +
      '.lp-cmp-tb th{background:#0b5878;color:#fff;font-weight:850;padding:8px 7px;text-align:right}' +
      '.lp-cmp-tb th:first-child{text-align:left;border-radius:8px 0 0 0}' +
      '.lp-cmp-tb th:last-child{border-radius:0 8px 0 0}' +
      '.lp-cmp-tb td{padding:8px 7px;border-bottom:1px solid rgba(42,42,50,.07);text-align:right;font-weight:800;color:#2a2a32;vertical-align:top}' +
      '.lp-cmp-tb td:first-child{text-align:left;font-weight:750}' +
      '.lp-cmp-tb td small{display:block;font-size:10px;font-weight:700;color:#686977;margin-top:1px}' +
      '.lp-cmp-eq td{background:rgba(11,88,120,.07)}' +
      '.lp-cmp-ag td{background:#eef3f6;text-align:left;font-weight:900;color:#0b5878;letter-spacing:.35px;text-transform:uppercase;font-size:10px}' +
      '.lp-aho{color:#e56a17!important;font-weight:950!important}' +
      '.lp-cmp-plst{margin:0;padding:8px 14px 12px;font-size:12px;font-weight:750;color:#2a2a32;background:#f3eee3}' +
      '.lp-cmp-plst b{color:#0b5878}' +
      '.lp-eco-bolsa{margin:0;padding:10px 14px;font-size:12px;font-weight:750;color:#2a2a32;line-height:1.4;border-top:1px solid rgba(11,88,120,.08)}' +
      '.lp-eco-bolsa b{color:#0b5878}' +
      '.lp-eco-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:0 14px 12px}' +
      '.lp-eco-item{background:#f3eee3;border-radius:12px;padding:10px 10px 8px}' +
      '.lp-eco-item b{display:block;color:#0b5878;font-size:16px;font-weight:950;line-height:1.15}' +
      '.lp-eco-item small{display:block;margin-top:3px;color:#686977;font-size:11px;font-weight:700;line-height:1.3}' +
      'body.dark .lp-eco-bolsa,body.dark .lp-eco-item small{color:#d0d0d8}' +
      'body.dark .lp-eco-item{background:#1c1e2a}' +
      'body.dark .lp-cmp{background:#25273a;border-color:rgba(255,255,255,.08)}' +
      'body.dark .lp-cmp-sub,body.dark .lp-cmp-tb td,body.dark .lp-cmp-plst{color:#f2f2f7}' +
      '.lp-actions{display:flex;align-items:center;gap:10px;margin-top:16px;width:100%}' +
      '.lp-actions .lp-pdf{flex:1;border:0;border-radius:14px;padding:14px 18px;font:inherit;font-size:14.5px;font-weight:900;letter-spacing:-0.2px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;background:linear-gradient(135deg,#074a66,#0b5878);color:#ffffff;box-shadow:0 3px 12px rgba(11,88,120,.28);transition:transform .12s ease,box-shadow .15s ease}' +
      '.lp-actions .lp-pdf:active{transform:scale(0.98)}' +
      '.lp-actions .lp-clear{width:44px;height:44px;flex:none;border-radius:50%;border:1px solid #fda4af;background:#ffe4e6;color:#e11d48;font-size:18px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 2px 8px rgba(225,29,72,.18);transition:transform .12s ease,background .15s ease}' +
      '.lp-actions .lp-clear:active{transform:scale(0.92);background:#fecdd3}' +
      'body.dark .lp-actions .lp-pdf{background:linear-gradient(135deg,#0e6b91,#137ea8);color:#fff;box-shadow:0 3px 12px rgba(0,0,0,.35)}' +
      'body.dark .lp-actions .lp-clear{background:#3f1722;color:#fb7185;border-color:#881337}' +
      'body.dark #view-lista,.dark .lp-sheet{background:#1c1e2a}' +
      'body.dark .lp-item{background:#25273a;border-color:rgba(255,255,255,.08)}' +
      '.lp-item-foto-wrap{position:relative;width:44px;height:44px;flex:none;cursor:pointer}' +
      '.lp-item-foto{width:44px;height:44px;border-radius:10px;object-fit:contain;background:#fff;border:1px solid rgba(0,0,0,.07);padding:3px;display:block;transition:transform .15s ease}' +
      '.lp-item-foto-wrap:active .lp-item-foto{transform:scale(0.95)}' +
      '.lp-badge-canje{position:absolute;bottom:-3px;right:-3px;background:#0b5878;color:#fff;font-size:10px;font-weight:900;width:18px;height:18px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:1.5px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.25);pointer-events:none}' +
      'body.dark .lp-badge-canje{background:#1680aa;border-color:#1c1e2e}' +
      '#lpFotoModal{position:fixed;inset:0;background:rgba(0,0,0,.75);backdrop-filter:blur(6px);z-index:9999;display:none;align-items:center;justify-content:center;padding:20px;opacity:0;transition:opacity .2s ease}' +
      '#lpFotoModal.open{display:flex;opacity:1}' +
      '.lp-foto-card{background:#fff;border-radius:20px;padding:20px;max-width:340px;width:100%;text-align:center;box-shadow:0 20px 40px rgba(0,0,0,.4);position:relative;transform:scale(0.92);transition:transform .2s ease}' +
      '#lpFotoModal.open .lp-foto-card{transform:scale(1)}' +
      'body.dark .lp-foto-card{background:#232536;color:#f2f2f7}' +
      '.lp-foto-card-img{width:220px;height:220px;object-fit:contain;margin:0 auto 14px;display:block;background:#fff;border-radius:14px;padding:8px;border:1px solid rgba(0,0,0,.06)}' +
      '.lp-foto-card-tit{font-size:14px;font-weight:800;margin-bottom:6px;line-height:1.3}' +
      '.lp-foto-card-sub{font-size:12px;color:#70707a;margin-bottom:16px}' +
      'body.dark .lp-foto-card-sub{color:#a0a0aa}' +
      '.lp-foto-card{max-width:360px!important;width:92%!important;padding:16px!important;border-radius:24px!important}' + '.lp-foto-card-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}' + '.lp-foto-card-tag{background:linear-gradient(135deg,#ea580c,#f97316);color:#fff;font-size:10px;font-weight:900;padding:3px 8px;border-radius:6px;text-transform:uppercase;letter-spacing:.3px}' + '.lp-foto-card-x{border:0;background:rgba(0,0,0,.08);color:#555;width:28px;height:28px;border-radius:50%;cursor:pointer;font-weight:800;font-size:13px;display:flex;align-items:center;justify-content:center}' + 'body.dark .lp-foto-card-x{background:rgba(255,255,255,.12);color:#eee}' + '.lp-foto-card-img{width:100%!important;max-height:260px!important;height:auto!important;object-fit:contain!important;border-radius:14px!important;margin:0 0 12px!important;background:#fafafa!important;border:1px solid rgba(0,0,0,.06)!important}' + 'body.dark .lp-foto-card-img{background:#1c1e2a!important;border-color:rgba(255,255,255,.08)!important}' + '.lp-foto-ficha-box{margin:10px 0 14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;padding:12px;text-align:left;font-size:11px;line-height:1.45;max-height:220px;overflow-y:auto}' + 'body.dark .lp-foto-ficha-box{background:#1a1c28;border-color:rgba(255,255,255,.1)}' + '.lp-ficha-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid rgba(0,0,0,.06)}' + 'body.dark .lp-ficha-head{border-bottom-color:rgba(255,255,255,.08)}' + '.lp-ficha-badge{background:#e0f2fe;color:#0369a1;font-weight:900;font-size:10px;padding:3px 8px;border-radius:6px;text-transform:uppercase;letter-spacing:.2px}' + 'body.dark .lp-ficha-badge{background:#075985;color:#bae6fd}' + '.lp-ficha-link{font-size:11px;font-weight:850;color:#0b5878;text-decoration:none}' + 'body.dark .lp-ficha-link{color:#38bdf8}' + '.lp-ficha-grid{display:flex;flex-direction:column;gap:5px}' + '.lp-ficha-row{display:flex;gap:6px;font-size:11px;line-height:1.35}' + '.lp-ficha-row b{color:#334155;flex:none;font-weight:850}' + 'body.dark .lp-ficha-row b{color:#cbd5e1}' + '.lp-ficha-row span{color:#64748b;font-weight:600}' + 'body.dark .lp-ficha-row span{color:#94a3b8}' + '.lp-foto-card-actions{display:flex;flex-direction:column;gap:8px;margin-top:14px}' + '.lp-foto-card-wa{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;padding:11px;border-radius:12px;border:0;background:#25d366;color:#fff;font-weight:900;font-size:13px;cursor:pointer;box-shadow:0 3px 10px rgba(37,211,102,.3)}' + '.lp-foto-card-close{width:100%;padding:9px;border-radius:12px;border:0;background:rgba(0,0,0,.07);color:#333;font-weight:750;font-size:12px;cursor:pointer}' + 'body.dark .lp-foto-card-close{background:rgba(255,255,255,.1);color:#eee}' + '.lp-item-left-col{display:flex;flex-direction:column;align-items:center;gap:6px;flex:none;width:52px}' + '.lp-flyer-thumb-wrap{position:relative;width:48px;cursor:pointer;border-radius:8px;overflow:hidden;border:1.5px solid #f97316;background:#fff;box-shadow:0 2px 6px rgba(249,115,22,.2);transition:transform .15s ease}' + '.lp-flyer-thumb-wrap:active{transform:scale(0.94)}' + '.lp-flyer-thumb-img{width:100%;height:32px;object-fit:cover;display:block}' + '.lp-flyer-thumb-lbl{display:block;background:linear-gradient(135deg,#ea580c,#f97316);color:#fff;font-size:7.5px;font-weight:900;text-align:center;padding:1px 0;text-transform:uppercase;letter-spacing:.3px}' + '.lp-item-foto{width:44px;height:44px;flex:none;border-radius:10px;object-fit:contain;background:#fff;border:1px solid rgba(0,0,0,.07);padding:3px}' +
      /* Presupuesto compacto: total destacado, una fila por artículo y gesto lateral. */
      '.lp-sheet{padding:0;background:#fff6ec;border-radius:30px 30px 0 0;position:relative;max-height:92%;overflow:auto;overscroll-behavior:contain}' +
      '.lp-sheet-top{position:sticky;top:0;z-index:8;margin:0;padding:18px 20px;background:#fff6ec;border-bottom:1px solid rgba(113,86,62,.08);box-shadow:none}' +
      '.lp-sheet-top h2{font-size:20px;color:#30353a}.lp-sheet-top button{color:#42484d}' +
      '.lp-sheet-top button.lp-gan-toggle{width:46px;height:42px;padding:0;display:grid;place-items:center;background:#087a5b;color:#fff;border:1px solid rgba(255,255,255,.55);box-shadow:0 5px 12px rgba(3,76,55,.25)}' +
      '.lp-sheet-top button.lp-gan-toggle[aria-expanded="true"]{background:#056349;color:#fff}' +
      '.lp-sheet-top button.lp-medios-toggle{width:46px;height:42px;padding:0;display:grid;place-items:center;background:#0b5878;color:#fff;border:1px solid rgba(255,255,255,.55);border-radius:12px;font-size:19px;box-shadow:0 5px 12px rgba(3,76,55,.18)}.lp-sheet-top button.lp-medios-toggle[aria-expanded="true"]{background:#083f59}' +
      '.lp-medios-panel[hidden]{display:none!important}.lp-medios-panel{margin:0 0 15px;padding:15px;border:1px solid #c7dedb;border-radius:16px;background:#f6fbf8;color:#173e3d}.lp-medios-panel h3{margin:0 0 5px;font-size:17px}.lp-medios-panel h4{margin:15px 0 6px;color:#0b5878}.lp-medios-panel p{font-size:11px;line-height:1.5;color:#5c6d6a}.lp-medios-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.lp-medio-card{min-height:79px;padding:10px 11px;border-radius:12px;background:linear-gradient(135deg,#104c6b,#0f7180);color:#fff;display:flex;flex-direction:column;gap:4px;box-shadow:0 4px 10px #164e5324}.lp-medio-card span{font-size:16px;color:#e7c66e}.lp-medio-card b{font-size:11px;line-height:1.15;overflow-wrap:anywhere}.lp-medio-card small{font-size:9px;opacity:.8}.lp-medios-panel .lp-img-panel{box-shadow:none}body.dark .lp-medios-panel{background:#25273a;border-color:#526e71;color:#f4f4f7}body.dark .lp-medios-panel p{color:#cbd9d5}' +
      '.lp-sheet-body{padding:16px 14px calc(20px + env(safe-area-inset-bottom))}' +
      '.lp-total-card{margin:0 0 12px;padding:17px 18px 15px;border-radius:21px;background:linear-gradient(145deg,#169a78 0%,#087a5b 64%,#055d47 100%);color:#fff;box-shadow:0 10px 22px rgba(5,105,78,.2)}' +
      '.lp-total-label{font-size:10px;letter-spacing:.09em;font-weight:950;opacity:.9}.lp-total-num{display:block;margin-top:2px;font-size:32px;line-height:1.08;font-weight:950;letter-spacing:-.8px}' +
      '.lp-total-meta{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}.lp-total-meta span{padding:6px 9px;border:1px solid rgba(255,255,255,.3);border-radius:999px;background:rgba(255,255,255,.15);font-size:10px;font-weight:850}' +
      '.lp-swipe-help{min-height:31px;margin:0 3px 7px;display:flex;align-items:center;gap:7px;color:#b84410;font-size:10.5px;font-weight:900}.lp-swipe-help span{width:25px;height:25px;border-radius:50%;display:grid;place-items:center;background:#ffe0ca;font-size:17px;flex:none}' +
      '#lpSheetLines{overflow:hidden;border:1px solid #f0d8c4;border-radius:18px;background:#fff;box-shadow:0 4px 12px rgba(83,50,26,.05)}' +
      '.lp-line-block{position:relative;overflow:hidden;border-bottom:1px solid #f0dfd0;background:#db4037}.lp-line-block:last-child{border-bottom:0}' +
      '.lp-line-delete-bg{position:absolute;z-index:1;right:0;top:0;width:108px;height:58px;display:flex;align-items:center;justify-content:center;gap:6px;background:linear-gradient(135deg,#ef6551,#d93631);color:#fff;font-size:11px;font-weight:950}.lp-line-delete-bg span{font-size:17px}' +
      '.lp-line{position:relative;z-index:2;display:grid!important;grid-template-columns:minmax(0,1fr) 82px minmax(72px,auto);align-items:center;gap:7px;width:100%;min-height:58px;padding:8px 10px!important;border:0!important;background:#fff;touch-action:pan-y;will-change:transform;flex-wrap:nowrap!important}' +
      '.lp-line-product{min-width:0;display:flex;align-items:center;gap:7px}.lp-line-photo{width:38px;height:38px;flex:none;border-radius:10px;border:1px solid #eadfd4;background:#fff;object-fit:contain;box-shadow:0 2px 5px rgba(48,45,39,.07)}' +
      '.lp-line-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;font-weight:950;color:#292e32}' +
      '.lp-line .lp-qty{width:82px;min-width:82px;gap:4px}.lp-line .lp-qty button{width:27px;height:29px;border-radius:9px;background:#087a5b}.lp-line .lp-qty button.ghost{background:#dfeae6;color:#076c53}.lp-line .lp-qty i{width:15px;font-size:11px}' +
      '.lp-price-touch{min-width:0;border:0;background:transparent;padding:8px 0;text-align:right;color:#d85212;font:inherit;font-size:11px;font-weight:950;white-space:nowrap;cursor:pointer;text-decoration:underline;text-decoration-style:dotted;text-underline-offset:4px}' +
      '.lp-price-touch s{display:none}.lp-price-touch b{color:inherit;font:inherit}.lp-price-touch small{display:block;margin-top:2px;font-size:8px;color:#087a5b;text-decoration:none}' +
      '.lp-price-touch.auto-promo{text-decoration:none;cursor:default;padding:4px 0}' +
      '.lp-price-touch.auto-promo s{display:block;color:#777;font-size:9px;font-weight:750;line-height:1.15}' +
      '.lp-price-touch.auto-promo b{display:block;color:#087a5b;font-size:12px;line-height:1.2}' +
      '.lp-price-touch.auto-promo small{color:#7b4b00;font-size:8px;font-weight:900}' +
      '.lp-desc-options{position:relative;z-index:3;background:#fff8f2;padding:7px 9px 9px;border-top:1px dashed #edc9ad}.lp-desc-options .lp-chip{padding:6px 9px;font-size:10px}' +
      '.lp-line-block.swipe-hint .lp-line{animation:lpSwipeHint 3.7s cubic-bezier(.25,.8,.25,1) .65s 1}.lp-line-block.swipe-hint .lp-line-delete-bg{animation:lpDeleteGlow 3.7s ease .65s 1}' +
      '@keyframes lpSwipeHint{0%,18%,86%,100%{transform:translateX(0)}42%,60%{transform:translateX(-92px)}72%{transform:translateX(-72px)}}@keyframes lpDeleteGlow{0%,18%,86%,100%{filter:brightness(.92)}42%,72%{filter:brightness(1.12)}}' +
      '@keyframes lpTrashReceive{0%{transform:scale(1) rotate(0)}38%{transform:scale(1.2) rotate(-9deg)}70%{transform:scale(.9) rotate(6deg)}100%{transform:scale(1) rotate(0)}}' +
      '.lp-trash-fly{position:fixed!important;z-index:300!important;margin:0!important;border-radius:14px!important;overflow:hidden!important;pointer-events:none!important;box-shadow:0 14px 28px rgba(55,31,16,.28)!important;transform-origin:center!important;will-change:transform,opacity!important}' +
      '.lp-line-block.is-flying .lp-line,.lp-line-block.is-flying .lp-line-delete-bg{opacity:0}.lp-actions .lp-clear.is-receiving{animation:lpTrashReceive .58s cubic-bezier(.34,1.56,.64,1) both}' +
      '.lp-line-block.is-removing{height:0!important;opacity:0;border:0;transition:height .28s ease,opacity .22s ease}' +
      '.lp-discount-help{margin:6px 4px 2px;text-align:right;color:#81766e;font-size:9px;font-weight:750}' +
      '.lp-sheet-body>.lp-sec{margin-top:13px;color:#c54b12;font-size:10.5px}' +
      '.lp-pay-wrap{margin-bottom:8px}.lp-pay-options{padding-bottom:7px}.lp-pay-options .lp-chips-in{gap:8px}' +
      '.lp-plan-alerta{margin:8px 0;padding:10px 12px;border:1px solid #bc7100;border-radius:12px;background:#fff4dc;color:#543300;font-size:12px;line-height:1.4}body.dark .lp-plan-alerta{background:#443019;color:#fff1cd;border-color:#e5aa42}' +
      '.lp-plan-info{margin:7px 0 11px;padding:11px 12px;border:1px solid rgba(8,122,91,.17);border-radius:13px;background:#eff8f4;color:#34463f}.lp-plan-info b{display:block;color:#087a5b;font-size:12px;line-height:1.35}.lp-plan-info span,.lp-plan-info small{display:block;margin-top:4px;font-size:10px;line-height:1.4}.lp-plan-info small{color:#68746f}.lp-plan-info em{font-style:normal;font-weight:850;color:#4d625a}' +
      '.lp-pay-option{width:98px;height:76px;flex:none;border:1px solid #eadfd4;border-radius:15px;background:#fff;padding:7px 5px 6px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;color:#30353a;font:inherit;cursor:pointer}' +
      '.lp-pay-option.on{border:2px solid #087a5b;background:#effaf6;color:#23342e;box-shadow:0 5px 12px rgba(8,122,91,.11)}.lp-pay-option b{max-width:90px;overflow:hidden;text-overflow:ellipsis;font-size:10px;line-height:1;white-space:nowrap}' +
      '.lp-pay-art{--pay-a:#506a82;--pay-b:#27465e;position:relative;width:43px;height:27px;border-radius:6px;display:block;overflow:hidden;background:linear-gradient(135deg,var(--pay-a),var(--pay-b));box-shadow:0 3px 6px rgba(30,35,38,.17);color:#fff}' +
      '.lp-pay-art i{position:absolute;width:10px;height:7px;border-radius:2px;background:#f2d477;left:6px;top:7px}.lp-pay-art em{position:absolute;right:5px;bottom:4px;font-style:normal;font-size:8px;font-weight:950;letter-spacing:.1px}' +
      '.lp-pay-art.cash{--pay-a:#75b86d;--pay-b:#248a59;display:grid;place-items:center}.lp-pay-art.cash:before{content:"";position:absolute;inset:4px;border:1px solid rgba(255,255,255,.65);border-radius:3px}.lp-pay-art.cash em{position:relative;right:auto;bottom:auto;font-size:13px}' +
      // Las cuatro marcas auditadas conservan sus colores reales. Para las demás usamos acentos variados sólo como código visual de identificación, siempre junto al nombre y la sigla visibles.
      '.lp-pay-art.simple{--pay-a:#547ea8;--pay-b:#1b2d51}.lp-pay-art.naranja{--pay-a:#f75000;--pay-b:#f75000}.lp-pay-art.galicia{--pay-a:#fa6400;--pay-b:#fa6400}.lp-pay-art.bbva{--pay-a:#004481;--pay-b:#072146}' +
      '.lp-pay-art.tone-0{--pay-a:#7c3aed;--pay-b:#4c1d95}.lp-pay-art.tone-1{--pay-a:#0f9d8a;--pay-b:#0b5f62}.lp-pay-art.tone-2{--pay-a:#c84b9b;--pay-b:#7c2d74}.lp-pay-art.tone-3{--pay-a:#d97706;--pay-b:#92400e}.lp-pay-art.tone-4{--pay-a:#0284c7;--pay-b:#075985}.lp-pay-art.tone-5{--pay-a:#d14343;--pay-b:#7f1d1d}.lp-pay-art.tone-6{--pay-a:#6366f1;--pay-b:#3730a3}.lp-pay-art.tone-7{--pay-a:#4f7c23;--pay-b:#2f5817}' +
      '.lp-cuotas-in .lp-chip.on{background:#087a5b}.lp-actions{position:sticky;bottom:-1px;z-index:6;margin:15px -2px -8px;padding:10px 2px 3px;background:linear-gradient(180deg,rgba(255,246,236,0),#fff6ec 30%)}' +
      '.lp-actions .lp-pdf{background:linear-gradient(135deg,#087a5b,#06664d);box-shadow:0 8px 18px rgba(3,93,68,.2)}' +
      '.lp-undo-toast{position:fixed;z-index:250;left:50%;bottom:calc(86px + env(safe-area-inset-bottom));transform:translate(-50%,25px);opacity:0;border-radius:999px;padding:11px 15px;background:#203039;color:#fff;font-size:11px;font-weight:850;box-shadow:0 8px 20px rgba(0,0,0,.25);transition:opacity .2s ease,transform .2s ease;white-space:nowrap}.lp-undo-toast.show{opacity:1;transform:translate(-50%,0)}.lp-undo-toast button{border:0;background:transparent;color:#7fe0bd;font:inherit;font-weight:950;margin-left:9px;cursor:pointer}' +
      'body.dark .lp-sheet{background:#211d1a}body.dark .lp-sheet-top{background:#211d1a;border-bottom-color:rgba(255,255,255,.08);box-shadow:none}body.dark .lp-sheet-top h2,body.dark .lp-sheet-top button{color:#fff}' +
      'body.dark .lp-total-card{background:linear-gradient(145deg,#087a5b,#044b39)}body.dark #lpSheetLines,body.dark .lp-line,body.dark .lp-desc-options{background:#25273a;border-color:rgba(255,255,255,.09)}body.dark .lp-line-block{border-color:rgba(255,255,255,.08)}' +
      'body.dark .lp-line-name{color:#f2f2f7}body.dark .lp-line-photo{border-color:#514b45;background:#fff}body.dark .lp-line .lp-qty i{color:#f2f2f7}body.dark .lp-price-touch{color:#ffad78}body.dark .lp-discount-help{color:#b9afa6}' +
      'body.dark .lp-pay-option{background:#25273a;border-color:rgba(255,255,255,.11);color:#f2f2f7}body.dark .lp-pay-option.on{background:#143a31;border-color:#36c69b}body.dark .lp-plan-info{background:#143a31;border-color:rgba(54,198,155,.28);color:#dfeee8}body.dark .lp-plan-info b{color:#5fe0b8}body.dark .lp-plan-info small{color:#b6c8c1}body.dark .lp-plan-info em{color:#d7e8e2}body.dark .lp-actions{background:linear-gradient(180deg,rgba(33,29,26,0),#211d1a 30%)}' +
      '@media (max-width:480px){.lp-sheet-body{padding-left:10px;padding-right:10px}.lp-line{grid-template-columns:minmax(0,1fr) 76px minmax(68px,auto);gap:4px;padding-left:7px!important;padding-right:7px!important}.lp-line-photo{width:34px;height:34px}.lp-line-product{gap:5px}.lp-line-name{font-size:10px}.lp-line .lp-qty{width:76px;min-width:76px;gap:3px}.lp-line .lp-qty button{width:26px;height:28px}.lp-price-touch{font-size:10px}.lp-total-num{font-size:30px}.lp-pay-option{width:91px}}' +
      '@media (prefers-reduced-motion:reduce){.lp-line-block.swipe-hint .lp-line,.lp-line-block.swipe-hint .lp-line-delete-bg,.lp-actions .lp-clear.is-receiving{animation:none!important}.lp-line-block.is-removing,.lp-undo-toast{transition:none!important}}' +
      'body.dark .lp-item-foto{background:#1c1e2e;border-color:rgba(255,255,255,.09)}' +
      'body.dark .lp-item-txt b,body.dark .lp-sheet h2,body.dark .lp-line b{color:#f2f2f7}' +
      'body.dark .lp-search,body.dark .lp-para{background:#25273a;color:#f2f2f7}' +
      '@media (min-width:1024px){' +
        '.lp-fab{bottom:24px;left:50%;right:auto;transform:translateX(-50%);width:min(720px,calc(100% - 40px))}' +
        '.lp-wrap{padding-bottom:118px}' +
        '#lpSheet{left:280px;align-items:center;justify-content:center;padding:28px;z-index:200}' +
        'body.sidebar-cerrada #lpSheet{left:0}' +
        '.lp-sheet{width:min(720px,100%);max-height:92%;border-radius:22px;box-shadow:0 24px 64px rgba(20,24,32,.28)}' +
        '.lp-cmp-tb{min-width:0}' +
      '}';
    var s = $('lpStyle');
    if (!s) { s = document.createElement('style'); s.id = 'lpStyle'; document.head.appendChild(s); }
    s.textContent = css;
  }

  function crearVista() {
    var app = document.querySelector('.app') || document.body;
    if (!$('view-lista')) {
      var s = document.createElement('section');
      s.id = 'view-lista';
      s.className = 'view';
      s.innerHTML = '<header class="top"><button class="back-btn" onclick="history.back()" aria-label="Volver">‹</button><button class="help-btn" id="btnHelpLista" aria-label="Ayuda">?</button><button class="tools-btn" onclick="toggleToolsMenu(event)" aria-label="Herramientas" title="Herramientas">⚙️</button><h1>Lista de precios</h1><div class="script">tienda PSA</div></header><div id="lpCont"></div><button type="button" class="lp-fab" id="lpFab" hidden aria-label="Ver presupuesto"></button>';
      app.appendChild(s);
      var hl = $('btnHelpLista');
      if (hl) hl.onclick = function () { if (typeof showHelp === 'function') showHelp('lista'); };
    }
    if (!$('lpSheet')) {
      var sh = document.createElement('div');
      sh.id = 'lpSheet';
      sh.setAttribute('aria-hidden', 'true');
      sh.innerHTML = '<div class="lp-sheet" role="dialog" aria-label="Presupuesto">' +
        '<div class="lp-sheet-top"><h2>Presupuesto</h2><div class="lp-sheet-top-actions"><button type="button" class="lp-medios-toggle" aria-label="Ver tarjetas y financiación" aria-controls="lpMediosPanel" aria-expanded="false" title="Tarjetas y financiación">💳</button><button type="button" class="lp-gan-toggle" aria-label="Ver ganancias, solo para vos" aria-controls="lpSheetGanancia" aria-expanded="false" title="Ganancias · solo para vos">💵</button><button type="button" data-cerrar aria-label="Cerrar">×</button></div></div>' +
        '<div class="lp-sheet-body">' +
          '<div id="lpSheetGanancia" hidden></div>' +
          '<section id="lpMediosPanel" class="lp-medios-panel" aria-label="Tarjetas y financiación" hidden><h3>Tarjetas y financiación</h3><p>Medios de la Lista PSA y placas oficiales para compartir. Consultá siempre vigencia y condiciones antes de ofrecer.</p><section id="lpPromocionesImagenes" aria-label="Imágenes de financiación"></section><div id="lpMediosLpm"></div><div id="lpInfoCotejo"></div></section>' +
          '<div class="lp-total-card" id="lpSheetTot"></div>' +
          '<div class="lp-swipe-help"><span aria-hidden="true">←</span> Deslizá un artículo a la izquierda para eliminarlo</div>' +
          '<div id="lpSheetLines"></div>' +
          '<div class="lp-discount-help">Tocá el precio para aplicar o editar el descuento.</div>' +
          '<div class="lp-sec">Forma de pago</div>' +
          '<div class="lp-chips-wrap lp-pay-wrap"><div class="lp-chips lp-pay-options" id="lpBancos"></div></div>' +
          '<div class="lp-plan-alerta" id="lpPlanAlerta" role="status" hidden></div>' +
          '<div class="lp-sec" id="lpCuotasLab" hidden>Cuotas</div>' +
          '<div class="lp-chips-wrap" id="lpCuotasWrap" hidden><div class="lp-chips" id="lpCuotas"></div></div>' +
          '<div class="lp-plan-info" id="lpPlanInfo" hidden></div>' +
          '<div class="lp-actions">' +
            '<button type="button" class="lp-pdf" id="lpSheetPdf">📝 Presupuestar</button>' +
            '<button type="button" class="lp-clear" id="lpSheetClear" title="Vaciar pedido" aria-label="Vaciar pedido">🗑️</button>' +
          '</div>' +
        '</div>' +
        '<div class="lp-undo-toast" id="lpUndoToast" hidden>Artículo eliminado <button type="button">Deshacer</button></div>' +
      '</div>';
      document.body.appendChild(sh);
      sh.addEventListener('click', function (e) { if (e.target === sh) cerrarSheet(); });
      var x = sh.querySelector('[data-cerrar]');
      if (x) x.onclick = cerrarSheet;
      var ganToggle = sh.querySelector('.lp-gan-toggle');
      ganToggle.onclick = function () {
        var panel = $('lpSheetGanancia');
        panel.hidden = !panel.hidden;
        if (!panel.hidden) { $('lpMediosPanel').hidden=true; sh.querySelector('.lp-medios-toggle').setAttribute('aria-expanded','false'); }
        ganToggle.setAttribute('aria-expanded', String(!panel.hidden));
      };
      var mediosToggle=sh.querySelector('.lp-medios-toggle');
      mediosToggle.onclick=function(){ var panel=$('lpMediosPanel'); panel.hidden=!panel.hidden; mediosToggle.setAttribute('aria-expanded',String(!panel.hidden)); if (!panel.hidden) { $('lpSheetGanancia').hidden=true; ganToggle.setAttribute('aria-expanded','false'); cargarImagenesFinanciacion(); } };
    }
    if (!$('lpPriceAlertOverlay')) {
      var alertOv = document.createElement('div');
      alertOv.id = 'lpPriceAlertOverlay';
      alertOv.hidden = true;
      alertOv.innerHTML = '<div class="lp-price-alert" role="dialog" aria-modal="true" aria-labelledby="lpPriceAlertTitle" aria-describedby="lpPriceAlertText">' +
        '<div class="lp-price-alert-head">' +
          '<button type="button" class="lp-price-alert-close" data-price-alert-close aria-label="Cerrar alerta">×</button>' +
          '<div class="lp-price-alert-icon" aria-hidden="true">!</div>' +
          '<span class="lp-price-alert-tag">Importante</span>' +
          '<h2 id="lpPriceAlertTitle">Verificá el precio antes de cada venta</h2>' +
        '</div>' +
        '<div class="lp-price-alert-body">' +
          '<p id="lpPriceAlertText">Los valores pueden cambiar. Antes de confirmar una operación o enviar un presupuesto, <b>comprobá siempre el precio vigente.</b></p>' +
          '<div class="lp-price-alert-reason"><span aria-hidden="true">🛡</span><span>Una verificación a tiempo ayuda a evitar diferencias e inconvenientes con tus clientes.</span></div>' +
          '<button type="button" class="lp-price-alert-primary" data-price-alert-update>CONTINUAR</button>' +
        '</div>' +
      '</div>';
      document.body.appendChild(alertOv);
      alertOv.querySelectorAll('[data-price-alert-close]').forEach(function (btn) {
        btn.onclick = cerrarAlertaPrecios;
      });
      alertOv.querySelector('[data-price-alert-update]').onclick = function () {
        cerrarAlertaPrecios();
        setTimeout(actualizarPrecios, 140);
      };
      alertOv.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') cerrarAlertaPrecios();
      });
    }
  }

  function cerrarAlertaPrecios() {
    var alerta = $('lpPriceAlertOverlay');
    if (alerta) alerta.hidden = true;
  }
  function mostrarAlertaPrecios() {
    var alerta = $('lpPriceAlertOverlay');
    if (!alerta) return;
    alerta.hidden = false;
    setTimeout(function () {
      var btn = alerta.querySelector('[data-price-alert-update]');
      if (btn) btn.focus();
    }, 80);
  }

  function necesitaCotejoPrecio(p) {
    if (!CAT || !CAT.cotejo_pdf) return false;
    var fecha = String(CAT.cotejo_pdf.fecha || '');
    var hoy = fechaArgentinaISO();
    var dias = (Date.parse(hoy + 'T00:00:00Z') - Date.parse(fecha + 'T00:00:00Z')) / 86400000;
    return !p || !p.precio_verificado_pdf || !isFinite(dias) || dias < 0 || dias > 2;
  }

  function htmlLista() {
    var chips = GRUPOS.map(function (g) {
      return '<button type="button" class="lp-chip' + (filtro === g.id ? ' on' : '') + '" data-g="' + g.id + '">' + esc(g.t) + '</button>';
    }).join('');
    return '<div class="lp-wrap">' +
      '<input class="lp-search" id="lpSearch" type="search" placeholder="Buscar modelo, recarga o SKU" value="' + esc(busca) + '">' +
      '<div class="lp-chips" id="lpChips">' + chips + '</div>' +
      '<div class="lp-perfil-costo" id="lpPerfilCosto" aria-live="polite"></div><div id="lpList"></div></div>';
  }

  function pintarItems() {
    var host = $('lpList');
    if (!host) return;
    var perfilHost=$('lpPerfilCosto');
    if (perfilHost) perfilHost.textContent = columnaPerfil() ? 'Costos: ' + PERFIL.categoria + ' · ' + PERFIL.tributaria + (GAN && GAN.vigencia ? ' · Lista PSA ' + GAN.vigencia : '') + (GAN && GAN.actualizado ? ' · leída ' + GAN.actualizado : '') : (PERFIL_ESTADO === 'consultando' ? 'Consultando tu categoría y condición tributaria en MI PSA…' : PERFIL_ESTADO === 'conexion' ? 'Conectá MI PSA para consultar tus costos.' : PERFIL_ESTADO === 'error' ? 'No se pudo consultar MI PSA. Comprobá la conexión y volvé a abrir la lista.' : 'PSA no informó una categoría y condición tributaria reconocibles. No se muestran costos estimados.');
    var list = filtrados();
    if (!list.length) {
      host.innerHTML = '<div class="lp-empty">Nada con esa búsqueda.</div>';
      return;
    }
    var html = '';
    var last = '';
    var enCanje = false;
    list.forEach(function (L) {
      var esCanje = Number(L.plan_canje) > 0;
      if (filtro === 'todos' && esCanje && !enCanje) {
        enCanje = true;
        html += '<div class="lp-sec">Productos con plan canje</div>';
      }
      if (filtro === 'todos' && !esCanje && L.grupo !== last) {
        last = L.grupo;
        html += '<div class="lp-sec">' + esc(GRUPO_TIT[L.grupo] || L.grupo) + '</div>';
      }
      var q = qty(L.clave);
      var fotoHtml = '';
      if (L.foto) {
        fotoHtml = '<div class="lp-item-foto-wrap" data-foto-popup="' + esc(L.foto) + '" data-foto-tit="' + esc(L.nombre) + '" data-foto-sub="' + esc((L.sku ? 'SKU ' + L.sku : (L.seccion || '')))  + '" data-foto-sku="' + esc(L.sku || '') + '">' +
          '<img class="lp-item-foto" loading="lazy" src="' + esc(L.foto) + '" alt="" onerror="if(this.closest(\'.lp-item-has-canje\'))this.closest(\'.lp-item-has-canje\').classList.add(\'lp-item-no-photo\');this.parentElement.remove()">' +
          '</div>';
      }
      var descHtml = '';
      if (L.composicion) {
        descHtml = '<span class="lp-item-pack-desc">📦 ' + esc(L.composicion) + '</span>';
      }
      var subTxt = L.sku ? 'SKU ' + esc(L.sku) : esc(L.seccion || 'Lista con acuerdo');
      var tieneCanje = Number(L.plan_canje) > 0;
      var qCanje = tieneCanje ? qty(L.canjeClave) : 0;
      var seleccionado = q > 0 || qCanje > 0;
      var benNormal = L.beneficio_producto || null;
      var benCanje = L.beneficio_canje || null;
      var ben = benNormal || benCanje;
      var mismoBeneficio = benNormal && benCanje && benNormal.porcentaje === benCanje.porcentaje;
      var promoBadge = ben
        ? '<small class="lp-product-promo">⚡ CYBER · ' + (mismoBeneficio ? '' : (benCanje && !benNormal ? 'CANJE ' : 'NORMAL ')) + ben.porcentaje + '% OFF</small>'
        : '';
      // Costos de la columna real de la cuenta; nunca se usa DJ_RI por defecto.
      var costoCuenta = costosParaCuenta(L);
      var costoNormal = costoCuenta.normal;
      var costoCanje = costoCuenta.canje;
      var lpmTxt = '';
      var clsItem = 'lp-item' + (lpmTxt ? ' lp-item-con-costo' : '') + (tieneCanje ? ' lp-item-has-canje' : '') + (tieneCanje && !L.foto ? ' lp-item-no-photo' : '') + (seleccionado ? ' lp-item-selected' : '') + ((L.grupo === 'packs' || L.grupo === 'ingreso') ? ' lp-item-is-pack' : '');
      html += '<div class="' + clsItem + '" data-sku="' + esc(L.clave) + '">' +
        fotoHtml +
        '<div class="lp-item-txt"><b>' + esc(L.nombre) + '</b><span>' + subTxt + '</span>' + (necesitaCotejoPrecio(L) ? '<small style="color:#a34405">⚠ Precio sin verificar en PDF: confirmar con PSA</small>' : '') + (CAT && CAT.cotejo_pdf && tieneCanje && !L.canje_verificado_pdf ? '<small style="color:#a34405">⚠ Precio de canje sin verificar: confirmar con PSA</small>' : '') + promoBadge + descHtml +
          (tieneCanje ? '' : (benNormal ? '<em><s>' + money(L.precio_original) + '</s> ' + money(L.precio) + '</em>' : '<em>' + money(L.precio) + '</em>')) + '</div>';
      if (tieneCanje) {
        html += '<div class="lp-price-options">' +
          '<div class="lp-price-col"><button type="button" class="lp-price-choice lp-price-choice-canje' + (benCanje ? ' has-product-promo' : '') + (qCanje ? ' is-in-cart' : '') + '" data-act="mas" data-price-sku="' + esc(L.canjeClave) + '" aria-label="Agregar a precio de canje' + (benCanje ? ' con ' + benCanje.porcentaje + ' por ciento de descuento' : '') + '">' +
            '<span class="lp-price-choice-label">Precio de canje' + (benCanje ? ' · −' + benCanje.porcentaje + '%' : '') + '</span>' +
            (benCanje ? '<s>' + money(L.plan_canje_original) + '</s>' : '') + '<strong>' + money(L.plan_canje) + '</strong>' +
            '<small class="lp-price-choice-count">' + (qCanje ? '✓ Elegido · ' + qCanje : 'Tocar para agregar') + '</small>' +
          '</button>' + (costoCanje ? '<small class="lp-costo-inline">Costo canje<br><strong>' + money(costoCanje) + '</strong></small>' : '<small class="lp-costo-inline">Costo canje no disponible</small>') + '</div>' +
          '<div class="lp-price-col"><button type="button" class="lp-price-choice' + (benNormal ? ' has-product-promo' : '') + (q ? ' is-in-cart' : '') + '" data-act="mas" data-price-sku="' + esc(L.clave) + '" aria-label="Agregar a precio normal' + (benNormal ? ' con ' + benNormal.porcentaje + ' por ciento de descuento' : '') + '">' +
            '<span class="lp-price-choice-label">Precio normal' + (benNormal ? ' · −' + benNormal.porcentaje + '%' : '') + '</span>' +
            (benNormal ? '<s>' + money(L.precio_original) + '</s>' : '') + '<strong>' + money(L.precio) + '</strong>' +
            '<small class="lp-price-choice-count">' + (q ? '✓ Elegido · ' + q : 'Tocar para agregar') + '</small>' +
          '</button>' + (costoNormal ? '<small class="lp-costo-inline">Tu costo<br><strong>' + money(costoNormal) + '</strong></small>' : '<small class="lp-costo-inline">Costo no disponible</small>') + '</div>' +
        '</div>';
      } else {
        html += '<div class="lp-price-col"><div class="lp-qty">' +
          (q ? '<button type="button" class="ghost" data-act="menos" aria-label="Quitar">−</button><i>' + q + '</i>' : '') +
          '<button type="button" data-act="mas" aria-label="Agregar">+</button>' +
        '</div>' + (costoNormal ? '<small class="lp-costo-inline">Tu costo<br><strong>' + money(costoNormal) + '</strong></small>' : '<small class="lp-costo-inline">Costo no disponible</small>') + '</div>';
      }
      html += lpmTxt + '</div>';
    });
    host.innerHTML = html;
  }

  // Sonidos de interfaz para lista de precios (Web Audio API nativa)
  function sonarGotita() {
    try {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!window._lpAudioCtx) window._lpAudioCtx = new AudioCtx();
      var ctx = window._lpAudioCtx;
      if (ctx.state === "suspended") ctx.resume();

      var t0 = ctx.currentTime;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(650, t0);
      osc.frequency.exponentialRampToValueAtTime(1450, t0 + 0.08);

      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(0.18, t0 + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t0);
      osc.stop(t0 + 0.15);
    } catch (e) {}
  }

  function sonarQuitar() {
    try {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!window._lpAudioCtx) window._lpAudioCtx = new AudioCtx();
      var ctx = window._lpAudioCtx;
      if (ctx.state === "suspended") ctx.resume();

      var t0 = ctx.currentTime;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();

      // Clic seco y orgánico tipo woodblock sutil
      osc.type = "sine";
      osc.frequency.setValueAtTime(440, t0);
      osc.frequency.exponentialRampToValueAtTime(210, t0 + 0.045);

      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(0.12, t0 + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.05);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t0);
      osc.stop(t0 + 0.055);
    } catch (e) {}
  }

  function sonarVaciar() {
    try {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!window._lpAudioCtx) window._lpAudioCtx = new AudioCtx();
      var ctx = window._lpAudioCtx;
      if (ctx.state === "suspended") ctx.resume();

      var t0 = ctx.currentTime;
      var dur = 0.28;

      // Generar ráfaga de crujido de papel (Paper Crumple & Toss) usando buffer de ruido
      var bufferSize = Math.floor(ctx.sampleRate * dur);
      var noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      var output = noiseBuffer.getChannelData(0);
      for (var i = 0; i < bufferSize; i++) {
        // Ruido con picos esporádicos característicos de crujido de papel
        var r = Math.random() * 2 - 1;
        output[i] = r * (Math.random() > 0.6 ? 1.0 : 0.35);
      }

      var whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;

      // Filtro pasa-banda centrado en frecuencias de papel arrugándose (800Hz - 2200Hz)
      var filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1400, t0);
      filter.frequency.linearRampToValueAtTime(750, t0 + dur);
      filter.Q.setValueAtTime(1.8, t0);

      // Envolvente de volumen: crujido inicial al arrugar y desvanecimiento al caer
      var gain = ctx.createGain();
      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(0.19, t0 + 0.02);
      gain.gain.setValueAtTime(0.15, t0 + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      whiteNoise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      whiteNoise.start(t0);
      whiteNoise.stop(t0 + dur);
    } catch (e) {}
  }

  var _prevFabCount = 0;
  var _lpFabFeedback = '';
  var _lpFabFeedbackTimer = 0;
  var _lpReceiveTimer = 0;

  function nombreCortoFab(p) {
    var nombre = sinMarca((p && p.nombre) || 'Producto')
      .replace(/\s*\(PLAN CANJE\)\s*/i, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (nombre.length > 34) nombre = nombre.slice(0, 32).trim() + '…';
    return nombre || 'Producto';
  }

  function limpiarFeedbackFab() {
    _lpFabFeedback = '';
    if (_lpFabFeedbackTimer) clearTimeout(_lpFabFeedbackTimer);
    _lpFabFeedbackTimer = 0;
  }

  function mostrarAgregadoFab(p) {
    _lpFabFeedback = '✓ ' + nombreCortoFab(p) + ' agregado';
    if (_lpFabFeedbackTimer) clearTimeout(_lpFabFeedbackTimer);
    _lpFabFeedbackTimer = setTimeout(function () {
      _lpFabFeedback = '';
      _lpFabFeedbackTimer = 0;
      pintarFab();
    }, 1900);
  }

  function carritoFabSvg() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M3 4h2.2l2.1 9.1a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 1.9-1.4L21 7H6.1"/>' +
      '<path d="M9.2 18.6h.01M17.6 18.6h.01"/>' +
      '<circle cx="9.2" cy="18.6" r="1.25"/><circle cx="17.6" cy="18.6" r="1.25"/>' +
      '</svg>';
  }

  function marcarRecepcionFab(fab) {
    if (!fab) return;
    fab.classList.remove('is-receiving');
    void fab.offsetWidth;
    fab.classList.add('is-receiving');
    if (_lpReceiveTimer) clearTimeout(_lpReceiveTimer);
    _lpReceiveTimer = setTimeout(function () {
      fab.classList.remove('is-receiving');
      _lpReceiveTimer = 0;
    }, 760);
  }

  function animarProductoAlFab(p, origen) {
    var fab = $('lpFab');
    if (!fab || fab.hidden || !fab.classList.contains('on')) return;
    var destino = fab.querySelector('.lp-tray-open');
    if (!destino) return;
    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    } catch (e) {}
    marcarRecepcionFab(fab);
    if (!origen || !origen.getBoundingClientRect) return;
    var rect = origen.getBoundingClientRect();
    if (!rect || rect.width < 2 || rect.height < 2) return;

    var lado = Math.max(44, Math.min(60, Math.max(rect.width, rect.height)));
    var inicioX = rect.left + (rect.width - lado) / 2;
    var inicioY = rect.top + (rect.height - lado) / 2;
    // offsetLeft/offsetTop no incluyen la animación de entrada de la bandeja:
    // el producto siempre termina en la posición final del carrito.
    var destinoX = fab.offsetLeft - fab.offsetWidth / 2 + destino.offsetLeft + destino.offsetWidth / 2;
    var destinoY = fab.offsetTop + destino.offsetTop + destino.offsetHeight / 2;
    var dx = destinoX - (inicioX + lado / 2);
    var dy = destinoY - (inicioY + lado / 2);

    var fly = document.createElement('span');
    fly.className = 'lp-fly-product';
    fly.setAttribute('aria-hidden', 'true');
    fly.style.left = inicioX + 'px';
    fly.style.top = inicioY + 'px';
    fly.style.width = lado + 'px';
    fly.style.height = lado + 'px';
    var fallback = document.createElement('span');
    fallback.textContent = nombreCortoFab(p).charAt(0).toUpperCase() || 'P';
    fly.appendChild(fallback);
    if (p && p.foto) {
      var img = document.createElement('img');
      img.alt = '';
      img.src = p.foto;
      img.onerror = function () { try { img.remove(); } catch (e) {} };
      fly.appendChild(img);
    }
    document.body.appendChild(fly);

    var terminar = function () { try { fly.remove(); } catch (e) {} };
    if (typeof fly.animate === 'function') {
      var vuelo = fly.animate([
        { transform:'translate3d(0,0,0) scale(1) rotate(0deg)', opacity:1, offset:0 },
        { transform:'translate3d(' + (dx * .58) + 'px,' + (dy * .58 - 72) + 'px,0) scale(.82) rotate(-10deg)', opacity:1, offset:.56 },
        { transform:'translate3d(' + dx + 'px,' + dy + 'px,0) scale(.16) rotate(12deg)', opacity:.12, offset:1 }
      ], { duration:760, easing:'cubic-bezier(.2,.82,.22,1)', fill:'forwards' });
      vuelo.onfinish = terminar;
      vuelo.oncancel = terminar;
    } else {
      fly.style.transition = 'transform .76s cubic-bezier(.2,.82,.22,1),opacity .76s ease';
      requestAnimationFrame(function () {
        fly.style.transform = 'translate3d(' + dx + 'px,' + dy + 'px,0) scale(.16) rotate(12deg)';
        fly.style.opacity = '.12';
      });
      setTimeout(terminar, 820);
    }
  }

  function fotosFab(r) {
    var lineas = (r && r.lineas) ? r.lineas.slice(-3).reverse() : [];
    var html = lineas.map(function (ln) {
      var p = ln.p || {};
      var nombre = sinMarca(p.nombre || 'Producto') || 'Producto';
      var letra = esc(nombre.charAt(0).toUpperCase() || 'P');
      var foto = p.foto ? '<img src="' + esc(p.foto) + '" alt="" onerror="this.remove()">' : '';
      return '<span class="lp-tray-face" title="' + esc(nombre) + '">' + letra + foto + '</span>';
    }).join('');
    var extra = Math.max(0, ((r && r.lineas) ? r.lineas.length : 0) - lineas.length);
    if (extra) html += '<span class="lp-tray-face lp-tray-extra">+' + extra + '</span>';
    return html;
  }

  function pintarFab() {
    var fab = $('lpFab');
    if (!fab) return;
    var r = resumen();
    if (!r.n) {
      fab.classList.remove('on', 'anim-enter', 'anim-bump', 'is-feedback', 'is-receiving');
      fab.hidden = true;
      _prevFabCount = 0;
      if (_lpReceiveTimer) clearTimeout(_lpReceiveTimer);
      _lpReceiveTimer = 0;
      limpiarFeedbackFab();
      return;
    }
    var eraOculto = fab.hidden || !fab.classList.contains('on');
    var productosTxt = r.n === 1 ? '1 producto' : (r.n + ' productos');
    var titulo = _lpFabFeedback || ('Tu presupuesto · ' + productosTxt);
    fab.hidden = false;
    fab.classList.add('on');
    fab.classList.toggle('is-feedback', !!_lpFabFeedback);
    fab.setAttribute('aria-label', 'Ver presupuesto: ' + productosTxt + ', total ' + money(r.tot));
    fab.innerHTML = '<span class="lp-tray-info">' +
      '<span class="lp-tray-title"><span class="lp-fab-badge">' + r.n + '</span><span class="lp-tray-title-text">' + esc(titulo) + '</span></span>' +
      '<span class="lp-tray-meta"><span class="lp-tray-faces" aria-hidden="true">' + fotosFab(r) + '</span><strong class="lp-fab-tot">' + money(r.tot) + '</strong></span>' +
      '</span><span class="lp-tray-open" aria-hidden="true">' + carritoFabSvg() + '</span>';

    // La bandeja sube al aparecer y confirma cada cambio con un rebote breve.
    if (eraOculto) {
      fab.classList.remove('anim-bump');
      fab.classList.remove('anim-enter');
      void fab.offsetWidth;
      fab.classList.add('anim-enter');
      sonarGotita();
    } else if (r.n !== _prevFabCount) {
      fab.classList.remove('anim-bump');
      void fab.offsetWidth;
      fab.classList.add('anim-bump');
      if (r.n > _prevFabCount) sonarGotita();
    }
    _prevFabCount = r.n;

    if (!fab._lpBound) {
      fab._lpBound = true;
      fab.onclick = abrirSheet;
    }
  }


  function pagoGet() {
    try { return JSON.parse(localStorage.getItem(LS_PAGO) || '{}') || {}; } catch (e) { return {}; }
  }
  function pagoSet(cuotas, banco) {
    try { localStorage.setItem(LS_PAGO, JSON.stringify({ cuotas: cuotas, banco: banco || '' })); } catch (e) {}
  }
  function planVigente(banco) {
    if (!banco) return false;
    var hoy = fechaArgentinaISO();
    return (!banco.desde || hoy >= banco.desde) && (!banco.hasta || hoy <= banco.hasta);
  }
  function bancosVigentes() {
    return (PLANES.bancos || []).filter(planVigente);
  }
  function pagoActual() {
    var g = pagoGet();
    var banco = g.banco || '';
    var bancos = bancosVigentes();
    var b = null;
    for (var i = 0; i < bancos.length; i++) if (bancos[i].id === banco) b = bancos[i];
    if (!b) {
      if (banco) pagoSet(1, '');
      return { cuotas: 1, banco: null };
    }
    var c = Number(g.cuotas) || 1;
    if (b.cuotas && b.cuotas.indexOf(c) < 0) c = b.cuotas[b.cuotas.length - 1] || 1;
    return { cuotas: c, banco: b };
  }
  function opsCuotas(banco) {
    if (banco && banco.cuotas && banco.cuotas.length) return banco.cuotas.slice();
    return (PLANES.cuotas && PLANES.cuotas.length) ? PLANES.cuotas.slice() : [3, 6, 9, 12, 15, 18];
  }

  function markOverflow(el) {
    if (!el) return;
    var wrap = el.parentElement;
    if (!wrap || !wrap.classList.contains('lp-chips-wrap')) return;
    var more = el.scrollWidth > el.clientWidth + 6;
    var end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 8;
    wrap.classList.toggle('lp-more', more && !end);
  }
  function hintChips(el) {
    if (!el || el._lpHint) return;
    var max = el.scrollWidth - el.clientWidth;
    if (max < 20) { markOverflow(el); return; }
    el._lpHint = true;
    var t0 = 0;
    function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
    function frame(now) {
      if (!t0) t0 = now;
      var p = (now - t0) / 1900;
      if (p >= 1) {
        el.scrollLeft = 0;
        el._lpHint = false;
        markOverflow(el);
        return;
      }
      var u = p < 0.55 ? ease(p / 0.55) : ease((1 - p) / 0.45);
      el.scrollLeft = max * 0.72 * u;
      markOverflow(el);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  function visualPago(id, nombre) {
    id = String(id || '').toLowerCase();
    nombre = String(nombre || 'Tarjeta');
    if (!id) return { clase: 'cash', sigla: '$' };
    if (id.indexOf('cuota-simple') >= 0) return { clase: 'simple', sigla: 'CS' };
    if (id.indexOf('naranja') >= 0) return { clase: 'naranja', sigla: 'N×' };
    if (id.indexOf('galicia') >= 0) return { clase: 'galicia', sigla: 'G' };
    if (id.indexOf('bbva') >= 0) return { clase: 'bbva', sigla: 'BBVA' };
    var palabras = nombre.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 ]/g, ' ').trim().split(/\s+/);
    var sigla = palabras.slice(0, 2).map(function (p) { return p.charAt(0); }).join('').toUpperCase() || 'TC';
    // Los tonos decorativos son estables por entidad y facilitan ubicar cada
    // tarjeta de un vistazo; nombre y sigla siguen siendo la identificación.
    var hash = 0;
    for (var i = 0; i < id.length; i++) hash = ((hash << 5) - hash + id.charCodeAt(i)) | 0;
    return { clase: 'tone-' + Math.abs(hash % 8), sigla: sigla };
  }
  function htmlOpcionPago(id, nombre, activo) {
    var v = visualPago(id, nombre);
    return '<button type="button" class="lp-pay-option' + (activo ? ' on' : '') + '" data-banco="' + esc(id || '') + '">' +
      '<span class="lp-pay-art ' + v.clase + '" aria-hidden="true">' + (v.clase === 'cash' ? '' : '<i></i>') + '<em>' + esc(v.sigla) + '</em></span>' +
      '<b>' + esc(nombre) + '</b></button>';
  }
  function pintarTotalPresupuesto(r) {
    var host = $('lpSheetTot');
    if (!host) return;
    r = r || resumen();
    if (!r.n) { host.innerHTML = ''; return; }
    var pago = pagoActual();
    var nombrePago = pago.banco ? pago.banco.nombre : 'Contado';
    var cuotasPago = pago.banco ? (pago.cuotas + ' cuotas') : 'Pago único';
    host.innerHTML = '<div class="lp-total-label">TOTAL DEL PRESUPUESTO</div>' +
      '<strong class="lp-total-num">' + money(r.tot) + '</strong>' +
      '<div class="lp-total-meta"><span>' + esc(nombrePago) + '</span><span>' + esc(cuotasPago) + '</span><span>' + r.n + (r.n === 1 ? ' producto' : ' productos') + '</span></div>';
  }
  function pintarPago() {
    var hostC = $('lpCuotas'), hostB = $('lpBancos');
    var lab = $('lpCuotasLab'), wrapC = $('lpCuotasWrap'), info = $('lpPlanInfo');
    if (!hostB) return;
    var g = pagoGet();
    // La fecha de cada entidad manda: una opción todavía presente en el JSON
    // deja de mostrarse automáticamente al terminar su vigencia.
    var bancos = bancosVigentes();
    var alertaPlanes = $('lpPlanAlerta');
    if (alertaPlanes) {
      alertaPlanes.hidden = bancos.length > 0;
      alertaPlanes.textContent = bancos.length ? '' : 'No hay financiación vigente verificada disponible en APPI. Consultá las promociones oficiales de PSA antes de ofrecer cuotas. Podés presupuestar al contado.';
    }
    var bancoId = g.banco || '';
    var bAct = null;
    for (var i = 0; i < bancos.length; i++) if (bancos[i].id === bancoId) bAct = bancos[i];
    var cAct = Number(g.cuotas) || 1;
    if (!bAct) {
      cAct = 1;
      if (bancoId) {
        pagoSet(1, '');
        bancoId = '';
      }
    } else if (bAct.cuotas && bAct.cuotas.indexOf(cAct) < 0) {
      cAct = bAct.cuotas[bAct.cuotas.length - 1] || 1;
      pagoSet(cAct, bancoId);
    }
    hostB.innerHTML = '<div class="lp-chips-in">' +
      htmlOpcionPago('', 'Contado', !bAct) +
      bancos.map(function (b) {
        return htmlOpcionPago(b.id, b.nombre, bancoId === b.id);
      }).join('') + '</div>';
    if (lab) lab.hidden = !bAct;
    if (wrapC) wrapC.hidden = !bAct;
    if (info) {
      info.hidden = !bAct;
      if (!bAct) info.innerHTML = '';
      else {
        var detallePlan = [];
        if (bAct.tarjetas) detallePlan.push(bAct.tarjetas);
        if (bAct.canal) detallePlan.push(bAct.canal);
        if (bAct.vigencia) detallePlan.push('Vigencia: ' + bAct.vigencia);
        info.innerHTML = '<b>' + esc(bAct.beneficio || 'Cuotas sin interés según promoción vigente') + '</b>' +
          (detallePlan.length ? '<span>' + detallePlan.map(esc).join(' · ') + '</span>' : '') +
          (bAct.condiciones ? '<small><em>Importante:</em> ' + esc(bAct.condiciones) + '</small>' : '') +
          (bAct.advertencia ? '<strong class="lp-plan-alerta" style="display:block">' + esc(bAct.advertencia) + ' <a target="_blank" rel="noopener noreferrer" href="' + esc(bAct.fuente_legal || PLANES.fuente_legal || '') + '">Legales PSA</a> · <a target="_blank" rel="noopener noreferrer" href="' + esc(bAct.fuente_imagen || PLANES.fuente || '') + '">Pieza PSA</a></strong>' : '');
      }
    }
    var hostM = $('lpMediosLpm');
    if (hostM) {
      var mp = (MEDIOS_LPM && MEDIOS_LPM.bancos) || [];
      hostM.innerHTML = '<h4>Medios de pago · Lista PSA</h4><p class="lp-medios-nota">Lista leída: ' + esc(String((MEDIOS_LPM && MEDIOS_LPM.actualizado) || 'sin fecha')) + '. Este origen no publica fechas de vigencia. Las tarjetas son representaciones visuales; confirmá con PSA cuotas, interés y condiciones antes de ofrecer.</p>' +
        (mp.length ? '<div class="lp-medios-grid">' + mp.map(function(m){ return '<div class="lp-medio-card"><span aria-hidden="true">▰</span><b>' + esc(m.nombre || '') + '</b><small>' + esc(m.tipo === 'debit_card' ? 'Débito' : m.tipo === 'credit_card' ? 'Crédito' : 'Medio de pago') + '</small></div>'; }).join('') + '</div>' : '<p class="lp-medios-nota">No hay medios de pago disponibles. Consultá la Lista PSA.</p>');
    }
    var cotejoHost=$('lpInfoCotejo');
    if (cotejoHost) cotejoHost.innerHTML = CAT && CAT.cotejo_pdf ? '<p class="lp-medios-nota">Precios: PDF oficial consultado ' + esc(CAT.cotejo_pdf.fecha) + ' · ' + esc(CAT.cotejo_pdf.verificados) + ' precios individuales cotejados. Los productos sin verificar, packs y opciones de ingreso requieren confirmación con PSA. Si la fecha no es reciente, confirmá todos los precios.</p>' : '';
    if (hostC) {
      if (!bAct) hostC.innerHTML = '';
      else {
        var ops = (bAct.cuotas && bAct.cuotas.length) ? bAct.cuotas : (PLANES.cuotas || [3, 6, 9, 12, 15, 18]);
        hostC.innerHTML = '<div class="lp-chips-in lp-cuotas-in">' + ops.map(function (n) {
          return '<button type="button" class="lp-chip' + (cAct === n ? ' on' : '') + '" data-cuotas="' + n + '">' + n + ' cuotas</button>';
        }).join('') + '</div>';
      }
    }
    markOverflow(hostB);
    markOverflow(hostC);
    if (hostB && !hostB._lpBound) {
      hostB._lpBound = true;
      hostB.onclick = function (e) {
        var b = e.target.closest('[data-banco]');
        if (!b) return;
        var id = b.getAttribute('data-banco') || '';
        if (!id) { pagoSet(1, ''); pintarPago(); pintarTotalPresupuesto(); pintarGanancia(); return; }
        var lista = bancosVigentes();
        var ent = null;
        for (var i = 0; i < lista.length; i++) if (lista[i].id === id) ent = lista[i];
        var ops = (ent && ent.cuotas && ent.cuotas.length) ? ent.cuotas : (PLANES.cuotas || [3, 6, 9, 12]);
        var cur = Number(pagoGet().cuotas) || 0;
        var c = ops.indexOf(cur) >= 0 ? cur : ops[ops.length - 1];
        pagoSet(c, id);
        pintarPago();
        pintarTotalPresupuesto();
        pintarGanancia();
        hintChips($('lpCuotas'));
      };
      hostB.addEventListener('scroll', function () { markOverflow(hostB); }, { passive: true });
    }
    if (hostC && !hostC._lpBound) {
      hostC._lpBound = true;
      hostC.onclick = function (e) {
        var b = e.target.closest('[data-cuotas]');
        if (!b) return;
        var n = Number(b.getAttribute('data-cuotas')) || 1;
        var cur = pagoGet();
        pagoSet(n, cur.banco || '');
        pintarPago();
        pintarTotalPresupuesto();
        pintarGanancia();
      };
      hostC.addEventListener('scroll', function () { markOverflow(hostC); }, { passive: true });
    }
  }

  function botGet() {
    try { return JSON.parse(localStorage.getItem(LS_BOT) || '{}') || {}; } catch (e) { return {}; }
  }
  function botSet(litro) {
    try { localStorage.setItem(LS_BOT, JSON.stringify({ litro: litro })); } catch (e) {}
  }
  function vidaDe(p) {
    var n = String((p && p.nombre) || '').toUpperCase();
    if (!n) return null;
    for (var i = 0; i < VIDA.length; i++) {
      for (var j = 0; j < VIDA[i].k.length; j++) {
        if (n.indexOf(VIDA[i].k[j]) >= 0) return VIDA[i];
      }
    }
    return null;
  }
  function videoDe(p) {
    // El catálogo manda: si trae el campo video (aunque sea '' = sin video
    // oficial, como la Válvula By Pass de la C3), se respeta tal cual.
    // Los pares de abajo son solo un espejo de emergencia para filas viejas
    // que no tengan el campo.
    if (p && p.video !== undefined && p.video !== null) return String(p.video);
    var n = String((p && p.nombre) || '').toUpperCase();
    var pares = [
      // Espejo del catálogo (scripts/actualizar-precios-psa.py): videos
      // oficiales del canal de PSA. Sin match no se inventa un video: la
      // ficha queda sin botón "Ver video" antes que mostrar otro producto.
      ['SENIOR4', 'https://www.youtube.com/watch?v=ZGPO3UHxzE0'],
      ['SENIOR 4', 'https://www.youtube.com/watch?v=ZGPO3UHxzE0'],
      ['SENIK', 'https://www.youtube.com/watch?v=ucPCBNzhCMk'],
      ['S-1000', 'https://www.youtube.com/watch?v=BS7UWVGkyXY'],
      ['S·1000', 'https://www.youtube.com/watch?v=BS7UWVGkyXY'],
      ['S•1000', 'https://www.youtube.com/watch?v=BS7UWVGkyXY'],
      ['QUANTUM', 'https://www.youtube.com/watch?v=HfTdeEr2V6E'],
      ['VERO', 'https://www.youtube.com/watch?v=EEXBGZNXAYg'],
      ['MINI', 'https://www.youtube.com/watch?v=kRXtseGEA8M'],
      ['RINNOVA', 'https://www.youtube.com/watch?v=tQV4c9p9TBQ'],
      ['DUCHA II', 'https://www.youtube.com/watch?v=wII81hqX9MU'],
      ['DUCHA', 'https://www.youtube.com/watch?v=tQV4c9p9TBQ'],
      ['IONTRIX 2', 'https://www.youtube.com/watch?v=kgeNCoHLCL0'],
      ['IONTRIX2', 'https://www.youtube.com/watch?v=kgeNCoHLCL0'],
      ['IONTRIX', 'https://www.youtube.com/watch?v=LUyjCSVjF_c'],
      ['BICO', 'https://www.youtube.com/watch?v=2qL60kBDUlU'],
      ['GRIFER', 'https://www.youtube.com/watch?v=2qL60kBDUlU'],
      ['BY PASS', 'https://www.youtube.com/watch?v=2qL60kBDUlU'],
      ['BURBY', 'https://www.youtube.com/watch?v=f8Jb7wtu0tw'],
      ['SODA', 'https://www.youtube.com/watch?v=f8Jb7wtu0tw'],
      ['GASIFICADOR', 'https://www.youtube.com/watch?v=f8Jb7wtu0tw'],
      ['TÉRMICA', 'https://www.youtube.com/watch?v=lMJQB3PGIeI'],
      ['TERMICA', 'https://www.youtube.com/watch?v=lMJQB3PGIeI'],
      ['NEO', 'https://www.youtube.com/watch?v=s566uSsra_w'],
      ['VIDRIO', 'https://www.youtube.com/watch?v=UOTr9jI26Og'],
      ['MATE', 'https://www.youtube.com/watch?v=gg_xh3VwuUI'],
      ['TERMO', 'https://www.youtube.com/watch?v=gg_xh3VwuUI'],
      ['SENIOR', 'https://www.youtube.com/watch?v=__ISvWioYow'],
      ['AIRE', 'https://www.youtube.com/watch?v=VV3CgvUgD78'],
      ['ROPOT', 'https://www.youtube.com/watch?v=yh4dwgb21Xc'],
      ['OSMOSIS', 'https://www.youtube.com/watch?v=yh4dwgb21Xc'],
      ['ÓSMOSIS', 'https://www.youtube.com/watch?v=yh4dwgb21Xc'],
      ['MEMBRANA', 'https://www.youtube.com/watch?v=yh4dwgb21Xc'],
      ['BACTERIO', 'https://www.youtube.com/watch?v=kz31j16L_cQ']
    ];
    for (var i = 0; i < pares.length; i++) {
      if (n.indexOf(pares[i][0]) >= 0) return pares[i][1];
    }
    return '';
  }
  function trataDe(p) {
    var n = String((p && p.nombre) || '').toUpperCase();
    if (!n) return [];
    // Poli 2 (cañerías) vs ducha con poli
    if (/POLI\s*2|POLI2/.test(n) && n.indexOf('DUCHA') < 0 && n.indexOf('RINNOVA') < 0) return ['dureza'];
    for (var i = 0; i < TRATA_EQ.length; i++) {
      for (var j = 0; j < TRATA_EQ[i].k.length; j++) {
        if (n.indexOf(TRATA_EQ[i].k[j]) >= 0) return TRATA_EQ[i].keys.slice();
      }
    }
    // Default si es de agua
    if (p.grupo === 'equipos') return ['cloro', 'thm'];
    return [];
  }
  function comparativaIdDe(p) {
    var sku = String((p && p.sku) || '').trim();
    return CMP_OFICIAL_SKU[sku] || '';
  }
  function botFmt(n, d) {
    return Number(n).toLocaleString('es-AR', { maximumFractionDigits: d || 0, minimumFractionDigits: 0 });
  }
  function botEquivArea(m2) {
    if (m2 < 2) return 'como una mesa de café';
    if (m2 < 10) return 'como una habitación chica';
    if (m2 < 16) return 'como una plaza de estacionamiento';
    if (m2 < 50) return 'como un living comedor';
    if (m2 < 261) return 'como un departamento de ' + Math.round(m2) + ' m²';
    return 'como ' + botFmt(m2 / 261, 1) + ' canchas de tenis';
  }
  function money2(n) {
    return '$' + Number(n).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function celAnio(n) {
    return n > 0 ? money(n) : '—';
  }
  function costosAnios(precio, meses, qty) {
    var y = [0, 0, 0];
    var life = ((meses > 0 ? meses : 36) / 12);
    var t = 0, g = 0;
    while (t < 2.999 && g++ < 24) {
      y[Math.min(2, Math.floor(t))] += precio * qty;
      t += life;
    }
    return y;
  }
  function cmpDe(p, qty) {
    qty = qty || 1;
    var litroEnv = Math.max(1, Number(botGet().litro) || ENV_L);
    var v = vidaDe(p);
    if (!v || !v.litros || !v.purif) return null;
    var nomU = String((p && p.nombre) || '').toUpperCase();
    if (/RINNOVA|DUCHA|BURBY|SODA|STOPPER|POLI\s*2|AIRE|IONTRIX/.test(nomU)) return null;
    if (p && p.grupo && p.grupo !== 'equipos') return null;
    var unit = Number(p.precio) || 0;
    var yEq = costosAnios(unit, v.meses || 0, qty);
    var totEq = yEq[0] + yEq[1] + yEq[2];
    var litros3 = qty * v.litros * (36 / (v.meses || 36));
    var litroEq = litros3 > 0 ? totEq / litros3 : 0;
    var kg3 = litros3 * ENV_G / 1000;
    var tit = sinMarca(p.nombre) || p.nombre || '';
    if (v.kit) tit += ' + Kit posventa';
    var compra = unit * qty;
    function mesesPago(lDia) {
      var mesEnv = lDia * (365 / 12) * litroEnv;
      return mesEnv > 0 ? compra / mesEnv : 0;
    }
    var filas = ENV_ESC.map(function (esc) {
      var anual = esc.l * 365 * litroEnv;
      var tot = anual * 3;
      return { esc: esc, anual: anual, tot: tot, ahorro: Math.max(0, tot - totEq), meses: mesesPago(esc.l) };
    });
    var botDia = 2;
    var botAnioN = botDia * 365;
    var kgBot = botAnioN * BOT_G / 1000;
    var m2 = botAnioN * BOT_M2;
    var dia4 = 4 * litroEnv;
    return {
      litroEnv: litroEnv, yEq: yEq, totEq: totEq, litroEq: litroEq,
      kgY: kg3 / 3, kg3: kg3, tit: tit, filas: filas, litros3: litros3,
      compra: compra, meses: v.meses || 0, m4: mesesPago(4),
      dia4: dia4, mes4: dia4 * 30, anio4: 4 * 365 * litroEnv, tres4: 4 * 365 * litroEnv * 3,
      kgBot: kgBot, m2: m2, petro: kgBot * BOT_PETROLEO, area: botEquivArea(m2), aniosBot: BOT_ANIOS
    };
  }
  function txtMeses(n) {
    if (!n || n <= 0) return '';
    var m = Math.ceil(n);
    if (m <= 1) return '1 mes';
    if (m < 24) return m + ' meses';
    var a = Math.round(n / 12);
    return a <= 1 ? '1 año' : (a + ' años');
  }
  function htmlCmp(c) {
    if (!c) return '';
    var filas = c.filas.map(function (f) {
      return '<tr><td><b>' + esc(f.esc.t) + '</b><small>' + esc(f.esc.s) + '</small></td>' +
        '<td>' + money(f.anual) + '</td><td>' + money(f.anual) + '</td><td>' + money(f.anual) + '</td>' +
        '<td>' + money(f.tot) + '</td><td class="lp-aho">' + money(f.ahorro) + '</td></tr>';
    }).join('');
    var pay = c.m4 > 0
      ? ('Se paga solo en <b>' + esc(txtMeses(c.m4)) + '</b>. Lo que un hogar de 4 litros diarios gasta en agua envasada cubre el equipo; después el litro sale ' + money2(c.litroEq) + ' en vez de ' + money(c.litroEnv) + '.')
      : ('Cada litro del equipo sale ' + money2(c.litroEq) + ' contra ' + money(c.litroEnv) + ' el litro envasado.');
    var plast =
      '<div class="lp-eco-bolsa">Hogar de 4 L/día: <b>' + money(c.dia4) + ' por día</b> · ' + money(c.mes4) + ' al mes · ' + money(c.anio4) + ' al año · ' + money(c.tres4) + ' en 3 años. Con el equipo, esa plata vuelve al bolsillo.</div>' +
      '<div class="lp-eco-grid">' +
        '<div class="lp-eco-item"><b>' + botFmt(c.kgBot, 1) + ' kg</b><small>de plástico por año (2 botellas de 2 L/día)</small></div>' +
        '<div class="lp-eco-item"><b>' + botFmt(c.m2, 1) + ' m²</b><small>si las tirás al piso · ' + esc(c.area) + '</small></div>' +
        '<div class="lp-eco-item"><b>' + botFmt(c.petro, 0) + ' L</b><small>de petróleo para fabricar ese plástico</small></div>' +
        '<div class="lp-eco-item"><b>' + c.aniosBot + ' años</b><small>tarda cada botella en descomponerse</small></div>' +
      '</div>' +
      (c.kg3 > 0 ? ('<p class="lp-cmp-plst">Si se usa el rendimiento del equipo: <b>' + botFmt(c.kg3, 0) + ' kg</b> menos de plástico en 3 años.</p>') : '');
    return '<div class="lp-cmp">' +
      '<div class="lp-cmp-h">Comparativa de costos</div>' +
      '<p class="lp-cmp-pay">' + pay + '</p>' +
      '<p class="lp-cmp-sub"><b>' + esc(c.tit) + '</b> vs. agua envasada</p>' +
      '<div class="lp-cmp-scroll"><table class="lp-cmp-tb"><thead><tr><th></th><th>1er año</th><th>2do año</th><th>3er año</th><th>Gasto total</th><th>Ahorro</th></tr></thead><tbody>' +
        '<tr class="lp-cmp-eq"><td><b>' + esc(c.tit) + '</b>' + (c.litroEq ? '<small>Costo litro ' + money2(c.litroEq) + '</small>' : '') + '</td>' +
          '<td>' + celAnio(c.yEq[0]) + '</td><td>' + celAnio(c.yEq[1]) + '</td><td>' + celAnio(c.yEq[2]) + '</td>' +
          '<td>' + money(c.totEq) + '</td><td></td></tr>' +
        '<tr class="lp-cmp-ag"><td colspan="6">agua envasada</td></tr>' +
        filas +
      '</tbody></table></div>' + plast + '</div>';
  }
  function pintarEco() {
    var host = $('lpEco');
    if (!host) return;
    var r = resumen();
    if (!r.n) { host.innerHTML = ''; return; }
    var bloques = r.lineas.map(function (ln) { return cmpDe(ln.p, ln.q); }).filter(Boolean);
    if (!bloques.length) { host.innerHTML = ''; return; }
    var litroEnv = Math.round(bloques[0].litroEnv);
    host.innerHTML =
      '<label class="lp-cmp-litro">Litro de agua envasada $ <input id="lpLitroEnv" type="number" min="1" step="1" value="' + litroEnv + '"></label>' +
      bloques.map(htmlCmp).join('');
    var inp = $('lpLitroEnv');
    if (inp) inp.onchange = function () {
      botSet(Math.max(1, Number(inp.value) || ENV_L));
      pintarEco();
    };
  }

  var _lpUndoLinea = null;
  var _lpUndoTimer = 0;
  function ocultarUndoLinea() {
    var toast = $('lpUndoToast');
    if (!toast) return;
    toast.classList.remove('show');
    setTimeout(function () { if (!toast.classList.contains('show')) toast.hidden = true; }, 220);
  }
  function mostrarUndoLinea(item) {
    _lpUndoLinea = item;
    var toast = $('lpUndoToast');
    if (!toast) return;
    if (_lpUndoTimer) clearTimeout(_lpUndoTimer);
    toast.hidden = false;
    requestAnimationFrame(function () { toast.classList.add('show'); });
    var btn = toast.querySelector('button');
    if (btn) btn.onclick = function () {
      if (!_lpUndoLinea) return;
      setQty(_lpUndoLinea.sku, _lpUndoLinea.cantidad);
      setDesc(_lpUndoLinea.sku, _lpUndoLinea.descuento);
      _lpUndoLinea = null;
      ocultarUndoLinea();
      pintarTodo();
    };
    _lpUndoTimer = setTimeout(function () {
      _lpUndoLinea = null;
      ocultarUndoLinea();
      _lpUndoTimer = 0;
    }, 4200);
  }
  function animarLineaAlCesto(bloque, listo) {
    var fila = bloque && bloque.querySelector('.lp-line');
    var cesto = $('lpSheetClear');
    var reducir = false;
    try { reducir = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}
    if (!fila || !cesto || reducir || typeof fila.animate !== 'function') { listo(); return; }
    var origen = fila.getBoundingClientRect();
    var destino = cesto.getBoundingClientRect();
    if (!origen.width || !origen.height || !destino.width || !destino.height) { listo(); return; }

    var vuelo = fila.cloneNode(true);
    vuelo.className = 'lp-line lp-trash-fly';
    vuelo.setAttribute('aria-hidden', 'true');
    vuelo.querySelectorAll('button').forEach(function (b) { b.setAttribute('tabindex', '-1'); });
    vuelo.style.left = origen.left + 'px';
    vuelo.style.top = origen.top + 'px';
    vuelo.style.width = origen.width + 'px';
    vuelo.style.height = origen.height + 'px';
    vuelo.style.transform = 'none';
    document.body.appendChild(vuelo);
    bloque.classList.add('is-flying');

    var dx = destino.left + destino.width / 2 - (origen.left + origen.width / 2);
    var dy = destino.top + destino.height / 2 - (origen.top + origen.height / 2);
    var terminado = false;
    function finalizar() {
      if (terminado) return;
      terminado = true;
      try { vuelo.remove(); } catch (e) {}
      bloque.classList.remove('is-flying');
      listo();
    }
    setTimeout(function () {
      cesto.classList.remove('is-receiving');
      void cesto.offsetWidth;
      cesto.classList.add('is-receiving');
      setTimeout(function () { cesto.classList.remove('is-receiving'); }, 650);
    }, 540);
    var anim = vuelo.animate([
      { transform: 'translate3d(0,0,0) scale(1) rotate(0deg)', opacity: 1, offset: 0 },
      { transform: 'translate3d(' + (dx * .12) + 'px,' + Math.max(24, dy * .14) + 'px,0) scale(.94) rotate(-4deg)', opacity: 1, offset: .25 },
      { transform: 'translate3d(' + (dx * .62) + 'px,' + (dy * .58 - 32) + 'px,0) scale(.58) rotate(10deg)', opacity: .92, offset: .66 },
      { transform: 'translate3d(' + dx + 'px,' + dy + 'px,0) scale(.08) rotate(22deg)', opacity: .08, offset: 1 }
    ], { duration: 760, easing: 'cubic-bezier(.2,.78,.2,1)', fill: 'forwards' });
    anim.onfinish = finalizar;
    anim.oncancel = finalizar;
    setTimeout(finalizar, 900);
  }
  function eliminarLineaSwipe(sku, bloque) {
    var cantidad = qty(sku);
    if (!cantidad || !bloque || bloque.classList.contains('is-removing') || bloque.classList.contains('is-flying')) return;
    var item = { sku: sku, cantidad: cantidad, descuento: getDesc(sku) };
    sonarQuitar();
    animarLineaAlCesto(bloque, function () {
      bloque.style.height = bloque.offsetHeight + 'px';
      bloque.classList.add('is-removing');
      setTimeout(function () {
        setQty(sku, 0);
        setDesc(sku, 0);
        descuentoAbierto = '';
        pintarTodo();
        mostrarUndoLinea(item);
      }, 260);
    });
  }
  function activarSwipeLineas(host) {
    if (!host) return;
    var bloques = Array.prototype.slice.call(host.querySelectorAll('.lp-line-block'));
    if (!bloques.length) return;
    var mostrarHint = false;
    try {
      mostrarHint = !sessionStorage.getItem('appi_lp_swipe_hint_v1') && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      if (mostrarHint) sessionStorage.setItem('appi_lp_swipe_hint_v1', '1');
    } catch (e) {}
    if (mostrarHint) bloques[0].classList.add('swipe-hint');
    bloques.forEach(function (bloque) {
      var fila = bloque.querySelector('.lp-line');
      if (!fila) return;
      var inicioX = 0, inicioY = 0, dx = 0, activo = false, horizontal = false;
      fila.addEventListener('pointerdown', function (e) {
        if (e.target.closest('button')) return;
        bloque.classList.remove('swipe-hint');
        activo = true; horizontal = false; dx = 0; inicioX = e.clientX; inicioY = e.clientY;
        fila.style.transition = 'none';
        try { fila.setPointerCapture(e.pointerId); } catch (err) {}
      });
      fila.addEventListener('pointermove', function (e) {
        if (!activo) return;
        var movX = e.clientX - inicioX;
        var movY = e.clientY - inicioY;
        if (!horizontal && Math.abs(movY) > Math.abs(movX) + 7) {
          activo = false;
          fila.style.transform = '';
          return;
        }
        if (movX < -5 && Math.abs(movX) > Math.abs(movY)) horizontal = true;
        if (!horizontal) return;
        dx = Math.max(-118, Math.min(0, movX));
        fila.style.transform = 'translate3d(' + dx + 'px,0,0)';
      });
      function terminar() {
        if (!activo) return;
        activo = false;
        fila.style.transition = 'transform .2s ease';
        if (horizontal && dx < -82) {
          fila.style.transform = 'translate3d(-118px,0,0)';
          setTimeout(function () { eliminarLineaSwipe(bloque.getAttribute('data-sku') || '', bloque); }, 150);
        } else {
          fila.style.transform = 'translate3d(0,0,0)';
          setTimeout(function () { fila.style.transition = ''; }, 220);
        }
      }
      fila.addEventListener('pointerup', terminar);
      fila.addEventListener('pointercancel', terminar);
    });
  }
  function pintarSheet() {
    var host = $('lpSheetLines');
    if (!host) return;
    var r = resumen();
    if (!r.lineas.length) {
      host.innerHTML = '<div class="lp-empty">El carrito está vacío.</div>';
      pintarTotalPresupuesto(r);
      pintarGanancia();
      pintarPago();
      return;
    }
    var noVerificados = !!(CAT && CAT.cotejo_pdf && r.lineas.some(function (ln) { return necesitaCotejoPrecio(ln.p); }));
    var avisoCotejo = noVerificados ? '<div class="lp-plan-alerta">⚠ Hay precios no verificados en el PDF: confirmalos con PSA antes de enviar el presupuesto.</div>' : '';
    host.innerHTML = avisoCotejo + r.lineas.map(function (ln) {
      var clave = ln.p.clave || claveSku(ln.p);
      var k = esc(clave);
      var d = ln.descPct || 0;
      var ben = ln.beneficio || null;
      var abierto = !ben && descuentoAbierto === clave;
      var foto = ln.p.foto
        ? '<img class="lp-line-photo" src="' + esc(ln.p.foto) + '" alt="" onerror="this.style.visibility=\'hidden\'">'
        : '<span class="lp-line-photo" aria-hidden="true"></span>';
      var precioHtml = ben
        ? '<div class="lp-price-touch auto-promo" aria-label="' + esc(ben.nombre) + ': ' + ben.porcentaje + ' por ciento de descuento ya aplicado"><s>' + money(ln.q * ln.precioOriginal) + '</s><b>' + money(ln.q * ln.precioFinal) + '</b><small>' + esc(ben.nombre) + ' · −' + ben.porcentaje + '%</small></div>'
        : '<button type="button" class="lp-price-touch' + (d ? ' has-desc' : '') + '" data-toggle-desc data-desc="' + (d ? '−' + d + '% aplicado' : '') + '" aria-expanded="' + (abierto ? 'true' : 'false') + '" aria-label="Precio de ' + esc(ln.p.nombre) + '. Tocar para aplicar descuento">' +
            (d ? '<s>' + money(ln.q * ln.precioOriginal) + '</s><b>' + money(ln.q * ln.precioFinal) + '</b><small>−' + d + '% aplicado</small>' : '<b>' + money(ln.q * ln.precioFinal) + '</b>') + '</button>';
      var opcionesDesc = ben ? '' : '<div class="lp-desc-options"' + (abierto ? '' : ' hidden') + '>' +
          '<button type="button" class="lp-chip' + (d === 0 ? ' on' : '') + '" data-set-desc="0">Precio lista</button>' +
          '<button type="button" class="lp-chip' + (d === 5 ? ' on' : '') + '" data-set-desc="5">-5%</button>' +
          '<button type="button" class="lp-chip' + (d === 10 ? ' on' : '') + '" data-set-desc="10">-10%</button>' +
          '<button type="button" class="lp-chip' + (d === 15 ? ' on' : '') + '" data-set-desc="15">-15%</button>' +
          '<button type="button" class="lp-chip' + (d === 20 ? ' on' : '') + '" data-set-desc="20">-20%</button>' +
        '</div>';
      return '<div class="lp-line-block" data-sku="' + k + '">' +
        '<div class="lp-line-delete-bg" aria-hidden="true"><span>🗑</span><b>Eliminar</b></div>' +
        '<div class="lp-line">' +
          '<div class="lp-line-product" title="' + esc(ln.p.nombre) + '">' + foto + '<span class="lp-line-name">' + esc(ln.p.nombre) + '</span></div>' +
          '<div class="lp-qty"><button type="button" class="ghost" data-act="menos" aria-label="Quitar una unidad">−</button><i>' + ln.q + '</i><button type="button" data-act="mas" aria-label="Agregar una unidad">+</button></div>' +
          precioHtml +
        '</div>' + opcionesDesc +
      '</div>';
    }).join('');
    activarSwipeLineas(host);
    pintarPago();
    pintarTotalPresupuesto(r);
    pintarGanancia();
    var eco = $('lpEco'); if (eco) eco.innerHTML = '';
    var pdfBtn = $('lpSheetPdf'); if (pdfBtn && !pdfBtn.disabled) pdfBtn.textContent = '📝 Presupuestar';
  }

  function abrirSheet() {
    var sh = $('lpSheet');
    if (!sh) return;
    var mediosPanel=$('lpMediosPanel'); if(mediosPanel) mediosPanel.hidden=true; var mediosBtn=sh.querySelector('.lp-medios-toggle'); if(mediosBtn) mediosBtn.setAttribute('aria-expanded','false');
    pintarSheet();
    sh.classList.add('open');
    cargarPerfil();
    sh.setAttribute('aria-hidden', 'false');
    setTimeout(function () { hintChips($('lpBancos')); }, 280);
    var clr = $('lpSheetClear');
    if (clr) clr.onclick = function () {
      sonarVaciar();
      guardarCarrito({});
      guardarDescuentos({});
      cerrarSheet();
      pintarTodo();
    };
    var pdfBtn = $('lpSheetPdf');
    if (pdfBtn) pdfBtn.onclick = armarPdf;
    var cmpBtn = $('lpSheetComprar');
    if (cmpBtn) cmpBtn.onclick = comprarPcd;
  }

  function comprarPcd() {
    var r = resumen();
    if (!r.lineas.length) {
      aviso('El carrito está vacío. Sumá productos para comprar.');
      return;
    }

    var items = [];
    r.lineas.forEach(function (l) {
      items.push({
        nombre: l.p.nombre,
        sku: l.p.sku || '',
        cantidad: l.q
      });
    });

    var skusTxt = items.map(function(it){
      return (it.sku ? '[' + it.sku + '] ' : '') + it.cantidad + 'x ' + it.nombre;
    }).join('\n');

    // Copiar de inmediato al portapapeles sin molestar
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(skusTxt);
      }
    } catch (e) {}

    // Mensaje discreto y apertura directa de PCD
    aviso('Abriendo Portal PCD... Códigos copiados al portapapeles 📋');
    window.open('https://comprasonline.psa.com.ar/', '_blank');
  }

  function cerrarSheet() {
    var sh = $('lpSheet');
    if (!sh) return;
    sh.classList.remove('open');
    sh.setAttribute('aria-hidden', 'true');
    var medios=$('lpMediosPanel'); if(medios) medios.hidden=true; var mb=sh.querySelector('.lp-medios-toggle'); if(mb) mb.setAttribute('aria-expanded','false');
    var gan = $('lpSheetGanancia'); if (gan) gan.hidden = true;
    var ganBtn = sh.querySelector('.lp-gan-toggle'); if (ganBtn) ganBtn.setAttribute('aria-expanded', 'false');
    descuentoAbierto = '';
  }

  function qrDataUrl(text) {
    try {
      var qr = window.qrcode(0, 'M');
      qr.addData(String(text || ''));
      qr.make();
      return qr.createDataURL(3, 1);
    } catch (e) { return ''; }
  }

  function aviso(msg) {
    if (typeof showToast === 'function') showToast(msg, 2600);
    else if (window.APPIDialog && window.APPIDialog.alert) window.APPIDialog.alert(msg, { title: 'Lista de precios' });
  }


  function loadDataUrl(src) {
    src = String(src || '');
    if (!src) return Promise.resolve('');
    if (src.indexOf('./') !== 0 && src.indexOf('http') !== 0 && src.indexOf('data:') !== 0) src = './' + src;
    if (src.indexOf('data:') === 0) return Promise.resolve(src);
    return fetch(src, { cache: 'force-cache' })
      .then(function (r) { return r.ok ? r.blob() : null; })
      .then(function (blob) {
        if (!blob) return '';
        return new Promise(function (res) {
          var fr = new FileReader();
          fr.onload = function () { res(fr.result); };
          fr.onerror = function () { res(''); };
          fr.readAsDataURL(blob);
        });
      })
      .catch(function () { return ''; });
  }
  function loadFoto(p) {
    return loadDataUrl(p && p.foto ? p.foto : '');
  }
  function loadComparativaOficial(p) {
    var id = comparativaIdDe(p);
    return id ? loadDataUrl('comparativas-img/' + id + '.jpg') : Promise.resolve('');
  }
  function cargarMetaComparativas() {
    return fetch('./psa-comparativas.json', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        var map = {};
        var arr = data && Array.isArray(data.comparativas) ? data.comparativas : [];
        arr.forEach(function (x) { if (x && x.id) map[x.id] = x; });
        return map;
      })
      .catch(function () { return {}; });
  }
  function datosDistribuidor() {
    var perfil = (window.APPIAuth && window.APPIAuth.currentProfile) ? (window.APPIAuth.currentProfile() || {}) : {};
    var persona = (window.APPIAuth && window.APPIAuth.activePerson) ? window.APPIAuth.activePerson() : null;
    return {
      nombre: String((persona && persona.nombre) || perfil.nombre || '').trim(),
      dip: String(perfil.dip || perfil.numero_distribuidor || '').trim(),
      sucursal: String(perfil.sucursal || '').trim()
    };
  }
  function loadFotoCirculo(src) {
    if (!src) return Promise.resolve('');
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        var s = 360, c = document.createElement('canvas');
        c.width = c.height = s;
        var ctx = c.getContext('2d');
        ctx.fillStyle = '#f3eee3';
        ctx.fillRect(0, 0, s, s);
        ctx.beginPath();
        ctx.arc(s / 2, s / 2, s / 2 - 2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        var sc = Math.max(s / img.width, s / img.height);
        var w = img.width * sc, h = img.height * sc;
        ctx.drawImage(img, (s - w) / 2, (s - h) / 2, w, h);
        resolve(c.toDataURL('image/jpeg', 0.88));
      };
      img.onerror = function () { resolve(''); };
      img.src = src;
    });
  }

  // Sólo el distribuidor puede confirmar con PSA: aceptar el aviso no implica
  // que APPI haya comprobado la condición discrepante.
  function confirmarDiscrepancia(nombre, advertencia) {
    if (!advertencia) return Promise.resolve(true);
    if (!window.APPIDialog || typeof window.APPIDialog.confirm !== 'function') {
      aviso('No se puede solicitar la confirmación. Revisá los legales y volvé a intentar.');
      return Promise.resolve(false);
    }
    return window.APPIDialog.confirm(
      nombre + '\n\n' + advertencia + '\n\nAntes de ofrecer, consultá la pieza y los legales con PSA. ¿Confirmaste con PSA las condiciones que vas a ofrecer?',
      {title:'Confirmar financiación', icon:'⚠️', okText:'Sí, confirmé con PSA', cancelText:'Volver y revisar'}
    ).catch(function(){ return false; });
  }
  function firmaPago(pago) {
    return JSON.stringify({cuotas:pago.cuotas, banco:pago.banco || null, fuenteLegal:PLANES.fuente_legal || ''});
  }
  var confirmandoPresupuesto = false;
  function armarPdf() {
    if (!resumen().n || confirmandoPresupuesto) return;
    var pago = pagoActual(), firma = firmaPago(pago);
    if (!pago.banco || !pago.banco.advertencia) { armarPdfPreparado(firma); return; }
    confirmandoPresupuesto = true;
    confirmarDiscrepancia(pago.banco.nombre, pago.banco.advertencia).then(function(ok){
      if (!ok) return;
      if (firmaPago(pagoActual()) !== firma) { aviso('El plan cambió o venció. Revisalo antes de presupuestar.'); return; }
      armarPdfPreparado(firma);
    }).finally(function(){ confirmandoPresupuesto = false; });
  }
  function armarPdfPreparado(firma) {
    var r = resumen();
    if (!r.n) return;
    var JsPDF = window.jspdf && window.jspdf.jsPDF;
    if (!JsPDF && window.APPIVendors) {
      window.APPIVendors.ensure('jspdf').then(function(){ armarPdfPreparado(firma); }, function(){ aviso('No se pudo cargar el PDF.'); });
      return;
    }
    if (!JsPDF) { aviso('No se pudo cargar el PDF.'); return; }
    var pedir = (window.APPIDialog && window.APPIDialog.prompt)
      ? window.APPIDialog.prompt('¿A quién va dirigido el presupuesto?', '', { title: 'Presupuesto', placeholder: 'Nombre (opcional)', okText: 'Continuar', cancelText: 'Volver', icon: '✎' })
      : Promise.resolve('');
    pedir.then(function (para) {
    if (para === null) return;
    if (firmaPago(pagoActual()) !== firma) { aviso('El plan cambió o venció. Revisalo antes de presupuestar.'); return; }
    para = String(para || '').trim();
    var btn = $('lpSheetPdf');
    if (btn) { btn.disabled = true; btn.textContent = 'Armando…'; }
    var fotoRaw = '';
    try { fotoRaw = localStorage.getItem('appi_foto_perfil_v1') || ''; } catch (e) {}
    if (fotoRaw && fotoRaw.charAt(0) === '{') {
      try {
        var fo = JSON.parse(fotoRaw);
        fotoRaw = (fo && (fo.preview || fo.img)) || '';
      } catch (e2) { fotoRaw = ''; }
    }
    var prodMap = {};
    productos().forEach(function (p) { if (p && p.sku) prodMap[p.sku] = p; });

    var fichasProd = [];
    r.lineas.forEach(function (ln) {
      var p = ln.p;
      if (p.grupo === "packs" && Array.isArray(p.items_skus) && p.items_skus.length > 0) {
        p.items_skus.forEach(function (sku) {
          var subP = prodMap[sku];
          if (subP) {
            fichasProd.push({ p: subP, q: ln.q, packPadre: p });
          }
        });
      } else {
        fichasProd.push({ p: p, q: ln.q, packPadre: null });
      }
    });

    Promise.all([
      Promise.all(fichasProd.map(function (fp) { return loadFoto(fp.p); })),
      Promise.all(fichasProd.map(function (fp) { return loadComparativaOficial(fp.p); })),
      loadFotoCirculo(fotoRaw),
      cargarMetaComparativas()
    ]).then(function (pack) {
    var fotos = pack[0];
    var comparativasOficiales = pack[1];
    var fotoCirculo = pack[2];
    var metaComparativas = pack[3] || {};
    if (firmaPago(pagoActual()) !== firma) {
      if (btn) { btn.disabled = false; btn.textContent = '📝 Presupuestar'; }
      aviso('El plan cambió o venció mientras se armaba el presupuesto. Revisalo y volvé a intentar.'); return;
    }
    try {
      var pdf = new JsPDF({ unit: 'mm', format: 'a4', compress: true });
      var W = pdf.internal.pageSize.getWidth();
      var H = pdf.internal.pageSize.getHeight();
      var azul = [11, 88, 120];
      var crema = [243, 238, 227];
      var oscuro = [42, 42, 50];
      var gris = [104, 105, 119];
      var fecha = (CAT && CAT.actualizado) ? CAT.actualizado : '';
      var hoy = fecha;
      var m = 16;

      function encabezado(subtitulo) {
        pdf.setFillColor.apply(pdf, azul);
        pdf.rect(0, 0, W, 22, 'F');
        pdf.setTextColor(255, 255, 255);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(16);
        pdf.text(subtitulo, m, 14);
        pdf.setFillColor.apply(pdf, crema);
        pdf.rect(0, 22, W, 5, 'F');
      }
      function pie(n, tot) {
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(8);
        pdf.setTextColor.apply(pdf, gris);
        pdf.text(n + ' / ' + tot, W - m, H - 7, { align: 'right' });
      }
      function botonVideo(x, y, w, h, url) {
        pdf.setFillColor.apply(pdf, azul);
        pdf.roundedRect(x, y, w, h, 2.2, 2.2, 'F');
        pdf.setTextColor(255, 255, 255);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(Math.max(7, Math.min(10, h - 2)));
        pdf.text('Ver video', x + w / 2, y + h / 2 + 1.1, { align: 'center' });
        pdf.link(x, y, w, h, { url: url });
      }

      pdf.setFillColor.apply(pdf, crema);
      pdf.rect(0, 0, W, H, 'F');
      var dist = datosDistribuidor();
      var fotoOk = false;
      var dFoto = 24;
      if (fotoCirculo) {
        try { pdf.addImage(fotoCirculo, 'JPEG', m, 8, dFoto, dFoto); fotoOk = true; } catch (e) { fotoOk = false; }
      }
      if (fotoOk) {
        pdf.setDrawColor.apply(pdf, azul);
        pdf.setLineWidth(0.45);
        pdf.circle(m + dFoto / 2, 8 + dFoto / 2, dFoto / 2);
      }
      var xTxt = fotoOk ? m + dFoto + 5 : m;
      var yTxt = 15;
      if (dist.nombre) {
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(13);
        pdf.setTextColor.apply(pdf, oscuro);
        pdf.text(dist.nombre, xTxt, yTxt);
        yTxt += 6;
      }
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(10);
      pdf.setTextColor.apply(pdf, gris);
      if (dist.dip) { pdf.text('Distribuidor ' + dist.dip, xTxt, yTxt); yTxt += 5; }
      if (dist.sucursal) { pdf.text('Sucursal ' + dist.sucursal, xTxt, yTxt); yTxt += 5; }
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(18);
      pdf.setTextColor.apply(pdf, azul);
      pdf.text('PRESUPUESTO', W - m, 16, { align: 'right' });
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      pdf.setTextColor.apply(pdf, gris);
      pdf.text(hoy || fecha || '', W - m, 22, { align: 'right' });
      pdf.text('Precios de lista', W - m, 27, { align: 'right' });
      var yLinea = Math.max(fotoOk ? 36 : 32, yTxt + 3);
      pdf.setDrawColor.apply(pdf, azul);
      pdf.setLineWidth(1.15);
      pdf.line(m, yLinea, W - m, yLinea);
      pdf.setLineWidth(0.28);
      pdf.line(m, yLinea + 2.2, W - m, yLinea + 2.2);

      var y = yLinea + 12;
      if (para) {
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(8);
        pdf.setTextColor.apply(pdf, gris);
        pdf.text('PARA', m, y);
        pdf.setFontSize(13);
        pdf.setTextColor.apply(pdf, oscuro);
        pdf.text(para, m, y + 7);
        y += 16;
      }

      var usable = W - 2 * m;
      var xCant = m + 118;
      var xPre = m + 140;
      var rowH = 9;
      pdf.setFillColor.apply(pdf, azul);
      pdf.rect(m, y, usable, 9, 'F');
      pdf.setTextColor(255, 255, 255);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(8);
      pdf.text('Descripción', m + 3, y + 6);
      pdf.text('Cant.', xCant, y + 6);
      pdf.text('P. unitario', xPre, y + 6);
      pdf.text('Subtotal', W - m - 3, y + 6, { align: 'right' });
      y += 9;
      var yTable = y;
      var filasTabla = [];
      r.lineas.forEach(function (ln) {
        var p = ln.p;
        var descP = ln.descPct || 0;
        var promoP = ln.promoPct || 0;
        var pFinal = ln.precioFinal || (Number(p.precio) || 0);
        var nomBase = sinMarca(p.nombre) || p.nombre || "";
        if (promoP > 0) {
          var nombrePromo = (ln.beneficio && ln.beneficio.nombre) || 'PROMOCIÓN';
          nomBase += " *" + String(nombrePromo).toUpperCase() + " " + promoP + "% OFF*";
        } else if (descP > 0) {
          nomBase += " *PROMO " + descP + "% DESCUENTO*";
        }
        if (p.grupo === "packs" && Array.isArray(p.items_skus) && p.items_skus.length > 0) {
          filasTabla.push({
            nom: nomBase,
            cant: String(ln.q),
            unit: money(pFinal),
            subt: money(ln.q * pFinal),
            esSub: false,
            esPack: true
          });
          p.items_skus.forEach(function (sku) {
            var subP = prodMap[sku];
            if (subP) {
              filasTabla.push({
                nom: "  • " + (sinMarca(subP.nombre) || subP.nombre || ""),
                cant: String(ln.q),
                unit: "",
                subt: "",
                esSub: true,
                esPack: false
              });
            }
          });
        } else {
          filasTabla.push({
            nom: nomBase,
            cant: String(ln.q),
            unit: money(pFinal),
            subt: money(ln.q * pFinal),
            esSub: false,
            esPack: false
          });
        }
        if (promoP > 0) {
          filasTabla.push({
            nom: "  Antes " + money(ln.precioOriginal) + " · −" + promoP + "% · Final " + money(pFinal),
            cant: "", unit: "", subt: "", esSub: true, esPromo: true, esPack: false
          });
        }
      });

      filasTabla.forEach(function (row, i) {
        if (y > H - 56) {
          pdf.setDrawColor.apply(pdf, azul);
          pdf.setLineWidth(0.35);
          pdf.rect(m, yTable - 9, usable, y - (yTable - 9));
          pie(pdf.internal.getNumberOfPages(), '?');
          pdf.addPage();
          pdf.setFillColor.apply(pdf, crema);
          pdf.rect(0, 0, W, H, 'F');
          y = 36;
          yTable = y + 9;
          pdf.setFillColor.apply(pdf, azul);
          pdf.rect(m, y, usable, 9, 'F');
          pdf.setTextColor(255, 255, 255);
          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(8);
          pdf.text('Descripción', m + 3, y + 6);
          pdf.text('Cant.', xCant, y + 6);
          pdf.text('P. unitario', xPre, y + 6);
          pdf.text('Subtotal', W - m - 3, y + 6, { align: 'right' });
          y += 9;
        }
        if (i % 2 === 0) {
          pdf.setFillColor(252, 249, 242);
          pdf.rect(m, y, usable, rowH, 'F');
        }
        if (row.esSub) {
          pdf.setFont('helvetica', row.esPromo ? 'bold' : 'italic');
          pdf.setFontSize(row.esPromo ? 7.7 : 8);
          if (row.esPromo) pdf.setTextColor(8, 122, 91);
          else pdf.setTextColor.apply(pdf, gris);
        } else if (row.esPack) {
          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(8.5);
          pdf.setTextColor.apply(pdf, azul);
        } else {
          pdf.setFont('helvetica', 'normal');
          pdf.setFontSize(8.5);
          pdf.setTextColor.apply(pdf, oscuro);
        }
        var nom = pdf.splitTextToSize(row.nom, xCant - m - 6);
        pdf.text(nom[0] || '', m + 3, y + 6);
        if (row.cant) {
          pdf.text(row.cant, xCant + 8, y + 6);
        }
        if (row.unit) {
          pdf.setFont('helvetica', 'normal');
          pdf.setTextColor.apply(pdf, oscuro);
          pdf.text(row.unit, xPre, y + 6);
        }
        if (row.subt) {
          pdf.setFont('helvetica', 'bold');
          pdf.setTextColor.apply(pdf, oscuro);
          pdf.text(row.subt, W - m - 3, y + 6, { align: 'right' });
        }
        y += rowH;
      });
      pdf.setDrawColor.apply(pdf, azul);
      pdf.setLineWidth(0.4);
      pdf.rect(m, yTable - 9, usable, y - (yTable - 9));
      pdf.line(xCant - 2, yTable - 9, xCant - 2, y);
      pdf.line(xPre - 2, yTable - 9, xPre - 2, y);

      y += 8;
      var totW = 72;
      var totX = W - m - totW;
      pdf.setFillColor.apply(pdf, azul);
      pdf.rect(totX, y, totW, 12, 'F');
      pdf.setTextColor(255, 255, 255);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(11);
      pdf.text('TOTAL', totX + 4, y + 8);
      pdf.text(money(r.tot), totX + totW - 4, y + 8, { align: 'right' });
      y += 18;

      var pago = pagoActual();
      var ops = pago.banco ? opsCuotas(pago.banco) : [];
      var notasBanco = pago.banco ? [pago.banco.beneficio, pago.banco.condiciones].filter(Boolean) : [];
      var filasFin = 1 + ops.length;
      var altoFin = 10 + filasFin * 7.2 + 10 + notasBanco.length * 11;
      if (y + altoFin > H - 28) {
        pie(pdf.internal.getNumberOfPages(), '?');
        pdf.addPage();
        pdf.setFillColor.apply(pdf, crema);
        pdf.rect(0, 0, W, H, 'F');
        y = 28;
      }
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(12);
      pdf.setTextColor.apply(pdf, oscuro);
      pdf.text('FINANCIACIÓN', m, y);
      y += 8;
      function lineaFin(pref, monto, extra) {
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(11);
        pdf.setTextColor.apply(pdf, oscuro);
        pdf.text(pref, m, y);
        var w1 = pdf.getTextWidth(pref);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(12.5);
        var mon = money(monto);
        pdf.text(mon, m + w1, y);
        if (extra) {
          var w2 = pdf.getTextWidth(mon);
          pdf.setFont('helvetica', 'normal');
          pdf.setFontSize(11);
          pdf.text(extra, m + w1 + w2, y);
        }
        y += 7.2;
      }
      lineaFin('1 pago de ', r.tot, '');
      ops.forEach(function (n) {
        lineaFin(n + ' pagos de ', r.tot / n, pago.banco.advertencia ? ' sujeto a confirmación' : ' sin interés');
      });
      y += 4;
      if (pago.banco) {
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(8);
        pdf.setTextColor.apply(pdf, gris);
        var det = [pago.banco.nombre];
        if (pago.banco.tarjetas) det.push(pago.banco.tarjetas);
        if (pago.banco.canal) det.push(pago.banco.canal);
        if (pago.banco.vigencia) det.push('Vigencia ' + pago.banco.vigencia);
        else if (PLANES.vigencia) det.push('Vigencia ' + PLANES.vigencia);
        var lineasDet = pdf.splitTextToSize(det.join('  ·  '), W - 2 * m);
        pdf.text(lineasDet, m, y);
        y += lineasDet.length * 3.8 + 2;
        if (pago.banco.beneficio) {
          pdf.setFont('helvetica', 'bold');
          pdf.setTextColor(8, 122, 91);
          var lineasBeneficio = pdf.splitTextToSize(pago.banco.beneficio, W - 2 * m);
          pdf.text(lineasBeneficio, m, y);
          y += lineasBeneficio.length * 3.8 + 2;
        }
        if (pago.banco.advertencia) {
          pdf.setFont('helvetica', 'bold');
          pdf.setTextColor(150, 70, 0);
          var advertenciaPDF = 'ADVERTENCIA: ' + pago.banco.advertencia + ' Legales: ' + (pago.banco.fuente_legal || PLANES.fuente_legal || '') + ' Imagen: ' + (pago.banco.fuente_imagen || PLANES.fuente || '');
          var lineasAdvertencia = pdf.splitTextToSize(advertenciaPDF, W - 2 * m);
          if (y + lineasAdvertencia.length * 3.8 + 8 > H - 28) { pie(pdf.internal.getNumberOfPages(), '?'); pdf.addPage(); pdf.setFillColor.apply(pdf, crema); pdf.rect(0, 0, W, H, 'F'); y = 28; }
          pdf.text(lineasAdvertencia, m, y);
          y += lineasAdvertencia.length * 3.8 + 2;
        }
        if (pago.banco.condiciones) {
          pdf.setFont('helvetica', 'normal');
          pdf.setTextColor.apply(pdf, gris);
          var lineasCond = pdf.splitTextToSize('Importante: ' + pago.banco.condiciones, W - 2 * m);
          pdf.text(lineasCond, m, y);
          y += lineasCond.length * 3.8 + 2;
        }
      }

      pdf.setDrawColor.apply(pdf, azul);
      pdf.setLineWidth(0.28);
      pdf.line(m, H - 22, W - m, H - 22);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(8);
      pdf.setTextColor.apply(pdf, azul);
      pdf.text('Condiciones', m, H - 22);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(7.5);
      pdf.setTextColor.apply(pdf, gris);
      var cond = 'Los precios de lista pueden variar según las promociones vigentes de cada tarjeta y el criterio de la empresa.';
      if (CAT && CAT.cotejo_pdf && r.lineas.some(function (ln) { return necesitaCotejoPrecio(ln.p); })) cond += ' ATENCION: contiene precios sin verificar en el PDF oficial; confirmar con PSA.';
      var promosUsadas = {};
      r.lineas.forEach(function (ln) {
        var ben = ln.beneficio;
        if (!ben || !(Number(ln.promoPct) > 0)) return;
        var clave = ben.id || ben.nombre || 'promo';
        promosUsadas[clave] = ben;
      });
      var nombresPromo = Object.keys(promosUsadas).map(function (clave) {
        var ben = promosUsadas[clave];
        var anio = String(ben.hasta || ben.desde || '').slice(0, 4);
        return (ben.nombre || 'Promoción') + ' válida del ' + promoRango(ben) + (anio ? '/' + anio : '');
      });
      if (nombresPromo.length) cond += '  ' + nombresPromo.join('; ') + '. El descuento corresponde a la modalidad indicada (precio normal y/o Plan Canje) y no es acumulable con otras promociones de producto.';
      if (fecha) cond += '  ·  ' + fecha;
      pdf.text(pdf.splitTextToSize(cond, W - 2 * m), m, H - 17);

      var naranja = [229, 106, 23];
      var usable = W - 2 * m;
      var colW = [52, 20, 20, 20, 32, 34];
      function colX(i) {
        var x = m;
        for (var k = 0; k < i; k++) x += colW[k];
        return x;
      }
      function colR(i) { return colX(i) + colW[i] - 1.8; }

      function dibujarTabla(c, yy) {
        pdf.setFillColor.apply(pdf, azul);
        pdf.roundedRect(m, yy, usable, 8, 1.5, 1.5, 'F');
        pdf.setTextColor(255, 255, 255);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(7.5);
        var heads = ['', '1er año', '2do año', '3er año', 'Gasto total', 'Ahorro'];
        heads.forEach(function (h, i) {
          if (!h) return;
          pdf.text(h, colR(i), yy + 5.4, { align: 'right' });
        });
        yy += 8;
        function fila(label, sub, a1, a2, a3, tot, aho, eq) {
          if (eq) { pdf.setFillColor(232, 240, 244); pdf.rect(m, yy, usable, 8, 'F'); }
          pdf.setTextColor.apply(pdf, oscuro);
          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(7);
          var lab = pdf.splitTextToSize(label, colW[0] - 4);
          pdf.text(lab[0] || '', m + 2, yy + (sub ? 3.3 : 5.3));
          if (sub) {
            pdf.setFont('helvetica', 'normal');
            pdf.setFontSize(6);
            pdf.setTextColor.apply(pdf, gris);
            pdf.text(sub, m + 2, yy + 6.8);
          }
          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(7);
          pdf.setTextColor.apply(pdf, oscuro);
          pdf.text(celAnio(a1), colR(1), yy + 5.3, { align: 'right' });
          pdf.text(celAnio(a2), colR(2), yy + 5.3, { align: 'right' });
          pdf.text(celAnio(a3), colR(3), yy + 5.3, { align: 'right' });
          pdf.text(tot ? money(tot) : '', colR(4), yy + 5.3, { align: 'right' });
          if (aho) {
            pdf.setTextColor.apply(pdf, naranja);
            pdf.text(money(aho), colR(5), yy + 5.3, { align: 'right' });
          }
          yy += 8;
        }
        fila(c.tit, c.litroEq ? 'Costo litro ' + money2(c.litroEq) : '', c.yEq[0], c.yEq[1], c.yEq[2], c.totEq, 0, true);
        pdf.setFillColor(238, 243, 246);
        pdf.rect(m, yy, usable, 6.2, 'F');
        pdf.setTextColor.apply(pdf, azul);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(7.5);
        pdf.text('AGUA ENVASADA', m + 2, yy + 4.3);
        yy += 6.2;
        c.filas.forEach(function (f) {
          fila(f.esc.t, f.esc.s, f.anual, f.anual, f.anual, f.tot, f.ahorro, false);
        });
        return yy;
      }

      function dibujarPlaneta(c, yy) {
        pdf.setFillColor(255, 244, 232);
        pdf.roundedRect(m, yy, usable, 11, 1.8, 1.8, 'F');
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(7.5);
        pdf.setTextColor.apply(pdf, oscuro);
        pdf.text('4 L/día envasada:  ' + money(c.dia4) + '/día  ·  ' + money(c.mes4) + '/mes  ·  ' + money(c.anio4) + '/año  ·  ' + money(c.tres4) + ' en 3 años', m + 3, yy + 7);
        yy += 13;
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(8);
        pdf.setTextColor.apply(pdf, azul);
        pdf.text('Al planeta', m, yy);
        yy += 3.2;
        var boxW = (usable - 9) / 4;
        var kpis = [
          [botFmt(c.kgBot, 1) + ' kg', 'plástico / año'],
          [botFmt(c.m2, 1) + ' m²', c.area],
          [botFmt(c.petro, 0) + ' L', 'petróleo'],
          [String(c.aniosBot) + ' años', 'en descomponerse']
        ];
        kpis.forEach(function (k, i) {
          var bx = m + i * (boxW + 3);
          pdf.setFillColor(243, 238, 227);
          pdf.roundedRect(bx, yy, boxW, 14, 1.6, 1.6, 'F');
          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(8);
          pdf.setTextColor.apply(pdf, azul);
          pdf.text(k[0], bx + boxW / 2, yy + 5.5, { align: 'center' });
          pdf.setFont('helvetica', 'normal');
          pdf.setFontSize(5.8);
          pdf.setTextColor.apply(pdf, gris);
          var sub = pdf.splitTextToSize(k[1], boxW - 3);
          pdf.text(sub[0] || '', bx + boxW / 2, yy + 10.5, { align: 'center' });
        });
        return yy + 16;
      }

      function dibujarCmp(c, yy) {
        if (!c) return yy;
        pdf.setFillColor(255, 244, 232);
        pdf.roundedRect(m, yy, usable, 13, 1.8, 1.8, 'F');
        pdf.setTextColor.apply(pdf, naranja);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(9);
        var pay1 = c.m4 > 0 ? ('Se paga solo en ' + txtMeses(c.m4) + '.') : 'Compará el litro contra el agua envasada.';
        pdf.text(pay1, m + 3, yy + 5);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(7);
        pdf.setTextColor.apply(pdf, oscuro);
        var pay2 = c.litroEq
          ? ('Con 4 L/día el ahorro cubre el equipo. Después el litro sale ' + money2(c.litroEq) + ' en vez de ' + money(c.litroEnv) + '.')
          : '';
        if (pay2) pdf.text(pay2, m + 3, yy + 10.5);
        yy += 17;
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(9);
        pdf.setTextColor.apply(pdf, azul);
        pdf.text('Comparativa de costos  ·  vs. agua envasada', m, yy);
        yy += 4.2;
        yy = dibujarTabla(c, yy);
        yy += 3.5;
        yy = dibujarPlaneta(c, yy);
        return yy;
      }

      function dibujarTrataCompacta(keys, yy) {
        if (!keys || !keys.length) return yy;
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(8.5);
        pdf.setTextColor.apply(pdf, azul);
        pdf.text('Qué trata y por qué sacarlo', m, yy);
        yy += 4.5;
        var gap = 2;
        var count = Math.min(5, keys.length);
        var boxW = (usable - gap * (count - 1)) / count;
        var boxH = 17.5;
        keys.slice(0, count).forEach(function (k, i) {
          var info = TRATA[k] || {};
          var x = m + i * (boxW + gap);
          pdf.setFillColor(252, 249, 242);
          pdf.setDrawColor(207, 198, 181);
          pdf.setLineWidth(0.25);
          pdf.roundedRect(x, yy, boxW, boxH, 1.4, 1.4, 'FD');
          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(count >= 5 ? 5.7 : 6.3);
          pdf.setTextColor.apply(pdf, azul);
          var nom = pdf.splitTextToSize(info.nom || k, boxW - 4);
          pdf.text(nom[0] || '', x + 2, yy + 4.2);
          pdf.setFont('helvetica', 'normal');
          pdf.setFontSize(count >= 5 ? 4.4 : 4.8);
          pdf.setTextColor.apply(pdf, gris);
          var corto = TRATA_CORTO[k] || '';
          var body = pdf.splitTextToSize(corto, boxW - 4);
          if (body.length > 2) body = body.slice(0, 2);
          pdf.text(body, x + 2, yy + 8.2);
        });
        return yy + boxH + 4.5;
      }

      function dibujarCmpOficial(imgData, info, yy) {
        if (!imgData) return yy;
        info = info || {};
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(9);
        pdf.setTextColor.apply(pdf, azul);
        pdf.text('Comparativa oficial de costos PSA', m, yy);
        var vig = info.vigencia ? ('Vigencia: ' + info.vigencia) : 'Fuente oficial PSA';
        pdf.setFontSize(6.5);
        var tagW = Math.min(62, Math.max(36, pdf.getTextWidth(vig) + 8));
        pdf.setFillColor(255, 244, 232);
        pdf.roundedRect(W - m - tagW, yy - 4.3, tagW, 6.8, 2.8, 2.8, 'F');
        pdf.setTextColor.apply(pdf, naranja);
        pdf.text(vig, W - m - tagW / 2, yy, { align: 'center' });
        pdf.setFont('helvetica', 'italic');
        pdf.setFontSize(5.6);
        pdf.setTextColor.apply(pdf, gris);
        pdf.text('Imagen original publicada por PSA, sin recalcular ni modificar sus datos.', m, yy + 4.4);
        var yImg = yy + 7.5;
        var maxH = Math.max(30, H - 16 - yImg);
        var props = pdf.getImageProperties(imgData);
        var imgW = usable;
        var imgH = imgW * props.height / props.width;
        if (imgH > maxH) {
          imgH = maxH;
          imgW = imgH * props.width / props.height;
        }
        var xImg = m + (usable - imgW) / 2;
        pdf.setFillColor(220, 213, 198);
        pdf.roundedRect(xImg - 1.5, yImg - 1.5, imgW + 3, imgH + 3, 1.6, 1.6, 'F');
        pdf.addImage(imgData, 'JPEG', xImg, yImg, imgW, imgH, undefined, 'FAST');
        if (info.url) pdf.link(xImg, yImg, imgW, imgH, { url: info.url });
        return yImg + imgH + 3;
      }

      function nuevaFicha() {
        pdf.addPage();
        // Las fichas y sus continuaciones usan el mismo fondo arena del presupuesto.
        pdf.setFillColor.apply(pdf, crema);
        pdf.rect(0, 0, W, H, 'F');
        encabezado('Ficha de producto');
        return 36;
      }
      function cabe(yy, h) {
        if (yy + h < H - 16) return yy;
        return nuevaFicha();
      }

      fichasProd.forEach(function (itemFicha, ix) {
        var yy = nuevaFicha();
        var p = itemFicha.p;
        var foto = fotos[ix] || '';
        var packPadre = itemFicha.packPadre;
        var imgW = 36;
        var c = cmpDe(p, itemFicha.q);
        var keys = trataDe(p);
        var cmpOficialId = comparativaIdDe(p);
        var cmpOficialImg = comparativasOficiales[ix] || '';
        var cmpOficialMeta = cmpOficialId ? (metaComparativas[cmpOficialId] || {}) : {};
        var hasVid = !!videoDe(p);
        var qrW = hasVid ? 24 : 0;
        var tx = m;
        var tw = usable;
        if (foto) {
          pdf.setFillColor(255, 255, 255);
          pdf.roundedRect(m, yy, imgW + 2, imgW + 2, 1.8, 1.8, 'F');
          try { pdf.addImage(foto, 'JPEG', m + 1, yy + 1, imgW, imgW); } catch (e1) {
            try { pdf.addImage(foto, 'PNG', m + 1, yy + 1, imgW, imgW); } catch (e2) {}
          }
          tx = m + imgW + 7;
          tw = W - m - tx - (hasVid ? qrW + 8 : 0);
        } else if (hasVid) {
          tw = usable - qrW - 8;
        }
        pdf.setTextColor.apply(pdf, oscuro);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(12);
        var tit = pdf.splitTextToSize(sinMarca(p.nombre) || p.nombre || '', Math.max(40, tw));
        if (tit.length > 2) tit = tit.slice(0, 2);
        pdf.text(tit, tx, yy + 6);
        var yTit = yy + 6 + tit.length * 5.2;
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(8);
        pdf.setTextColor.apply(pdf, gris);
        var subTxtSku = 'SKU ' + (p.sku || '');
        if (packPadre) {
          subTxtSku += '   ·   Incluido en ' + (sinMarca(packPadre.nombre) || packPadre.nombre || 'Pack');
        }
        pdf.text(subTxtSku, tx, yTit + 3);
        if (!packPadre) {
          pdf.setTextColor.apply(pdf, oscuro);
          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(10);
          pdf.text(itemFicha.q + ' × ' + money(p.precio) + '   ·   ' + money(itemFicha.q * p.precio), tx, yTit + 10);
        }
        if (c && c.litroEq) {
          pdf.setFont('helvetica', 'normal');
          pdf.setFontSize(7.5);
          pdf.setTextColor.apply(pdf, gris);
          pdf.text('Costo litro ' + money2(c.litroEq) + '   ·   envasada ' + money(c.litroEnv), tx, yTit + 16);
        }
        if (hasVid) {
          var qx = W - m - qrW;
          var data = qrDataUrl(videoDe(p));
          if (data) {
            try { pdf.addImage(data, 'GIF', qx, yy, qrW, qrW); } catch (e) {}
            pdf.link(qx, yy, qrW, qrW, { url: videoDe(p) });
          }
          botonVideo(qx - 8, yy + qrW + 2, qrW + 8, 11, videoDe(p));
        }
        var yHead = Math.max(yy + (foto ? imgW + 4 : 0), yTit + (c ? 20 : 14), hasVid ? yy + qrW + 16 : 0);
        yy = yHead + 2;
        pdf.setDrawColor(11, 88, 120);
        pdf.setLineWidth(0.3);
        pdf.line(m, yy, W - m, yy);
        yy += 5.5;
        pdf.setTextColor.apply(pdf, azul);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(8);
        pdf.text(p.grupo === 'packs' ? 'Qué incluye este Pack' : 'Para qué sirve', m, yy);
        yy += 4.5;
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor.apply(pdf, oscuro);
        pdf.setFontSize(8);
        var cuerpo = p.composicion ? ('Incluye: ' + p.composicion) : sinMarca(p.desc || p.para || 'Sin descripción cargada.').replace(/\n+/g, ' ');
        var lineasTxt = pdf.splitTextToSize(cuerpo, usable);
        var maxL = cmpOficialImg ? 2 : (keys.length ? 4 : 8);
        if (lineasTxt.length > maxL) lineasTxt = lineasTxt.slice(0, maxL);
        pdf.text(lineasTxt, m, yy);
        yy += lineasTxt.length * 3.8 + 7;
        if (cmpOficialImg && keys.length) {
          yy = dibujarTrataCompacta(keys, yy);
        } else if (keys.length) {
          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(9);
          pdf.setTextColor.apply(pdf, azul);
          pdf.text('Qué trata y por qué sacarlo', m, yy);
          yy += 5.5;
          pdf.setFont('helvetica', 'italic');
          pdf.setFontSize(7.2);
          pdf.setTextColor.apply(pdf, oscuro);
          var intro = pdf.splitTextToSize(TRATA_INTRO, usable);
          if (intro.length > 2) intro = intro.slice(0, 2);
          pdf.text(intro, m, yy);
          yy += intro.length * 3.45 + 5;
          var col = keys.length >= 3;
          var gapC = 10;
          var colWtrata = col ? (usable - gapC) / 2 : usable;
          var yCol = [yy, yy];
          var ci = 0;
          keys.forEach(function (k) {
            var info = TRATA[k];
            if (!info) return;
            var x = col ? (m + (ci % 2) * (colWtrata + gapC)) : m;
            var yk = col ? yCol[ci % 2] : yy;
            pdf.setFont('helvetica', 'bold');
            pdf.setFontSize(8);
            pdf.setTextColor.apply(pdf, azul);
            pdf.text(info.nom + '.', x, yk);
            yk += 4.4;
            pdf.setFont('helvetica', 'normal');
            pdf.setFontSize(6.8);
            pdf.setTextColor.apply(pdf, oscuro);
            var body = pdf.splitTextToSize(info.txt, colWtrata);
            var maxB = col ? 6 : 4;
            if (body.length > maxB) body = body.slice(0, maxB);
            pdf.text(body, x, yk);
            yk += body.length * 3.3 + 5.2;
            if (col) { yCol[ci % 2] = yk; ci += 1; }
            else yy = yk;
          });
          yy = (col ? Math.max(yCol[0], yCol[1]) : yy) + 4;
        }
        if (cmpOficialImg) yy = dibujarCmpOficial(cmpOficialImg, cmpOficialMeta, yy);
        else if (c) yy = dibujarCmp(c, yy);
      });

      var pages = pdf.internal.getNumberOfPages();
      for (var i = 1; i <= pages; i++) {
        pdf.setPage(i);
        pie(i, pages);
      }

      var nombre = 'Presupuesto' + (para ? '-' + para.replace(/[^\wáéíóúñüÁÉÍÓÚÑ ]+/g, '').trim().replace(/\s+/g, '-') : '') + '.pdf';
      var blob = pdf.output('blob');
      var file = new File([blob], nombre, { type: 'application/pdf' });
      // Mi avance cuenta únicamente el presupuesto que llegó a generarse.
      // Su firma evita duplicarlo si la persona vuelve a descargar el mismo PDF.
      try {
        if (window.APPIProgreso && window.APPIProgreso.registrarPresupuesto) {
          window.APPIProgreso.registrarPresupuesto({ para: para, total: r.tot, lineas: r.lineas });
        }
      } catch (eRegistro) {}
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: 'Presupuesto', text: para ? ('Presupuesto para ' + para) : 'Presupuesto' }).catch(function () {
          pdf.save(nombre);
        });
      } else {
        pdf.save(nombre);
      }
    } catch (e) {
      console.error("ERROR ARMAR PDF:", e);
      aviso('No se pudo armar el PDF: ' + (e && e.message || e));
    }
    if (btn) { btn.disabled = false; btn.textContent = 'Cotizar'; }
    }).catch(function (err) {
      console.error("ERROR PROMISE PDF:", err);
      aviso('No se pudo armar el PDF: ' + (err && err.message || err));
      if (btn) { btn.disabled = false; btn.textContent = 'Cotizar'; }
    });
    });
  }


  function actualizarFilaQty(sku) {
    var q = qty(sku);
    var opcion = document.querySelector('#lpList .lp-price-choice[data-price-sku="' + CSS.escape(sku) + '"]');
    if (opcion) {
      var cuenta = opcion.querySelector('.lp-price-choice-count');
      if (cuenta) cuenta.textContent = q ? '✓ Elegido · ' + q : 'Tocar para agregar';
      opcion.classList.toggle('is-in-cart', q > 0);
      var baseSku = esClaveCanje(sku) ? String(sku).slice(0, -CANJE_SUF.length) : sku;
      var filaCanje = document.querySelector('#lpList .lp-item[data-sku="' + CSS.escape(baseSku) + '"]');
      if (filaCanje) filaCanje.classList.toggle('lp-item-selected', qty(baseSku) > 0 || qty(baseSku + CANJE_SUF) > 0);
      return true;
    }
    var row = document.querySelector('#lpList .lp-item[data-sku="' + CSS.escape(sku) + '"]');
    if (!row) return false;
    var qtyDiv = row.querySelector('.lp-qty');
    if (!qtyDiv) return false;
    row.classList.toggle('lp-item-selected', q > 0);
    if (q > 0) {
      qtyDiv.innerHTML = '<button type="button" class="ghost" data-act="menos" aria-label="Quitar">−</button><i>' + q + '</i><button type="button" data-act="mas" aria-label="Agregar">+</button>';
    } else {
      qtyDiv.innerHTML = '<button type="button" data-act="mas" aria-label="Agregar">+</button>';
    }
    return true;
  }

  // Las imágenes sólo se ofrecen durante las fechas verificadas de cada pieza.
  function cargarImagenesFinanciacion() {
    var host = $('lpPromocionesImagenes');
    if (!host) return;
    host.innerHTML = '<p>Buscando imágenes de financiación…</p>';
    fetch('./promociones-financiacion/manifest.json?t=' + Date.now(), {cache:'no-store'})
      .then(function(r) { if (!r.ok) throw new Error('manifest'); return r.json(); })
      .then(function(datos) {
        if (host !== $('lpPromocionesImagenes')) return;
        var hoy = fechaArgentinaISO();
        var imagenes = (Array.isArray(datos.imagenes) ? datos.imagenes : []).filter(function(x) {
          return x && /^\d{4}-\d{2}-\d{2}$/.test(x.desde || '') && /^\d{4}-\d{2}-\d{2}$/.test(x.hasta || '') && hoy >= x.desde && hoy <= x.hasta && /^promociones-financiacion\/[a-z0-9-]+\.jpg$/.test(x.archivo || '');
        });
        function fechaLegible(valor) {
          var partes = String(valor || '').split('-');
          return partes.length === 3 ? (Number(partes[2]) + '/' + Number(partes[1]) + '/' + partes[0]) : valor;
        }
        host.innerHTML = '<details class="lp-img-panel" open><summary><span class="lp-img-icon" aria-hidden="true">📲</span><span>Imágenes de financiación<br><small style="font-weight:650;opacity:.7">Listas para compartir</small></span></summary><div class="lp-img-panel-body">' +
          '<p class="lp-img-note">Confirmá siempre las condiciones con PSA antes de compartir: las imágenes y los legales pueden diferir.</p>' +
          (imagenes.some(function(x){ return x.desde === '2026-12-01' && x.hasta === '2026-12-10'; }) ? '<p class="lp-img-warning"><b>Atención:</b> La pieza de Credicoop/Cabal incluye 15 cuotas y el legal no; la de Hipotecario indica MODO y el legal excluye billetera electrónica. Confirmá con PSA antes de ofrecerlas.</p>' : '') +
          (imagenes.length ? '<div class="lp-img-grid">' + imagenes.map(function(x, i) {
            return '<article class="lp-img-card"><h3>' + esc(x.nombre) + '</h3><p>Vigencia: ' + esc(fechaLegible(x.desde)) + ' al ' + esc(fechaLegible(x.hasta)) + '</p>' +
              '<img class="lp-img-preview" alt="' + esc(x.nombre) + '" src="./' + esc(x.archivo) + '">' +
              '<div class="lp-img-actions"><button class="lp-img-share" type="button" data-compartir-imagen="' + i + '">↗ Compartir imagen</button>' +
              '<button class="lp-img-download" type="button" data-descargar-imagen="' + i + '">↓ Descargar imagen</button></div></article>';
          }).join('') + '</div>' : '<p class="lp-img-note">No hay imágenes con vigencia verificada disponibles. Consultá promociones vigentes en PSA.</p>') +
          '<a class="lp-img-source" href="https://tienda.psa.com.ar/promociones_vigentes" target="_blank" rel="noopener noreferrer">Consultar promociones oficiales de PSA ↗</a>' +
          (datos.fuente_legal && /^https:\/\//.test(datos.fuente_legal) ? '<a class="lp-img-source" href="' + esc(datos.fuente_legal) + '" target="_blank" rel="noopener noreferrer">Consultar legales PSA ↗</a>' : '') + '</div></details>';
        host.onclick = function(e) {
          var btn = e.target.closest('[data-compartir-imagen], [data-descargar-imagen]');
          if (!btn) return;
          var descargar = btn.hasAttribute('data-descargar-imagen');
          var img = imagenes[Number(btn.getAttribute(descargar ? 'data-descargar-imagen' : 'data-compartir-imagen'))];
          var dia = fechaArgentinaISO();
          if (!img || dia < img.desde || dia > img.hasta) { cargarImagenesFinanciacion(); return; }
          if (descargar) { var a = document.createElement('a'); a.href = './' + img.archivo; a.download = img.archivo.split('/').pop(); document.body.appendChild(a); a.click(); a.remove(); return; }
          var advertencias = bancosVigentes().filter(function(b){ return b.advertencia && b.fuente_imagen === img.fuente; })
            .map(function(b){ return b.nombre + ': ' + b.advertencia; });
          // Si el catálogo de planes todavía no cargó, las dos piezas de esta
          // edición conservan igualmente su advertencia conocida.
          if (!advertencias.length && img.desde === '2026-12-01' && img.hasta === '2026-12-10') {
            if (img.fuente === 'https://tienda.psa.com.ar/media/wysiwyg/Resumidas-Nacionales_88.jpg') advertencias.push('Hipotecario: la imagen indica MODO, pero el legal excluye billetera electrónica. Confirmá el canal con PSA.');
            if (img.fuente === 'https://tienda.psa.com.ar/media/wysiwyg/Resumidas-Nacionales-2_54.jpg') advertencias.push('Credicoop / Cabal: la imagen incluye 15 cuotas y el legal no las menciona. Confirmá con PSA.');
          }
          btn.disabled = true;
          confirmarDiscrepancia(img.nombre, advertencias.join('\n\n')).then(function(ok){
            if (!ok) return;
            var actual = fechaArgentinaISO();
            if (actual < img.desde || actual > img.hasta) { cargarImagenesFinanciacion(); return; }
            return fetch('./' + img.archivo).then(function(r) { if (!r.ok) throw new Error('imagen'); return r.blob(); }).then(function(blob) {
              var file = new File([blob], img.archivo.split('/').pop(), {type: blob.type || 'image/jpeg'});
              if (!navigator.share || !navigator.canShare || !navigator.canShare({files:[file]})) throw new Error('compartir');
              return navigator.share({files:[file], title:img.nombre});
            });
          }).catch(function(e) { if (e.name !== 'AbortError') aviso('No se pudo compartir directamente. Usá Descargar imagen.'); }).finally(function(){btn.disabled=false;});
        };
      }).catch(function(){ if (host === $('lpPromocionesImagenes')) host.innerHTML = '<p>No se pudieron verificar imágenes de financiación. Consultá las promociones oficiales de PSA.</p>'; });
  }

  function pintarTodo() {
    pintarItems();
    pintarFab();
    if ($('lpSheet') && $('lpSheet').classList.contains('open')) pintarSheet();
  }

  function bind() {
    var s = $('lpSearch');
    if (s) s.oninput = function () { busca = s.value || ''; pintarItems(); };
    var actBtn=$('lpActualizar'); if(actBtn && !actBtn._lpBound){ actBtn._lpBound=true; actBtn.onclick=actualizarPrecios; }
    var chips = $('lpChips');
    if (chips) chips.onclick = function (e) {
      var b = e.target.closest('[data-g]');
      if (!b) return;
      filtro = b.getAttribute('data-g') || 'todos';
      chips.querySelectorAll('.lp-chip').forEach(function(c){
        c.classList.toggle('on', c === b);
      });
      pintarItems();
    };
    var list = $('lpList');
    if (list) list.onclick = function (e) {
      if (e.target.closest('.lp-costo-inline,.lp-costo-aviso')) return;
      var flyerBtn = e.target.closest('[data-flyer-popup]');
      if (flyerBtn) {
        e.stopPropagation();
        abrirFotoModal(flyerBtn.getAttribute('data-flyer-popup'), flyerBtn.getAttribute('data-foto-tit'), flyerBtn.getAttribute('data-foto-sub'), true, flyerBtn.getAttribute('data-foto-sku') || '');
        return;
      }
      var fotoBtn = e.target.closest('[data-foto-popup]');
      if (fotoBtn) {
        e.stopPropagation();
        abrirFotoModal(fotoBtn.getAttribute('data-foto-popup'), fotoBtn.getAttribute('data-foto-tit'), fotoBtn.getAttribute('data-foto-sub'), false, fotoBtn.getAttribute('data-foto-sku') || '');
        return;
      }
      var btn = e.target.closest('[data-act]');
      var opcionPrecio = e.target.closest('[data-price-sku]');
      var row = e.target.closest('.lp-item[data-sku]');
      if (!row) return;
      var sku = opcionPrecio ? opcionPrecio.getAttribute('data-price-sku') : row.getAttribute('data-sku');
      var act = btn ? btn.getAttribute('data-act') : 'mas';
      var n = qty(sku);
      var productoAgregado = porSku(sku);
      var origenAnim = row.querySelector('.lp-item-foto') || row.querySelector('.lp-item-foto-wrap') || opcionPrecio || btn || row;
      var fueAgregado = act !== 'menos';
      if (act === 'menos') {
        sonarQuitar();
        limpiarFeedbackFab();
        setQty(sku, n - 1);
      } else {
        setQty(sku, n + 1);
        mostrarAgregadoFab(productoAgregado);
      }
      actualizarFilaQty(sku);
      pintarFab();
      if (fueAgregado) animarProductoAlFab(productoAgregado, origenAnim);
      if ($('lpSheet') && $('lpSheet').classList.contains('open')) pintarSheet();
    };
    var sheet = $('lpSheetLines');
    if (sheet && !sheet._lpBound) {
      sheet._lpBound = true;
      sheet.onclick = function (e) {
        var descBtn = e.target.closest('[data-set-desc]');
        var row = e.target.closest('[data-sku]');
        var toggleDesc = e.target.closest('[data-toggle-desc]');
        if (toggleDesc && row) {
          var key = row.getAttribute('data-sku');
          descuentoAbierto = descuentoAbierto === key ? '' : key;
          pintarSheet();
          return;
        }
        if (descBtn && row) {
          var skuD = row.getAttribute('data-sku');
          var pVal = Number(descBtn.getAttribute('data-set-desc')) || 0;
          setDesc(skuD, pVal);
          descuentoAbierto = '';
          pintarSheet();
          return;
        }
        var btn = e.target.closest('[data-act]');
        if (!btn || !row) return;
        var sku = row.getAttribute('data-sku');
        var n = qty(sku);
        var isMenos = btn.getAttribute('data-act') === 'menos';
        if (isMenos) sonarQuitar();
        setQty(sku, isMenos ? n - 1 : n + 1);
        pintarTodo();
      };
    }
  }

  var _lpActualizando = false;
  function supabaseCfg(){ try{ return (window.APPI_AUTH && window.APPI_AUTH.url && window.APPI_AUTH.anonKey) ? window.APPI_AUTH : null; }catch(e){ return null; } }
  function tokenActual(){ try{ var v=JSON.parse(localStorage.getItem('appi_auth_session_v1')||'null'); return v&&v.session&&v.session.access_token||''; }catch(e){ return ''; } }
  function actualizarPrecios(){
    if(_lpActualizando) return;
    var btn=$('lpActualizar');
    var cfg=supabaseCfg();
    if(!cfg){ aviso('No se pudo conectar para actualizar.'); return; }
    _lpActualizando=true;
    if(btn){ btn.disabled=true; btn.textContent='⏳ Actualizando…'; btn.classList.remove('ok'); }
    var token=tokenActual();
    fetch(cfg.url + '/functions/v1/actualizar-precios', { method:'POST', headers: { 'Content-Type':'application/json', 'apikey': cfg.anonKey, 'Authorization': token ? 'Bearer ' + token : 'Bearer ' + cfg.anonKey } })
      .then(function(r){ return r.json().then(function(j){ return { ok:r.ok, j:j }; }); })
      .then(function(res){
        var j=res.j||{};
        if(!res.ok){ throw new Error(j.error||'No se pudo actualizar.'); }
        if(j.yaActualizado){ if(btn){ btn.textContent='✓ Al día (' + (j.actualizado||'') + ')'; btn.classList.add('ok'); } aviso(j.mensaje||'Ya está al día.'); }
        else { if(btn){ btn.textContent='✓ Actualizado (' + (j.actualizado||'') + ')'; btn.classList.add('ok'); } aviso('Precios actualizados: ' + (j.cambiados||0) + ' productos.'); cargar(function(){ var c=$('lpCont'); if(c) c.innerHTML=htmlLista(); bind(); pintarTodo(); }); }
      })
      .catch(function(e){ aviso(String(e.message||e)); if(btn){ btn.textContent='🔄 Actualizar precios'; } })
      .finally(function(){ _lpActualizando=false; if(btn) btn.disabled=false; setTimeout(function(){ if(btn && btn.classList.contains('ok')){ btn.textContent='🔄 Actualizar precios'; btn.classList.remove('ok'); } }, 3500); });
  }
  // "25-Oct-2026" -> timestamp. Devuelve 0 si no se puede leer: así una fuente
  // sin fecha nunca pisa a una que sí la tiene.
  function fechaMs(txt) {
    var m = String(txt == null ? '' : txt).trim().match(/^(\d{1,2})[-\/]([A-Za-z]{3})[-\/](\d{4})$/);
    if (m) {
      var meses = { jan:0,ene:0,feb:1,mar:2,apr:3,abr:3,may:4,jun:5,jul:6,aug:7,ago:7,sep:8,oct:9,nov:10,dec:11,dic:11 };
      var mes = meses[m[2].toLowerCase()];
      if (mes === undefined) return 0;
      return new Date(+m[3], mes, +m[1]).getTime();
    }
    var d = Date.parse(txt);
    return isNaN(d) ? 0 : d;
  }
  function cargar(done) {
    var bust = '?t=' + Date.now();
    var cfg=supabaseCfg();
    var supaCat = cfg ? cfg.url + '/storage/v1/object/public/catalogo-psa/psa-catalogo.json' + bust : null;
    var supaPlan = cfg ? cfg.url + '/storage/v1/object/public/catalogo-psa/psa-planes.json' + bust : null;
    var pCat = supaCat ? fetch(supaCat, { cache:'no-store' }).then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; }) : Promise.resolve(null);
    var pPlanS = supaPlan ? fetch(supaPlan, { cache:'no-store' }).then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; }) : Promise.resolve(null);
    var pGan = fetch('./psa-ganancias.json' + bust, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    Promise.all([ pCat,
      pPlanS,
      pGan,
      fetch('./psa-catalogo.json' + bust, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
      fetch('./psa-planes.json' + bust, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
      fetch('./psa-beneficios.json' + bust, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
      fetch('./psa-medios-pago.json' + bust, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
    ]).then(function (arr) {
      var supaCatJ = arr[0], supaPlanJ = arr[1], ganJ = arr[2], fileCat = arr[3], filePlan = arr[4], benJ = arr[5], mediosJ = arr[6];
      // La fuente de verdad del catálogo oficial, sus categorías exactas del PDF y fotos del PCD
      // es psa-catalogo.json auditado del repositorio. Si Supabase tiene precios actualizados más recientes,
      // se aplican sobre la estructura oficial sin alterar su orden ni duplicar productos.
      var catElegido = fileCat && fileCat.productos ? fileCat : supaCatJ;
      var planElegido = filePlan && (filePlan.cuotas || filePlan.bancos) ? filePlan : supaPlanJ;

      // v854: el Storage sólo manda si su lista es MÁS nueva que la del repo.
      // Antes pisaba siempre, y como el workflow de precios escribe en el repo
      // mientras el Storage sólo se toca a mano, todo el mundo terminaba viendo
      // la lista vieja aunque la fresca ya estaba publicada.
      var overlayVigente = !!(catElegido === fileCat && !fileCat.cotejo_pdf &&
        supaCatJ && supaCatJ.productos && fileCat &&
        fechaMs(supaCatJ.actualizado) > Math.max(fechaMs(fileCat.actualizado), fechaMs(fileCat.cotejo_pdf && fileCat.cotejo_pdf.fecha)));
      if (overlayVigente) {
        var precioPorSku = {}, precioPorNom = {}, canjePorSku = {}, canjePorNom = {};
        supaCatJ.productos.forEach(function(sp){
          if (!sp) return;
          if (sp.sku) {
            if (sp.precio) precioPorSku[sp.sku] = sp.precio;
            if (sp.plan_canje) canjePorSku[sp.sku] = sp.plan_canje;
          }
          if (sp.nombre) {
            var n = sp.nombre.trim().toUpperCase();
            if (sp.precio) precioPorNom[n] = sp.precio;
            if (sp.plan_canje) canjePorNom[n] = sp.plan_canje;
          }
        });
        catElegido.productos.forEach(function(p){
          if (!p) return;
          var n = (p.nombre || '').trim().toUpperCase();
          var nuevoPre = (p.sku && precioPorSku[p.sku]) || precioPorNom[n];
          var nuevoCanje = (p.sku && canjePorSku[p.sku]) || canjePorNom[n];
          // No mezclar precios incompatibles de fuentes distintas.
          var preFinal = Number(nuevoPre) > 0 ? Number(nuevoPre) : Number(p.precio);
          var canjeFinal = Number(nuevoCanje) > 0 ? Number(nuevoCanje) : Number(p.plan_canje);
          if (!canjeFinal || canjeFinal < preFinal) {
            if (nuevoPre && nuevoPre > 0) { p.precio = nuevoPre; p.lista = nuevoPre; }
            if (nuevoCanje && nuevoCanje > 0) { p.plan_canje = nuevoCanje; }
          }
        });
      }
      if (catElegido) {
        // Asegurar que los packs del catálogo local siempre estén presentes
        // incluso si catElegido proviene del storage de Supabase (que aún no tiene los packs sincronizados).
        if (fileCat && fileCat.productos && catElegido !== fileCat) {
          var packsLocales = fileCat.productos.filter(function (p) { return p && (p.grupo === 'packs' || p.grupo === 'ingreso'); });
          var skusExistentes = {};
          catElegido.productos.forEach(function (p) { if (p && p.sku) skusExistentes[p.sku] = true; });
          packsLocales.forEach(function (pk) {
            if (!skusExistentes[pk.sku]) {
              catElegido.productos.unshift(pk);
              skusExistentes[pk.sku] = true;
            }
          });

          // Incorporar CUALQUIER producto del catálogo local que no esté en Supabase (por SKU o por nombre)
          var nombresExistentes = {};
          catElegido.productos.forEach(function(p){
            if (p && p.nombre) nombresExistentes[p.nombre.trim().toUpperCase()] = true;
          });
          fileCat.productos.forEach(function (fp) {
            if (!fp) return;
            var nomK = (fp.nombre || '').trim().toUpperCase();
            var faltaSku = fp.sku && !skusExistentes[fp.sku];
            var faltaNom = !nombresExistentes[nomK];
            if (faltaSku || faltaNom) {
              catElegido.productos.push(fp);
              if (fp.sku) skusExistentes[fp.sku] = true;
              if (nomK) nombresExistentes[nomK] = true;
            }
          });

          // Las fotos y descripciones técnicas oficiales viven en el repo de la app.
          // Si el catálogo de Supabase es el elegido y no lleva foto, descripción, composición o items_skus,
          // se recuperan por SKU / Nombre desde el catálogo local para que las fichas del presupuesto
          // siempre tengan su información completa.
          var fotoPorSku = {}, skuPorNombre = {}, fotoPorNombre = {};
          var descPorSku = {}, descPorNombre = {}, compPorSku = {}, itemsPorSku = {};
          fileCat.productos.forEach(function (p) {
            if (!p) return;
            var nomNorm = (p.nombre || "").trim().toUpperCase();
            if (p.sku) {
              if (p.foto) fotoPorSku[p.sku] = p.foto;
              if (p.desc) descPorSku[p.sku] = p.desc;
              if (p.composicion) compPorSku[p.sku] = p.composicion;
              if (p.items_skus) itemsPorSku[p.sku] = p.items_skus;
            }
            if (nomNorm) {
              if (p.foto) fotoPorNombre[nomNorm] = p.foto;
              if (p.desc) descPorNombre[nomNorm] = p.desc;
              if (p.sku) skuPorNombre[nomNorm] = p.sku;
            }
          });
          catElegido.productos.forEach(function (p) {
            if (!p) return;
            var nom = (p.nombre || "").trim().toUpperCase();
            if (!p.sku && skuPorNombre[nom]) p.sku = skuPorNombre[nom];
            if (!p.foto) {
              if (p.sku && fotoPorSku[p.sku]) p.foto = fotoPorSku[p.sku];
              else if (nom && fotoPorNombre[nom]) p.foto = fotoPorNombre[nom];
            }
            if (!p.desc) {
              if (p.sku && descPorSku[p.sku]) p.desc = descPorSku[p.sku];
              else if (nom && descPorNombre[nom]) p.desc = descPorNombre[nom];
            }
            if (!p.composicion && p.sku && compPorSku[p.sku]) p.composicion = compPorSku[p.sku];
            if (!p.items_skus && p.sku && itemsPorSku[p.sku]) p.items_skus = itemsPorSku[p.sku];
          });
        }
        CAT = catElegido;
      }
      if (planElegido) PLANES = planElegido;
      if (mediosJ && Array.isArray(mediosJ.bancos)) MEDIOS_LPM = mediosJ;
      if (benJ && Array.isArray(benJ.campanas)) BENEFICIOS = benJ;
      if (ganJ && ganJ.productos) GAN = ganJ;
      GAN_STATE = GAN ? 'ok' : 'fail';
      if (done) done();
    }).catch(function () { GAN_STATE = 'fail'; if (done) done(); });
  }

  function abrirLista() {
    estilo();
    crearVista();
    perfilLoad();
    if (typeof showView === 'function') showView('view-lista');
    var cont = $('lpCont');
    if (cont) cont.innerHTML = htmlLista();
    bind();
    pintarTodo();
    // Pedido del usuario: la advertencia aparece en cada ingreso a la Lista.
    setTimeout(mostrarAlertaPrecios, 120);
    cargar(function () {
      var cont2 = $('lpCont');
      if (cont2) cont2.innerHTML = htmlLista();
      bind();
      pintarTodo();
      cargarPerfil(true);
    });
  }

  /* ===== v827 · Tu ganancia (SOLO para el distribuidor): margen real del
     presupuesto con las listas oficiales de PSA (psa-ganancias.json) + la
     columna de costo de SU cuenta (perfil sincronizado desde PSA).
     NUNCA se imprime en el PDF que ve el cliente. ===== */
  var LS_PERFIL = 'appi_dip_perfil_v1';
  var GAN = null;
  var GAN_STATE = 'loading';
  var PERFIL = null;
  var PERFIL_OWNER = '';
  var PERFIL_DIP = '';
  var PERFIL_TS = 0;
  var PERFIL_GENERACION = 0;
  var PERFIL_ESTADO = 'inicio';
  function perfilContexto() {
    try {
      var api = window.APPIConexionPSA, owner = api && api.owner(), c = api && api.get();
      if (!owner || !c || !api.coincideGuardada(c)) return null;
      return {owner:owner, dip:String(c.center).replace(/\D/g,'').replace(/^0+/, '') + '-' + String(c.number).replace(/\D/g,'').replace(/^0+/, ''), creds:c};
    } catch (_) { return null; }
  }
  function perfilLoad() {
    // No se usa un perfil guardado para elegir costos: cada ingreso verifica
    // categoría y condición con la conexión PSA de la cuenta actual.
    PERFIL_GENERACION++; PERFIL = null; PERFIL_OWNER = ''; PERFIL_DIP = ''; PERFIL_TS = 0;
  }
  function perfilSave(perfil) {
    var ctx = perfilContexto(); if (!ctx) return;
    var j={ts:Date.now(),perfil:perfil,dip:ctx.dip};
    try { localStorage.setItem(LS_PERFIL, JSON.stringify({ts:j.ts,perfil:perfil,owner:ctx.owner,dip:ctx.dip})); } catch (_) {}
    PERFIL=perfil; PERFIL_OWNER=ctx.owner; PERFIL_DIP=ctx.dip; PERFIL_TS=j.ts;
  }
  function perfilFresco() { var ctx=perfilContexto(); return !!(ctx && PERFIL && PERFIL_OWNER===ctx.owner && PERFIL_DIP===ctx.dip && Date.now()-PERFIL_TS>=0 && Date.now()-PERFIL_TS<24*3600*1000); }
  function actualizarPerfilVista() { if ($('lpList')) pintarItems(); pintarGanancia(); }
  function cargarPerfil(force) {
    if (!force && perfilFresco()) { actualizarPerfilVista(); return; }
    perfilLoad(); PERFIL_ESTADO='consultando'; actualizarPerfilVista();
    var cfg=supabaseCfg(), api=window.APPIConexionPSA;
    var ownerInicial=api && api.owner && api.owner(), generacion=PERFIL_GENERACION;
    if (!cfg || !ownerInicial || !api) { PERFIL_ESTADO='conexion'; actualizarPerfilVista(); return; }
    // Evitar una espera indefinida si PSA o la red no responden. La respuesta
    // tardía se descarta, igual que al cambiar de cuenta.
    setTimeout(function(){
      if (PERFIL_GENERACION === generacion && PERFIL_ESTADO === 'consultando') { PERFIL_GENERACION++; PERFIL_ESTADO='error'; actualizarPerfilVista(); }
    }, 30000);
    // La contraseña puede seguir descifrándose cuando se abre la Lista.
    // Esperar la misma conexión guardada, sin pedir otra vez los datos.
    Promise.resolve().then(function(){ return api.ready ? api.ready() : null; }).then(function(){
      if (PERFIL_GENERACION !== generacion || !window.APPIConexionPSA || window.APPIConexionPSA.owner() !== ownerInicial) return null;
      var ctx=perfilContexto();
      if (!ctx || !ctx.creds.password) { PERFIL_ESTADO='conexion'; actualizarPerfilVista(); return null; }
      var creds=ctx.creds;
      return fetch(cfg.url + '/functions/v1/consulta-serial', {
        method: 'POST', headers: { 'Content-Type':'application/json', 'apikey':cfg.anonKey, 'Authorization':'Bearer ' + (tokenActual() || cfg.anonKey) },
        body: JSON.stringify({action:'perfil',center:creds.center,number:creds.number,password:creds.password})
      }).then(function(r){return r.json().then(function(j){return {ok:r.ok,j:j,creds:creds};});});
    }).then(function(res){
      if (!res || PERFIL_GENERACION !== generacion || !window.APPIConexionPSA || window.APPIConexionPSA.owner() !== ownerInicial || !window.APPIConexionPSA.coincideGuardada(res.creds)) return;
      if (!res.ok || !res.j || !res.j.ok) PERFIL_ESTADO='error';
      else if (res.j.perfil && columnaDatos(res.j.perfil)) { perfilSave(res.j.perfil); PERFIL_ESTADO='ok'; }
      else PERFIL_ESTADO='incompleto';
      actualizarPerfilVista();
    }).catch(function(){ if (PERFIL_GENERACION === generacion && window.APPIConexionPSA && window.APPIConexionPSA.owner() === ownerInicial) { PERFIL_ESTADO='error'; actualizarPerfilVista(); } });
  }
  function normalPerfil(v) { return String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim(); }
  function columnaDatos(perfil) {
    var trib = normalPerfil(perfil && perfil.tributaria), cat = normalPerfil(perfil && perfil.categoria), t='', c='';
    if (/no\s*(categorizad|inscript)/.test(trib)) t='nc';
    else if (/^(monotribut|responsable\s+inscript)/.test(trib)) t='ri';
    if (/junior/.test(cat)) c='j';
    else if (/lider|coordinador|calificado/.test(cat)) c='c';
    else if (/distribuidor/.test(cat)) c='d';
    return t && c ? t+'_'+c : null;
  }
  function columnaPerfil() { return perfilFresco() ? columnaDatos(PERFIL) : null; }
  function costosParaCuenta(p) {
    var col=columnaPerfil();
    if (!col || !GAN || !GAN.productos) return {confirmado:false,normal:0,canje:0};
    var e=entradaGanancia(p), normal=e && e.costos && Number(e.costos[col]), canje=e && e.costos_canje && Number(e.costos_canje[col]);
    return {confirmado:true,normal:normal>0?normal:0,canje:canje>0?canje:0};
  }
  function limpiarPerfilCuenta() { PERFIL_GENERACION++; PERFIL_ESTADO='conexion'; PERFIL=null; PERFIL_OWNER=''; PERFIL_DIP=''; PERFIL_TS=0; if ($('lpList')) pintarItems(); pintarGanancia(); }
  window.addEventListener('appi-auth-change', function(){ limpiarPerfilCuenta(); setTimeout(function(){ if ($('lpList')) cargarPerfil(true); },0); });
  window.addEventListener('appi-person-change', limpiarPerfilCuenta);
  document.addEventListener('appi-psa-desconectada', limpiarPerfilCuenta);
  document.addEventListener('appi-psa-conectada', function(){ if ($('lpList')) cargarPerfil(true); });
  function entradaGanancia(p) {
    if (!GAN || !GAN.productos) return null;
    var keys = [];
    if (p.sku) keys.push(p.sku);
    var base = String(p.nombre || '').replace(/\s*\(PLAN CANJE\)\s*$/i, '').trim();
    keys.push('n:' + base.toLowerCase());
    for (var i = 0; i < keys.length; i++) { var e = GAN.productos[keys[i]]; if (e) return e; }
    return null;
  }
  function gananciaResumen() {
    var r = resumen();
    var col = columnaPerfil();
    var colLab = (GAN && GAN.columnas && GAN.columnas[col]) || col;
    var total = 0, cobro = 0, lineas = [], faltan = 0;
    var totalDev30 = 0, totalSaldoPsa = 0;
    r.lineas.forEach(function (ln) {
      var p = ln.p, q = ln.q;
      var precioVenta = Number.isFinite(Number(ln.precioFinal)) ? Number(ln.precioFinal) : Number(p.precio) || 0;
      var e = entradaGanancia(p);
      var fuentes = e ? (p.canje ? e.costos_canje : e.costos) : null;
      var costo = fuentes ? Number(fuentes[col]) || 0 : 0;
      var estimado = !fuentes || !costo;
      if (estimado) { costo = precioVenta * 0.70; faltan++; }
      var ganU = precioVenta - costo;
      var pctU = precioVenta > 0 ? ((ganU / precioVenta) * 100) : 0;
      var g = ganU * q;
      var c = precioVenta * q;

      // Devolución 30% tope y saldo en cuenta PSA calculados individualmente
      var maxDevU = precioVenta * 0.30;
      var devU = Math.max(0, Math.min(ganU, maxDevU));
      var saldoU = Math.max(0, ganU - devU);
      var pctSaldoU = precioVenta > 0 ? ((saldoU / precioVenta) * 100) : 0;

      total += g;
      cobro += c;
      totalDev30 += devU * q;
      totalSaldoPsa += saldoU * q;

      lineas.push({
        nombre: p.nombre,
        q: q,
        precio: precioVenta,
        costo: costo,
        ganU: ganU,
        pctU: pctU,
        devU: devU,
        saldoU: saldoU,
        pctSaldoU: pctSaldoU,
        gan: g,
        estimado: estimado
      });
    });
    return {
      total: total,
      cobro: cobro,
      totalDev30: Math.round(totalDev30),
      totalSaldoPsa: Math.round(totalSaldoPsa),
      margen: cobro > 0 ? (total / cobro) : 0,
      lineas: lineas,
      faltan: faltan,
      col: col,
      colLab: colLab,
      perfil: !!PERFIL,
      saldo: (PERFIL || {}).saldo || 0,
      dev: (PERFIL || {}).ultimaDevolucion || null,
      vigencia: (GAN && GAN.vigencia) || ""
    };
  }
  function msgGanancia(g) {
    var L = ['🔒 *Tu ganancia (presupuesto)* — solo para vos'];
    L.push('Cobro total: $' + Math.round(g.cobro).toLocaleString('es-AR'));
    L.push('*Ganancia: $' + Math.round(g.total).toLocaleString('es-AR') + ' (' + Math.round(g.margen * 100) + '%)*');
    g.lineas.forEach(function (l) {
      L.push('• ' + l.q + '× ' + String(l.nombre).replace(/\s*\(PLAN CANJE\)\s*$/i, '') + ': $' + Math.round(l.ganU).toLocaleString('es-AR') + '/u' + (l.estimado ? ' (est. 30%)' : ''));
    });
    L.push('Costo: ' + g.colLab + (g.vigencia ? ' · Lista PSA ' + g.vigencia : ''));
    L.push(new Date().toLocaleDateString('es-AR'));
    return L.join('\n');
  }
  function enviarGananciaWa() {
    var g = gananciaResumen();
    if (!g.lineas.length) return;
    // Convención de la app: solo telefono.js arma números (APPITel.link).
    var f = PERFIL || {};
    var url = (window.APPITel && window.APPITel.link) ? window.APPITel.link(f.telefono || '', msgGanancia(g)) : '';
    if (url) window.open(url, '_blank', 'noopener');
  }
  function pintarGanancia() {
    var host = $('lpSheetGanancia');
    if (!host) return;
    var r = resumen();
    if (!r.lineas.length) { host.innerHTML = ''; return; }
    if (GAN_STATE === 'loading') {
      host.innerHTML = '<div class="lp-gan"><div class="lp-gan-foot">🔒 Calculando tu ganancia con las listas de PSA…</div></div>';
      return;
    }
    if (!columnaPerfil()) { host.innerHTML = '<div class="lp-gan"><div class="lp-gan-foot">No se puede calcular tu ganancia: no se pudo verificar tu categoría y condición tributaria en PSA.</div></div>'; return; }
    var g = gananciaResumen();
    if (g.faltan) { host.innerHTML = '<div class="lp-gan"><div class="lp-gan-foot">No se puede calcular tu ganancia: falta el costo de PSA para ' + g.faltan + ' producto(s). No se usa un costo estimado.</div></div>'; return; }
    var pct = Math.round(g.margen * 100);

    var pago = pagoActual();
    var esContado = !pago.banco;

    var cardsHtml = '';
    if (esContado) {
      cardsHtml = '<div class="lp-gan-cards" style="grid-template-columns:1fr">' +
        '<div class="lp-gan-card">' +
          '<div class="lp-gan-card-tit">💵 EN MANO (100% de tu ganancia)</div>' +
          '<div class="lp-gan-card-val">$' + Math.round(g.total).toLocaleString('es-AR') + '</div>' +
          '<div class="lp-gan-card-sub">Cobro directo de contado (efectivo / transferencia)</div>' +
        '</div>' +
      '</div>';
    } else {
      var devSaldo = g.totalDev30;
      var saldoPsa = g.totalSaldoPsa;

      var pctSaldo = g.cobro > 0 ? ((saldoPsa / g.cobro) * 100) : 0;
      var pctSaldoTxt = pctSaldo > 0 ? (pctSaldo >= 1 ? Math.round(pctSaldo) : pctSaldo.toFixed(1)) + '%' : '0%';

      var pctDev = g.cobro > 0 ? ((devSaldo / g.cobro) * 100) : 0;
      var pctDevTxt = pctDev > 0 ? (pctDev >= 1 ? Math.round(pctDev) : pctDev.toFixed(1)) + '%' : '0%';

      cardsHtml = '<div class="lp-gan-cards">' +
        '<div class="lp-gan-card">' +
          '<div class="lp-gan-card-tit">💵 DEVOLUCIÓN DE SALDO (' + pctDevTxt + ')</div>' +
          '<div class="lp-gan-card-val">$' + devSaldo.toLocaleString('es-AR') + '</div>' +
          '<div class="lp-gan-card-sub">Pedís 1° al 5 (se acredita el 12 a tu CBU)</div>' +
        '</div>' +
        '<div class="lp-gan-card saldo-card">' +
          '<div class="lp-gan-card-tit">💳 SALDO EN CUENTA PSA (' + pctSaldoTxt + ')</div>' +
          '<div class="lp-gan-card-val">$' + saldoPsa.toLocaleString('es-AR') + '</div>' +
          '<div class="lp-gan-card-sub">' + (saldoPsa > 0 ? 'A favor p/ pedidos o canjes' : 'Sin remanente') + '</div>' +
        '</div>' +
      '</div>';
    }

    var detalleHtml = g.lineas.map(function (l) {
      var nom = esc(String(l.nombre).replace(/\s*\(PLAN CANJE\)\s*$/i, ''));
      var pctRedondo = Math.round(l.pctU);
      if (esContado) {
        return '<div class="lp-gan-row">' +
          '<div class="lp-gan-row-top">' +
            '<span class="lp-gan-row-tit">' + l.q + '× ' + nom + '</span>' +
            '<span class="lp-gan-row-val"><b>$' + Math.round(l.ganU).toLocaleString('es-AR') + '/u</b> (' + pctRedondo + '%)' + (l.estimado ? ' <em>est. 30%</em>' : '') + '</span>' +
          '</div>' +
        '</div>';
      }
      var devTxt = '💵 CBU: $' + Math.round(l.devU).toLocaleString('es-AR');
      var salTxt = l.saldoU > 0 ? (' · 💳 Saldo PSA: $' + Math.round(l.saldoU).toLocaleString('es-AR') + ' (' + Math.round(l.pctSaldoU) + '%)') : ' · 💳 Saldo PSA: $0';
      return '<div class="lp-gan-row">' +
        '<div class="lp-gan-row-top">' +
          '<span class="lp-gan-row-tit">' + l.q + '× ' + nom + '</span>' +
          '<span class="lp-gan-row-val"><b>$' + Math.round(l.ganU).toLocaleString('es-AR') + '/u</b> (' + pctRedondo + '%)' + (l.estimado ? ' <em>est. 30%</em>' : '') + '</span>' +
        '</div>' +
        '<div class="lp-gan-row-sub">' + devTxt + salTxt + '</div>' +
      '</div>';
    }).join('');

    var html = '<div class="lp-gan">' +
      '<div class="lp-gan-head"><b>🔒 SOLO PARA VOS</b><span>Estos datos solo quedan para vos.<br/>Nunca serán entregados a tus usuarios</span></div>' +
      '<div class="lp-gan-num">$' + Math.round(g.total).toLocaleString('es-AR') + '<i>≈ ' + pct + (g.faltan ? '% margen bruto estimado' : '% margen bruto') + '</i></div>' +
      cardsHtml +
      '<div class="lp-gan-detalle">' + detalleHtml + '</div>' +
      '<div class="lp-gan-foot">Costo: ' + esc(g.colLab) + (g.perfil ? '' : ' (perfil no confirmado; columna supuesta)') + (g.vigencia ? ' · Lista PSA ' + esc(g.vigencia) : '') + (g.faltan ? ' · ' + g.faltan + ' ítem(s) sin lista (estimados al 30%)' : '') + '</div>' +
      (g.saldo ? '<div style="font-size:10px;font-weight:800;color:#059669;margin-top:5px;text-align:center">💳 Tu saldo actual registrado en PSA: $' + Math.round(g.saldo).toLocaleString('es-AR') + (g.dev ? ' · dev. ' + esc(g.dev.fecha) : '') + '</div>' : '') +
      '</div>';
    host.innerHTML = html;
  }
  window.abrirLista = abrirLista;

  /* Buscador de Appi (v904): la lista expone sus productos sin abrir la
     pantalla, para que escribir "senior" o "6110105" encuentre el producto.
     Si el catálogo todavía no se cargó, se dispara la carga en segundo plano. */
  window.APPILista = {
    listo: function () { return !!(CAT && Array.isArray(CAT.productos) && CAT.productos.length > 0); },
    pedir: function () {
      if (window.APPILista.listo() || window.__appiListaPedida) return;
      window.__appiListaPedida = true;
      try { cargar(function () {}); } catch (e) { window.__appiListaPedida = false; }
    },
    productos: function () {
      try {
        if (!CAT || !Array.isArray(CAT.productos)) { window.APPILista.pedir(); return []; }
        return CAT.productos.map(function (p) {
          return {
            sku: String((p && p.sku) || ''),
            nombre: String((p && p.nombre) || ''),
            grupo: String((p && p.grupo) || ''),
            precio: Number(p && p.precio) || 0,
            canje: Number(p && p.plan_canje) || 0
          };
        }).filter(function (p) { return !!p.nombre; });
      } catch (e) { return []; }
    }
  };
})();
