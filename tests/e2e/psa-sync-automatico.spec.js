const { test, expect } = require('@playwright/test');
const fs = require('fs');

const USER_ID = '11111111-1111-4111-8111-111111111111';

function tokenFor(sub) {
  const h = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const p = Buffer.from(JSON.stringify({ sub, exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url');
  return `${h}.${p}.firma`;
}

test.describe('Sincronización automática de MI PSA y tareas garantizadas', () => {

  test('sincronizarGarantiasPSA descarga garantías desde la edge function y puebla usuarios_garantias', async ({ page }) => {
    const accessToken = tokenFor(USER_ID);
    let edgeFunctionCalled = false;

    await page.route('**/auth-config.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: "window.APPI_AUTH={enabled:true,url:'https://mock.supabase.co',anonKey:'anon-key-publica-de-prueba',distributorEmailDomain:'distribuidores.appi.invalid',adminLogin:{username:'popups',email:'admin-popups@appi.invalid'},loginAliases:{},offlineDays:7};"
    }));

    await page.route('https://mock.supabase.co/**', route => {
      const url = new URL(route.request().url());
      const cors = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
      if (url.pathname === '/auth/v1/token') {
        return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ access_token: accessToken, refresh_token: 'r', expires_in: 3600, user: { id: USER_ID } }) });
      }
      if (url.pathname === '/functions/v1/consulta-serial') {
        const body = route.request().postDataJSON() || {};
        if (body.action === 'report') {
          edgeFunctionCalled = true;
          return route.fulfill({
            status: 200,
            headers: cors,
            body: JSON.stringify({
              ok: true,
              total: 2,
              filas: [
                {
                  s: 'HTA69440',
                  u: 'ALONSO, ARTURO ALONSO',
                  t: '0351-4552272',
                  d: 'ANDALUCIA 1936',
                  c: 'X5014',
                  l: 'BARRIO COLON',
                  p: 'PSA VERO',
                  c2: '17/04/2022',
                  v: '17/10/2025'
                },
                {
                  s: 'HTA69441',
                  u: 'GARCIA, MARTA ELENA',
                  t: '3515551001',
                  d: 'COLON 1200',
                  c: '5000',
                  l: 'CENTRO',
                  p: 'PSA SENIOR',
                  c2: '10/01/2023',
                  v: '10/01/2026'
                }
              ]
            })
          });
        }
      }
      return route.fulfill({ status: 200, headers: cors, body: '[]' });
    });

    await page.addInitScript(() => {
      localStorage.setItem('welcomeSeen', '1');
      localStorage.setItem('appi_tarjetas_auto', '0');
      localStorage.setItem('tutoVisto_v2', '1');
      // Credenciales de prueba
      localStorage.setItem('appi_psa_privado_v2_11111111-1111-4111-8111-111111111111', JSON.stringify({
        center: '02',
        number: '9802014',
        password: 'clave-secreta',
        remember: true
      }));
      // Garantías inicialmente vacías
      localStorage.removeItem('usuarios_garantias');
    });

    await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      APPIAuth.isEnabled=()=>true; APPIAuth.isLocallyAuthorized=()=>true; APPIAuth.userId=()=> '11111111-1111-4111-8111-111111111111'; APPIAuth.currentProfile=()=>({dip:'02-9802014',rol:'usuario'});
      const lock = document.getElementById('lockScreen');
      if (lock) lock.classList.add('hidden');
      const boot = document.getElementById('bootScreen');
      if (boot) { boot.classList.add('gone'); boot.remove(); }
      document.body.classList.remove('appi-login-abierto');
      window.showView('view-usuarios');
    });

    // Ejecutar sincronizarGarantiasPSA
    const res = await page.evaluate(async () => {
      return new Promise(resolve => {
        window.sincronizarGarantiasPSA(success => {
          resolve({
            success,
            count: (window.usuariosU || []).length,
            stored: JSON.parse(localStorage.getItem('usuarios_garantias') || '[]')
          });
        });
      });
    });

    expect(edgeFunctionCalled).toBe(true);
    expect(res.success).toBe(true);
    expect(res.count).toBe(2);
    expect(res.stored.length).toBe(2);
    expect(res.stored[0].serie).toBe('HTA69440');
    expect(res.stored[0].usuario).toBe('ALONSO, ARTURO ALONSO');

    // Verificar que el dashboard se muestra y el upload card se oculta
    await expect(page.locator('#usuariosDashboard')).toBeVisible();
    await expect(page.locator('#usuariosStTotal')).toContainText('2');
  });

  test('sincronizarTodoPSA baja los 3 archivos en una sola llamada sync y los aplica', async ({ page }) => {
    const accessToken = tokenFor(USER_ID);
    let syncBody = null;

    await page.route('**/auth-config.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: "window.APPI_AUTH={enabled:true,url:'https://mock.supabase.co',anonKey:'anon-key-publica-de-prueba',distributorEmailDomain:'distribuidores.appi.invalid',adminLogin:{username:'popups',email:'admin-popups@appi.invalid'},loginAliases:{},offlineDays:7};"
    }));

    await page.route('https://mock.supabase.co/**', route => {
      const url = new URL(route.request().url());
      const cors = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
      if (url.pathname === '/auth/v1/token') {
        return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ access_token: accessToken, refresh_token: 'r', expires_in: 3600, user: { id: USER_ID } }) });
      }
      if (url.pathname === '/functions/v1/consulta-serial') {
        syncBody = route.request().postDataJSON() || {};
        return route.fulfill({
          status: 200,
          headers: cors,
          body: JSON.stringify({
            ok: true,
            periodo: new Date().toLocaleDateString('sv-SE', {timeZone:'America/Argentina/Buenos_Aires'}).slice(0,7),
            idx: { linea: '100', garantiasOrg: '101', garantias: '88' },
            errores: [],
            menu: {},
            linea: {
              filas: [
                ['', '', ''],
                ['Línea Descendente'],
                [''],
                ['DIP Nro : 2-98020174 Nombre y Apellido : SILVIA DEL VALLE TOLEDO Socio : TEST SOCIO Sucursal : 2 - CORDOBA Categoría : 5 - Líder de Equipo Pionero País : Argentina'],
                [''],
                ['Período Consult'],
                ['', '', '', 'Nombre', 'Cat.', 'Teléfono', 'Estado', 'PB Mes Actual', '1°Mes Ant.', '2°Mes Ant.', '3°Mes Ant.', 'Alta', 'Cumpleaños', 'Correo electrónico'],
                ['', '(1)', '1', '[3515551001] GARCIA, MARTA', 'PLA', '3515551001', 'C', '30', '28', '25', '22', '01/02/2020', '20/03', 'marta@correo.com'],
                ['', '(2)', '2', '[3515551002] LOPEZ, CARLOS', 'EMP', '3515551002', 'C', '12', '15', '10', '8', '05/06/2021', '11/09', 'carlos@correo.com']
              ],
              par: [
                { n: 'GARCIA, MARTA', pb: 30 },
                { n: 'LOPEZ, CARLOS', pb: 12 }
              ],
              pb: 42
            },
            garantiasOrg: {
              filas: [
                ['Nombre', 'Dip', 'Presentadas', 'Vencidas', '% Vencidas', 'Pendientes'],
                ['GARCIA, MARTA', '3515551001', '5', '1', '20', '2'],
                ['LOPEZ, CARLOS', '3515551002', '3', '0', '0', '1']
              ]
            },
            garantias: {
              filas: [
                { s: 'HTA69440', u: 'ALONSO, ARTURO ALONSO', t: '0351-4552272', d: 'ANDALUCIA 1936', c: 'X5014', l: 'BARRIO COLON', p: 'PSA VERO', c2: '17/04/2022', v: '17/10/2025', e: '', cn: '' },
                { s: 'HTA69441', u: 'GARCIA, MARTA ELENA', t: '3515551001', d: 'COLON 1200', c: '5000', l: 'CENTRO', p: 'PSA SENIOR', c2: '10/01/2023', v: '10/01/2026', e: 'marta@correo.com', cn: '20/03' }
              ]
            }
          })
        });
      }
      return route.fulfill({ status: 200, headers: cors, body: '[]' });
    });

    await page.addInitScript(() => {
      localStorage.setItem('welcomeSeen', '1');
      localStorage.setItem('appi_tarjetas_auto', '0');
      localStorage.setItem('tutoVisto_v2', '1');
      localStorage.setItem('appi_psa_privado_v2_11111111-1111-4111-8111-111111111111', JSON.stringify({
        center: '02',
        number: '98020174',
        password: 'clave-secreta',
        remember: false
      }));
      localStorage.removeItem('usuarios_garantias');
      localStorage.removeItem('equipoData');
      localStorage.removeItem('appsi_psa_idx');
      localStorage.removeItem('appi_linea_v1');
    });

    await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      APPIAuth.isEnabled=()=>true; APPIAuth.isLocallyAuthorized=()=>true; APPIAuth.userId=()=> '11111111-1111-4111-8111-111111111111'; APPIAuth.currentProfile=()=>({dip:'02-98020174',rol:'usuario'});
      const lock = document.getElementById('lockScreen');
      if (lock) lock.classList.add('hidden');
      const boot = document.getElementById('bootScreen');
      if (boot) { boot.classList.add('gone'); boot.remove(); }
      document.body.classList.remove('appi-login-abierto');
      window.showView('view-equipo');
    });

const res = await page.evaluate(async () => {
      return new Promise(resolve => {
        window.sincronizarTodoPSA(null, { done: (success, info) => {
          const eq = JSON.parse(localStorage.getItem('equipoData') || 'null');
          const garcia = eq && eq.personas.find(p => p.codigo === '3515551001');
          resolve({
            success,
            info,
            accion: (localStorage.getItem('appi_last_sync') || '') ,
            personas: eq ? eq.personas.length : 0,
            garcia: garcia ? { ...garcia, garantias: garcia.garantias || null } : null,
            stored: JSON.parse(localStorage.getItem('usuarios_garantias') || '[]'),
            idx: JSON.parse(localStorage.getItem('appsi_psa_idx') || 'null'),
            lineaDias: JSON.parse(localStorage.getItem('appi_linea_v1') || 'null')
          });
        } });
      });
    });

    expect(res.success).toBe(true);
    expect(res.personas).toBe(2);
    expect(res.garcia).toEqual(expect.objectContaining({
      nivel: 1, codigo: '3515551001', nombre: 'GARCIA, MARTA', cat: 'PLA', tel: '3515551001', estado: 'C',
      pnAct: 30, m1: 28, m2: 25, m3: 22,
      email: 'marta@correo.com',
      garantias: { presentadas: 5, vencidas: 1, porcVencidas: 20, pendientes: 2 }
    }));
    expect(res.stored.length).toBe(2);
    expect(res.stored[0].serie).toBe('HTA69440');
    expect(res.stored[1].email).toBe('marta@correo.com');
    expect(res.idx).toEqual({ linea: '100', garantiasOrg: '101', garantias: '88' });
    expect(res.lineaDias && res.lineaDias.dias).toBeTruthy();
  });

  test('sin garantías se pide conectar MI PSA y no hay zona para subir Excel', async ({ page }) => {
    await page.route('**/auth-config.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: "window.APPI_AUTH={enabled:true,url:'https://mock.supabase.co',anonKey:'anon-key-publica-de-prueba',distributorEmailDomain:'distribuidores.appi.invalid',adminLogin:{username:'popups',email:'admin-popups@appi.invalid'},loginAliases:{},offlineDays:7};"
    }));

    await page.addInitScript(() => {
      localStorage.setItem('welcomeSeen', '1');
      localStorage.setItem('appi_tarjetas_auto', '0');
      localStorage.setItem('tutoVisto_v2', '1');
      localStorage.removeItem('usuarios_garantias');
    });

    await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      APPIAuth.isEnabled=()=>true; APPIAuth.isLocallyAuthorized=()=>true; APPIAuth.userId=()=> '11111111-1111-4111-8111-111111111111'; APPIAuth.currentProfile=()=>({dip:'02-9802014',rol:'usuario'});
      const lock = document.getElementById('lockScreen');
      if (lock) lock.classList.add('hidden');
      const boot = document.getElementById('bootScreen');
      if (boot) { boot.classList.add('gone'); boot.remove(); }
      document.body.classList.remove('appi-login-abierto');
      window.showView('view-usuarios');
    });

    const uploadCard = page.locator('#usuariosUploadCard');
    await expect(uploadCard).toBeVisible();
    await expect(uploadCard).toContainText('Garantías y Usuarios');
    await expect(uploadCard).toContainText('conectar tu cuenta');
    await expect(uploadCard.locator('#btnSyncPSAAuto')).toBeVisible();
    await expect(page.locator('#usuariosDropZone')).toHaveCount(0);
    await expect(uploadCard).not.toContainText('Excel');
    await expect(uploadCard).not.toContainText('Elegir archivo');
  });

  test('Usuarios oculta el banner manual y mantiene la sincronización automática de PSA', async ({ page }) => {
    let syncCallCount = 0;

    await page.route('**/auth-config.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: "window.APPI_AUTH={enabled:true,url:'https://mock.supabase.co',anonKey:'anon-key-publica-de-prueba',distributorEmailDomain:'distribuidores.appi.invalid',adminLogin:{username:'popups',email:'admin-popups@appi.invalid'},loginAliases:{},offlineDays:7};"
    }));

    await page.route('https://mock.supabase.co/**', route => {
      const url = new URL(route.request().url());
      const cors = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
      if (url.pathname === '/functions/v1/consulta-serial') {
        syncCallCount++;
        return route.fulfill({
          status: 200,
          headers: cors,
          body: JSON.stringify({
            ok: true,
            total: 1,
            filas: [{
              s: 'PSA999',
              u: 'LOPEZ, CARLOS',
              t: '3515559999',
              d: 'SAN MARTIN 100',
              c: '5000',
              l: 'CENTRO',
              p: 'PSA VERO',
              c2: '01/01/2023',
              v: '01/01/2026'
            }]
          })
        });
      }
      return route.fulfill({ status: 200, headers: cors, body: '[]' });
    });

    await page.addInitScript(() => {
      localStorage.setItem('welcomeSeen', '1');
      localStorage.setItem('appi_tarjetas_auto', '0');
      localStorage.setItem('tutoVisto_v2', '1');
      localStorage.setItem('appi_psa_privado_v2_11111111-1111-4111-8111-111111111111', JSON.stringify({
        center: '02',
        number: '9802014',
        password: 'clave-secreta',
        remember: true
      }));
      localStorage.setItem('lastUpdate_garantias', Date.now().toString());
    });

    await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      APPIAuth.isEnabled=()=>true;APPIAuth.isLocallyAuthorized=()=>true;APPIAuth.userId=()=> '11111111-1111-4111-8111-111111111111';APPIAuth.currentProfile=()=>({dip:'02-9802014',rol:'usuario'});
      const lock = document.getElementById('lockScreen');
      if (lock) lock.classList.add('hidden');
      const boot = document.getElementById('bootScreen');
      if (boot) { boot.classList.add('gone'); boot.remove(); }
      document.body.classList.remove('appi-login-abierto');
      window.iniciarApp();
      window.showView('view-usuarios');
    });

    // La fecha y el botón manual ya no ocupan lugar en Usuarios: la carga
    // continúa sola con las credenciales guardadas.
    await expect(page.locator('#usuariosMetaBar')).toHaveCount(0);
    await expect(page.locator('#btnUsuariosActualizar')).toHaveCount(0);
    await expect.poll(() => syncCallCount, { timeout: 10000 }).toBeGreaterThan(0);
  });

  test('el desglose semanal/diario muestra delta y acumulado por día', async ({ page }) => {
    await page.route('**/auth-config.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: "window.APPI_AUTH={enabled:true,url:'https://mock.supabase.co',anonKey:'anon-key-publica-de-prueba',distributorEmailDomain:'distribuidores.appi.invalid',adminLogin:{username:'popups',email:'admin-popups@appi.invalid'},loginAliases:{},offlineDays:7};"
    }));

    await page.route('https://mock.supabase.co/**', route => {
      const cors = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
      return route.fulfill({ status: 200, headers: cors, body: '[]' });
    });

    await page.addInitScript(() => {
      localStorage.setItem('welcomeSeen', '1');
      localStorage.setItem('appi_tarjetas_auto', '0');
      localStorage.setItem('tutoVisto_v2', '1');
      localStorage.removeItem('equipoData');
      localStorage.removeItem('usuarios_garantias');
    });

    await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      const lock = document.getElementById('lockScreen');
      if (lock) lock.classList.add('hidden');
      const boot = document.getElementById('bootScreen');
      if (boot) { boot.classList.add('gone'); boot.remove(); }
      document.body.classList.remove('appi-login-abierto');
      window.showView('view-equipo');
    });

    const res = await page.evaluate(() => {
      // Mismo criterio que la app: fecha por Buenos Aires. Con la fecha en
      // UTC, la noche del día 1 el período escrito no coincide con el que
      // la app está leyendo y el test se cae en esa franja horaria.
      const fecha = window.appiFechaBA();
      const anio = fecha.slice(0, 4);
      const mes = fecha.slice(5, 7);
      const clave = d => anio + '-' + mes + '-' + String(d).padStart(2, '0');
      const hoy = parseInt(fecha.slice(8, 10), 10);
      const ayer = hoy === 1 ? 1 : hoy - 1;
      const store = {
        periodo: anio + '-' + mes,
        dias: {}
      };
      if (ayer !== hoy) {
        store.dias[clave(ayer)] = {
          total: 20,
          porD: { 'GARCIA, MARTA': 12, 'LOPEZ, CARLOS': 8 },
          cambios: [],
          esInicial: true,
          ultima: new Date().toISOString()
        };
      }
      store.dias[clave(hoy)] = {
        total: 28,
        porD: { 'GARCIA, MARTA': 17, 'LOPEZ, CARLOS': 11 },
        cambios: [
          { n: 'GARCIA, MARTA', pb: 5 },
          { n: 'LOPEZ, CARLOS', pb: 3 }
        ],
        ultima: new Date().toISOString()
      };
      localStorage.setItem('appi_linea_v1', JSON.stringify(store));
      window.abrirModalDetallePB();
      const modalBody = document.getElementById('modalBody');
      const texto = modalBody ? modalBody.innerText : '';
      return {
        texto,
        tieneAcumuladoHoy: /acum\. 28\.0/.test(texto),
        tieneDeltaHoy: /8\.0 PB/.test(texto)
      };
    });

    expect(res.tieneDeltaHoy).toBe(true);
    expect(res.tieneAcumuladoHoy).toBe(true);
  });

  test('un movimiento de PB detectado (como el que avisa el teléfono) queda en el registro diario del desglose', async ({ page }) => {
    await page.route('**/auth-config.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: "window.APPI_AUTH={enabled:true,url:'https://mock.supabase.co',anonKey:'anon-key-publica-de-prueba',distributorEmailDomain:'distribuidores.appi.invalid',adminLogin:{username:'popups',email:'admin-popups@appi.invalid'},loginAliases:{},offlineDays:7};"
    }));

    await page.route('https://mock.supabase.co/**', route => {
      const cors = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
      return route.fulfill({ status: 200, headers: cors, body: '[]' });
    });

    await page.addInitScript(() => {
      localStorage.setItem('welcomeSeen', '1');
      localStorage.setItem('appi_tarjetas_auto', '0');
      localStorage.setItem('tutoVisto_v2', '1');
      localStorage.removeItem('equipoData');
      localStorage.removeItem('usuarios_garantias');
    });

    await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      const lock = document.getElementById('lockScreen');
      if (lock) lock.classList.add('hidden');
      const boot = document.getElementById('bootScreen');
      if (boot) { boot.classList.add('gone'); boot.remove(); }
      document.body.classList.remove('appi-login-abierto');
      window.showView('view-equipo');
    });

    const res = await page.evaluate(() => {
      // Avisos APAGADOS: el registro diario igual tiene que quedar guardado.
      localStorage.setItem('appi_recordatorios_v1', JSON.stringify({ hab: { pb_mov: false } }));
      // Snapshot anterior del equipo (el detector avisa cuando alguien sube).
      localStorage.setItem('appi_pb_snapshot_distribuidores', JSON.stringify({ '01-1': 8.2 }));
      // Llega el equipo nuevo: JUAN GARCIA subió de 8,2 a 11,4 PB (+3,2).
      window.APPIRecordatorios.detectarMovimientosPB({
        personas: [{ codigo: '01-1', nombre: 'GARCIA, JUAN', pnAct: 11.4 }]
      });
      let claveDia = null;
      const movStore = JSON.parse(localStorage.getItem('appi_pb_mov_v1') || 'null');
      if (movStore && movStore.dias) {
        const claves = Object.keys(movStore.dias);
        if (claves.length) claveDia = claves[claves.length - 1];
      }
      const guardado = !!(claveDia && movStore.dias[claveDia].some(m => /GARCIA/.test(m.n) && Math.abs(m.pb - 3.2) < 0.01 && Math.abs(m.total - 11.4) < 0.01));
      const dayNum = claveDia ? parseInt(claveDia.slice(8, 10), 10) : 1;
      window.abrirModalDetallePB(0);
      const cuerpo = (document.getElementById('modalBody') || { innerText: '' }).innerText;
      const tieneTarjetaDia = new RegExp('3\\.2 PB').test(cuerpo);
      window.abrirDetalleDiaPB(dayNum, 0);
      const detalle = (document.getElementById('modalBody') || { innerText: '' }).innerText;
return {
        guardado,
        tieneTarjetaDia,
        detalleTieneNombre: /GARCIA/.test(detalle),
        detalleTieneDelta: /\+3\.2 PB/.test(detalle),
        detalleTieneTotal: /Total: 11\.4 PB/.test(detalle),
        detalleTieneAcum: /acum\. 11\.4/.test(detalle)
      };
    });

    expect(res.guardado).toBe(true);
    expect(res.tieneTarjetaDia).toBe(true);
    expect(res.detalleTieneNombre).toBe(true);
    expect(res.detalleTieneDelta).toBe(true);
    expect(res.detalleTieneTotal).toBe(true);
    expect(res.detalleTieneAcum).toBe(true);
  });

  test('hoy sin movimientos muestra "Todavía no hay movimientos de PB hoy" y no culpa al usuario', async ({ page }) => {
    await page.route('**/auth-config.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: "window.APPI_AUTH={enabled:true,url:'https://mock.supabase.co',anonKey:'anon-key-publica-de-prueba',distributorEmailDomain:'distribuidores.appi.invalid',adminLogin:{username:'popups',email:'admin-popups@appi.invalid'},loginAliases:{},offlineDays:7};"
    }));

    await page.route('https://mock.supabase.co/**', route => {
      const cors = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
      return route.fulfill({ status: 200, headers: cors, body: '[]' });
    });

    await page.addInitScript(() => {
      localStorage.setItem('welcomeSeen', '1');
      localStorage.setItem('appi_tarjetas_auto', '0');
      localStorage.setItem('tutoVisto_v2', '1');
      localStorage.removeItem('equipoData');
      localStorage.removeItem('usuarios_garantias');
      localStorage.removeItem('appi_linea_v1');
      localStorage.removeItem('appi_pb_mov_v1');
      localStorage.removeItem('appi_pb_snapshot_distribuidores');
    });

    await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      const lock = document.getElementById('lockScreen');
      if (lock) lock.classList.add('hidden');
      const boot = document.getElementById('bootScreen');
      if (boot) { boot.classList.add('gone'); boot.remove(); }
      document.body.classList.remove('appi-login-abierto');
      window.showView('view-equipo');
    });

      const res = await page.evaluate(() => {
        // Hoy por Buenos Aires (igual que la app desde v631): el CI corre en
        // UTC y entre las 00:00 y las 03:00 UTC allá todavía es otro día,
        // con lo que `esHoy` daba false y salía otro texto.
        const hoy = parseInt(window.appiFechaBA().slice(8, 10), 10);
        window.abrirModalDetallePB(0);
      const cuerpo = (document.getElementById('modalBody') || { innerText: '' }).innerText;
      window.abrirDetalleDiaPB(hoy, 0);
      const detalle = (document.getElementById('modalBody') || { innerText: '' }).innerText;
      return {
        cuerpoTieneNeutral: /Todavía no hay movimientos de PB hoy/.test(cuerpo),
        cuerpoNoCulpa: !/No ingresaste este día/.test(cuerpo),
        detalleTieneNeutral: /Todavía no hay movimientos de PB hoy/.test(detalle),
        detalleNoCulpa: !/No ingresaste este día/.test(detalle)
      };
    });

    expect(res.cuerpoTieneNeutral).toBe(true);
    expect(res.cuerpoNoCulpa).toBe(true);
    expect(res.detalleTieneNeutral).toBe(true);
    expect(res.detalleNoCulpa).toBe(true);
  });

  test('volver a traer la línea el mismo día no borra los cambios del día', async ({ page }) => {
    await page.route('**/auth-config.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: "window.APPI_AUTH={enabled:true,url:'https://mock.supabase.co',anonKey:'anon-key-publica-de-prueba',distributorEmailDomain:'distribuidores.appi.invalid',adminLogin:{username:'popups',email:'admin-popups@appi.invalid'},loginAliases:{},offlineDays:7};"
    }));

    await page.route('https://mock.supabase.co/**', route => {
      const cors = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
      return route.fulfill({ status: 200, headers: cors, body: '[]' });
    });

    await page.addInitScript(() => {
      localStorage.setItem('welcomeSeen', '1');
      localStorage.setItem('appi_tarjetas_auto', '0');
      localStorage.setItem('tutoVisto_v2', '1');
      localStorage.removeItem('equipoData');
      localStorage.removeItem('usuarios_garantias');
      localStorage.removeItem('appi_linea_v1');
      localStorage.removeItem('appi_pb_mov_v1');
      localStorage.removeItem('appi_pb_snapshot_distribuidores');
    });

    await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      const lock = document.getElementById('lockScreen');
      if (lock) lock.classList.add('hidden');
      const boot = document.getElementById('bootScreen');
      if (boot) { boot.classList.add('gone'); boot.remove(); }
      document.body.classList.remove('appi-login-abierto');
      window.showView('view-equipo');
    });

    const res = await page.evaluate(() => {
      window.appiFechaBA = function(){ return '2026-03-15'; };
      window.appiPeriodoBA = function(){ return '2026-03'; };
      // Día anterior: GARCIA con 10 PB.
      localStorage.setItem('appi_linea_v1', JSON.stringify({
        periodo: '2026-03',
        dias: { '2026-03-14': { total: 10, porD: { 'GARCIA': 10 }, cambios: [], esInicial: true } }
      }));
      const leer = () => JSON.parse(localStorage.getItem('appi_linea_v1') || 'null').dias['2026-03-15'];
      // Primer traído del día: GARCIA 15 (+5).
      window.appiGuardarLinea([{ n: 'GARCIA', pb: 15 }]);
      const primer = leer();
      // Segundo traído del MISMO día: GARCIA 18 (+8 vs el 14). Antes se borraba.
      window.appiGuardarLinea([{ n: 'GARCIA', pb: 18 }]);
      const segundo = leer();
      return {
        primerCambios: (primer && Array.isArray(primer.cambios) ? primer.cambios : []).length,
        segundoCambios: (segundo && Array.isArray(segundo.cambios) ? segundo.cambios : []).length,
        segundoTotal: segundo && typeof segundo.total === 'number' ? segundo.total : -1,
        garcia8: !!(segundo && Array.isArray(segundo.cambios) && segundo.cambios.some(c => c.n === 'GARCIA' && Math.abs(c.pb - 8) < 0.01))
      };
    });

    expect(res.primerCambios).toBe(1);
    expect(res.segundoCambios).toBe(1);
    expect(res.garcia8).toBe(true);
    expect(res.segundoTotal).toBe(18);
  });

  test('la línea manda: un movimiento detectado no duplica el PB del día', async ({ page }) => {
    await page.route('**/auth-config.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: "window.APPI_AUTH={enabled:true,url:'https://mock.supabase.co',anonKey:'anon-key-publica-de-prueba',distributorEmailDomain:'distribuidores.appi.invalid',adminLogin:{username:'popups',email:'admin-popups@appi.invalid'},loginAliases:{},offlineDays:7};"
    }));

    await page.route('https://mock.supabase.co/**', route => {
      const cors = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
      return route.fulfill({ status: 200, headers: cors, body: '[]' });
    });

    await page.addInitScript(() => {
      localStorage.setItem('welcomeSeen', '1');
      localStorage.setItem('appi_tarjetas_auto', '0');
      localStorage.setItem('tutoVisto_v2', '1');
      localStorage.removeItem('equipoData');
      localStorage.removeItem('usuarios_garantias');
      localStorage.removeItem('appi_linea_v1');
      localStorage.removeItem('appi_pb_mov_v1');
      localStorage.removeItem('appi_pb_snapshot_distribuidores');
    });

    await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      const lock = document.getElementById('lockScreen');
      if (lock) lock.classList.add('hidden');
      const boot = document.getElementById('bootScreen');
      if (boot) { boot.classList.add('gone'); boot.remove(); }
      document.body.classList.remove('appi-login-abierto');
      window.showView('view-equipo');
    });

    const res = await page.evaluate(() => {
      localStorage.setItem('appi_recordatorios_v1', JSON.stringify({ hab: { pb_mov: false } }));
      localStorage.setItem('appi_pb_snapshot_distribuidores', JSON.stringify({ '01-1': 8.2 }));
      // La detección ve a GARCIA subir +3,2 (11,4 PB) → quedará en el registro.
      window.APPIRecordatorios.detectarMovimientosPB({
        personas: [
          { codigo: '01-1', nombre: 'GARCIA', pnAct: 11.4 },
          { codigo: '01-2', nombre: 'LOPEZ', pnAct: 20 }
        ]
      });
      const movStore = JSON.parse(localStorage.getItem('appi_pb_mov_v1') || 'null');
      const clave = Object.keys(movStore.dias)[0];
      const anio = clave.slice(0, 4), mes = clave.slice(5, 7);
      // La línea del día ya tiene a GARCIA con +5 (total día 40): manda ella.
      localStorage.setItem('appi_linea_v1', JSON.stringify({
        periodo: anio + '-' + mes,
        dias: {
          [clave]: {
            total: 40,
            porD: { 'GARCIA': 20, 'LOPEZ': 20 },
            cambios: [{ n: 'GARCIA', pb: 5 }],
            ultima: new Date().toISOString()
          }
        }
      }));
      const dayNum = parseInt(clave.slice(8, 10), 10);
      window.abrirModalDetallePB(0);
      const cuerpo = (document.getElementById('modalBody') || { innerText: '' }).innerText;
      window.abrirDetalleDiaPB(dayNum, 0);
      const detalle = (document.getElementById('modalBody') || { innerText: '' }).innerText;
      return {
        tarjetaLinea: /5\.0 PB/.test(cuerpo),
        noDoble: !/8\.2 PB/.test(cuerpo),
        filaLinea: /\+5\.0 PB/.test(detalle),
        unaSolaFila: (detalle.match(/\+5\.0 PB/g) || []).length === 1,
        sinTotalMov: !/Total: 11\.4 PB/.test(detalle),
        acumLinea: /acum\. 40\.0/.test(cuerpo)
      };
    });

    expect(res.tarjetaLinea).toBe(true);
    expect(res.noDoble).toBe(true);
    expect(res.filaLinea).toBe(true);
    expect(res.unaSolaFila).toBe(true);
    expect(res.sinTotalMov).toBe(true);
    expect(res.acumLinea).toBe(true);
  });

  test('el desglose usa la fecha de Buenos Aires para el mes, el hoy y el detalle del día', async ({ page }) => {
    await page.route('**/auth-config.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: "window.APPI_AUTH={enabled:true,url:'https://mock.supabase.co',anonKey:'anon-key-publica-de-prueba',distributorEmailDomain:'distribuidores.appi.invalid',adminLogin:{username:'popups',email:'admin-popups@appi.invalid'},loginAliases:{},offlineDays:7};"
    }));

    await page.route('https://mock.supabase.co/**', route => {
      const cors = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
      return route.fulfill({ status: 200, headers: cors, body: '[]' });
    });

    await page.addInitScript(() => {
      localStorage.setItem('welcomeSeen', '1');
      localStorage.setItem('appi_tarjetas_auto', '0');
      localStorage.setItem('tutoVisto_v2', '1');
      localStorage.removeItem('equipoData');
      localStorage.removeItem('usuarios_garantias');
      localStorage.removeItem('appi_linea_v1');
      localStorage.removeItem('appi_pb_mov_v1');
      localStorage.removeItem('appi_pb_snapshot_distribuidores');
    });

    await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      const lock = document.getElementById('lockScreen');
      if (lock) lock.classList.add('hidden');
      const boot = document.getElementById('bootScreen');
      if (boot) { boot.classList.add('gone'); boot.remove(); }
      document.body.classList.remove('appi-login-abierto');
      window.showView('view-equipo');
    });

    const res = await page.evaluate(() => {
      // Hoy en Buenos Aires = 15/03/2026 (el dispositivo está en otro mes/día).
      window.appiFechaBA = function(){ return '2026-03-15'; };
      window.appiPeriodoBA = function(){ return '2026-03'; };
      // Línea activa del período BA para que el desglose marque futuro tras el 15.
      localStorage.setItem('appi_linea_v1', JSON.stringify({
        periodo: '2026-03',
        dias: { '2026-03-01': { total: 0, porD: {}, cambios: [], esInicial: true } }
      }));
      window.abrirModalDetallePB(0);
      const cuerpo = (document.getElementById('modalBody') || { innerText: '' }).innerText;
      window.abrirDetalleDiaPB(15, 0);
      const hoy = (document.getElementById('modalBody') || { innerText: '' }).innerText;
      window.abrirDetalleDiaPB(16, 0);
      const maniana = (document.getElementById('modalBody') || { innerText: '' }).innerText;
      return {
        mesBA: /Marzo 2026/.test(cuerpo),
        noMesDispositivo: !/Septiembre 2026/.test(cuerpo),
        diaBA: /Día 15/.test(cuerpo),
        noDiaDispositivo: !/Día 25/.test(cuerpo),
        hoyMarcaBA: /Todavía no hay movimientos de PB hoy/.test(hoy),
        manianaFuturo: /Este día todavía no llegó/.test(maniana)
      };
    });

    expect(res.mesBA).toBe(true);
    expect(res.noMesDispositivo).toBe(true);
    expect(res.diaBA).toBe(true);
    expect(res.noDiaDispositivo).toBe(true);
    expect(res.hoyMarcaBA).toBe(true);
    expect(res.manianaFuturo).toBe(true);
  });

  test('el día con línea sin cambios se completa con el movimiento detectado (no queda en 0.0 PB)', async ({ page }) => {
    await page.route('**/auth-config.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: "window.APPI_AUTH={enabled:true,url:'https://mock.supabase.co',anonKey:'anon-key-publica-de-prueba',distributorEmailDomain:'distribuidores.appi.invalid',adminLogin:{username:'popups',email:'admin-popups@appi.invalid'},loginAliases:{},offlineDays:7};"
    }));

    await page.route('https://mock.supabase.co/**', route => {
      const cors = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
      return route.fulfill({ status: 200, headers: cors, body: '[]' });
    });

    await page.addInitScript(() => {
      localStorage.setItem('welcomeSeen', '1');
      localStorage.setItem('appi_tarjetas_auto', '0');
      localStorage.setItem('tutoVisto_v2', '1');
      localStorage.removeItem('equipoData');
      localStorage.removeItem('usuarios_garantias');
      localStorage.removeItem('appi_linea_v1');
      localStorage.removeItem('appi_pb_mov_v1');
      localStorage.removeItem('appi_pb_snapshot_distribuidores');
    });

    await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      const lock = document.getElementById('lockScreen');
      if (lock) lock.classList.add('hidden');
      const boot = document.getElementById('bootScreen');
      if (boot) { boot.classList.add('gone'); boot.remove(); }
      document.body.classList.remove('appi-login-abierto');
      window.showView('view-equipo');
    });

    const res = await page.evaluate(() => {
      localStorage.setItem('appi_recordatorios_v1', JSON.stringify({ hab: { pb_mov: false } }));
      localStorage.setItem('appi_pb_snapshot_distribuidores', JSON.stringify({ '01-1': 8.2 }));
      window.APPIRecordatorios.detectarMovimientosPB({
        personas: [
          { codigo: '01-1', nombre: 'GARCIA', pnAct: 11.4 },
          { codigo: '01-2', nombre: 'LOPEZ', pnAct: 20 }
        ]
      });
      const movStore = JSON.parse(localStorage.getItem('appi_pb_mov_v1') || 'null');
      const clave = Object.keys(movStore.dias)[0];
      const anio = clave.slice(0, 4), mes = clave.slice(5, 7);
      // La línea del día existe pero sin cambios (PSA atrasado): no la borra.
      localStorage.setItem('appi_linea_v1', JSON.stringify({
        periodo: anio + '-' + mes,
        dias: {
          [clave]: {
            total: 40,
            porD: { 'GARCIA': 20, 'LOPEZ': 20 },
            cambios: [],
            ultima: new Date().toISOString()
          }
        }
      }));
      const dayNum = parseInt(clave.slice(8, 10), 10);
      window.abrirModalDetallePB(0);
      const cuerpo = (document.getElementById('modalBody') || { innerText: '' }).innerText;
      window.abrirDetalleDiaPB(dayNum, 0);
      const detalle = (document.getElementById('modalBody') || { innerText: '' }).innerText;
      return {
        noCero: !/Ingresaste este día · sin cambios de PB/.test(cuerpo),
        filaMov: /\+3\.2 PB/.test(detalle),
        totalMov: /Total: 11\.4 PB/.test(detalle),
        acumLinea: /acum\. 40\.0/.test(cuerpo)
      };
    });

    expect(res.noCero).toBe(true);
    expect(res.filaMov).toBe(true);
    expect(res.totalMov).toBe(true);
    expect(res.acumLinea).toBe(true);
  });

  test('el día inicial del mes se respeta aunque haya movimientos detectados', async ({ page }) => {
    await page.route('**/auth-config.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: "window.APPI_AUTH={enabled:true,url:'https://mock.supabase.co',anonKey:'anon-key-publica-de-prueba',distributorEmailDomain:'distribuidores.appi.invalid',adminLogin:{username:'popups',email:'admin-popups@appi.invalid'},loginAliases:{},offlineDays:7};"
    }));

    await page.route('https://mock.supabase.co/**', route => {
      const cors = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
      return route.fulfill({ status: 200, headers: cors, body: '[]' });
    });

    await page.addInitScript(() => {
      localStorage.setItem('welcomeSeen', '1');
      localStorage.setItem('appi_tarjetas_auto', '0');
      localStorage.setItem('tutoVisto_v2', '1');
      localStorage.removeItem('equipoData');
      localStorage.removeItem('usuarios_garantias');
      localStorage.removeItem('appi_linea_v1');
      localStorage.removeItem('appi_pb_mov_v1');
      localStorage.removeItem('appi_pb_snapshot_distribuidores');
    });

    await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      const lock = document.getElementById('lockScreen');
      if (lock) lock.classList.add('hidden');
      const boot = document.getElementById('bootScreen');
      if (boot) { boot.classList.add('gone'); boot.remove(); }
      document.body.classList.remove('appi-login-abierto');
      window.showView('view-equipo');
    });

    const res = await page.evaluate(() => {
      const hoyBA = window.appiFechaBA();
      const anio = hoyBA.slice(0, 4), mes = hoyBA.slice(5, 7);
      // Día 1 del período con movimientos (aunque esto no suela pasar en vivo).
      localStorage.setItem('appi_pb_mov_v1', JSON.stringify({
        periodo: anio + '-' + mes,
        dias: {
          [anio + '-' + mes + '-01']: [{ n: 'GARCIA', pb: 3.2, total: 11.4, tt: 31.4, ts: Date.now() }]
        }
      }));
      // La línea marcó el día 1 como estado inicial del mes.
      localStorage.setItem('appi_linea_v1', JSON.stringify({
        periodo: anio + '-' + mes,
        dias: {
          [anio + '-' + mes + '-01']: { total: 0, porD: { 'GARCIA': 8.2 }, cambios: [], esInicial: true }
        }
      }));
      window.abrirModalDetallePB(0);
      const cache = window.__dailyPBsCache ? window.__dailyPBsCache[1] : null;
      window.abrirDetalleDiaPB(1, 0);
      const detalle = (document.getElementById('modalBody') || { innerText: '' }).innerText;
      return {
        estadoInicial: !!(cache && cache.estado === 'inicial'),
        itemsVacios: !!(cache && Array.isArray(cache.items) && cache.items.length === 0),
        sinMovDia1: /Estado inicial del mes cargado/.test(detalle),
        sinFilaMov: !/\+3\.2 PB/.test(detalle)
      };
    });

    expect(res.estadoInicial).toBe(true);
    expect(res.itemsVacios).toBe(true);
    expect(res.sinMovDia1).toBe(true);
    expect(res.sinFilaMov).toBe(true);
  });
});

test('la sincronización histórica prioriza las URL directas de PSA y conserva el discovery como respaldo', () => {
  const edge = fs.readFileSync('supabase/functions/consulta-serial/index.ts', 'utf8');
  const html = fs.readFileSync('index.html', 'utf8');
  const deploy = fs.readFileSync('.github/workflows/deploy-consulta-serial.yml', 'utf8');

  expect(edge).toContain("linea: { idx: '69', consulta: 'Línea_Descendente_' }");
  expect(edge).toContain("garantiasOrg: { idx: '34', consulta: 'Garantías_por_Organización' }");
  expect(edge).toContain("ingresos: { idx: '71', consulta: 'Patrocinios_por_Organización_' }");
  expect(edge).toContain("DIP_EXEC + '?idx=' + idx + '&periodo=' + periodo + '&Consulta=' + encL1(consulta)");
  expect(edge).toContain('async function bajarReporteHistorico(');
  expect(edge).toContain("fuente: 'directa' | 'respaldo'");
  expect(edge).toContain('informeCoincidePeriodo(h, periodo)');
  expect(edge).toContain("Deno.env.get('PSA_INGRESOS_IDX')");
  expect(edge).toContain('descubrirCategorias(html)');
  expect(edge).toContain("[/patrocinios?/, /organizacion/]");
  expect(edge).toContain("motor: 'historico-directo-v879'");
  expect(edge).toContain("out.ingresos = { filas, resumen }");

  expect(html).toContain("datasets:['linea','garantiasOrg','ingresos']");
  expect(html).toContain('window.psaSincronizarHistorico=psaSincronizarHistorico');
  expect(html).toContain('idx.linea||idx.garantiasOrg||idx.garantias||idx.ingresos');

  expect(deploy).toContain("'supabase/functions/consulta-serial/**'");
  expect(deploy).toContain('Validar sintaxis de la función segura');
  expect(deploy).toContain('-g "URL directas"');
  expect(deploy).toContain('supabase functions deploy consulta-serial');
  expect(deploy).not.toContain('workflow_run:');
});

test('v927: línea válida actualiza categorías hacia abajo y reemplaza ausentes; errores no falsean fecha', async ({page}) => {
  await page.goto('/index.html', {waitUntil:'domcontentloaded'});
  const result=await page.evaluate(async () => {
    window.APPI_AUTH={url:'https://mock.supabase.co',anonKey:'test'};
    APPIAuth.isEnabled=()=>true;APPIAuth.isLocallyAuthorized=()=>true;APPIAuth.userId=()=> 'cuenta-prueba';APPIAuth.currentProfile=()=>({dip:'02-98020174',rol:'usuario'});APPIConexionPSA.set({center:'02',number:'98020174',password:'dummy'});
    localStorage.setItem('appsi_psa_files',JSON.stringify({linea:true,garantias:false,garantiasOrg:false}));
    const rows=(cat, includeOther) => [
      ['DIP Nro : 2-98020174 Nombre y Apellido : TITULAR Categoría : 5 - Líder de Equipo País : Argentina'],
      ['','Nivel','Nombre','Cat.','Teléfono','Estado','PB Mes Actual','Alta'],
      ['','1','[3515551001] ANA PRUEBA',cat,'3515551111','C','10','01/02/2020'],
      ...(includeOther ? [['','1','[3515551002] JUAN PRUEBA','D','3515552222','C','4','01/02/2020']] : [])
    ];
    let resp=(cat,other,period) => ({ok:true,periodo:period||window.appiPeriodoBA(),idx:{linea:'69'},errores:[],linea:{filas:rows(cat,other),par:[{n:'ANA PRUEBA',pb:10},...(other?[{n:'JUAN PRUEBA',pb:4}]:[])],pb:other?14:10}});
    let reply=resp('L',true); window.psaConsultaEdge=async()=>reply;
    const creds={center:'02',number:'98020174',password:'dummy'};
    const first=await window.sincronizarTodoPSA(creds);
    reply=resp('D',false); const second=await window.sincronizarTodoPSA(creds);
    const updated=JSON.parse(localStorage.getItem('equipoData'));
    const before=JSON.stringify(updated), date=localStorage.getItem('lastUpdate_equipo');
    reply=resp('L',true,'2001-01'); const invalid=await window.sincronizarTodoPSA(creds);
    return {first,second,cat:updated.personas[0].cat,names:updated.personas.map(x=>x.nombre),verified:updated.verificadaPSA,invalid,unchanged:before===localStorage.getItem('equipoData'),sameDate:date===localStorage.getItem('lastUpdate_equipo'),error:localStorage.getItem('appi_linea_estado')};
  });
  expect(result.first).toBe(true); expect(result.second).toBe(true); expect(result.cat).toBe('D');
  expect(result.names).toEqual(['ANA PRUEBA']); expect(result.verified.periodo).toMatch(/^\d{4}-\d{2}$/);
  expect(result.invalid).toBe(false); expect(result.unchanged).toBe(true); expect(result.sameDate).toBe(true);
  expect(result.error).toContain('período');
});

test('v927: una descarga parcial avisa y no presenta línea como actualizada', async ({page}) => {
  await page.goto('/index.html', {waitUntil:'domcontentloaded'});
  const result=await page.evaluate(async () => {
    window.APPI_AUTH={url:'https://mock.supabase.co',anonKey:'test'};
    APPIAuth.isEnabled=()=>true;APPIAuth.isLocallyAuthorized=()=>true;APPIAuth.userId=()=> 'cuenta-prueba';APPIAuth.currentProfile=()=>({dip:'02-98020174',rol:'usuario'});APPIConexionPSA.set({center:'02',number:'98020174',password:'dummy'});
    localStorage.setItem('appsi_psa_files',JSON.stringify({linea:true,garantias:true,garantiasOrg:false}));
    window.psaConsultaEdge=async()=>({ok:true,periodo:window.appiPeriodoBA(),idx:{},errores:[],linea:null,garantias:{filas:[{u:'CLIENTE PRUEBA',s:'ABC123',t:'3515551111'}]}});
    let info=''; const ok=await window.sincronizarTodoPSA({center:'02',number:'98020174',password:'dummy'},{done:(_ok,s)=>info=s});
    return {ok,info,estado:localStorage.getItem('appi_linea_estado')};
  });
  expect(result.ok).toBe(true); expect(result.info).toContain('Línea:'); expect(result.estado).toContain('Línea:');
});

test('v932: última línea reemplaza equipo aunque tenga menos de la mitad', async ({page}) => {
  await page.goto('/index.html', {waitUntil:'domcontentloaded'});
  const r=await page.evaluate(async()=>{
    window.APPI_AUTH={url:'https://mock.supabase.co',anonKey:'test'};
    APPIAuth.isEnabled=()=>true;APPIAuth.isLocallyAuthorized=()=>true;APPIAuth.userId=()=> 'cuenta-prueba';APPIAuth.currentProfile=()=>({dip:'02-98020174',rol:'usuario'});APPIConexionPSA.set({center:'02',number:'98020174',password:'dummy'});
    localStorage.setItem('appsi_psa_files',JSON.stringify({linea:true,garantias:false,garantiasOrg:false}));
    const equipo={titular:{nombre:'Titular'},personas:Array.from({length:20},(_,i)=>({nombre:'Persona '+i,codigo:String(i),nivel:1,cat:'D'})),raices:[],fechaCarga:1};
    localStorage.setItem('equipoData',JSON.stringify(equipo)); window.loadEquipoFromStorage();
    const filas=[['DIP Nro : 2-98020174 Nombre y Apellido : TITULAR Categoría : 5 - Líder País : Argentina'],['','Nivel','Nombre','Cat.','Teléfono','Estado','PB Mes Actual','Alta'],['','1','[3515551001] ANA PRUEBA','D','3515551111','C','10','01/02/2020']];
    window.psaConsultaEdge=async()=>({ok:true,periodo:window.appiPeriodoBA(),idx:{linea:'69'},errores:[],linea:{filas,par:[{n:'ANA PRUEBA',pb:10}],pb:10}});
    const ok=await window.sincronizarTodoPSA({center:'02',number:'98020174',password:'dummy'});
    window.showView('view-equipo'); window.renderEquipo();
    return {ok,count:JSON.parse(localStorage.getItem('equipoData')).personas.length,alerta:localStorage.getItem('appi_linea_estado'),meta:document.querySelector('#equipoMetaFecha').textContent};
  });
  expect(r.ok).toBe(true);expect(r.count).toBe(1);expect(r.alerta).toBeNull();
});

test('v929: simulación 20 filas incluyendo titular y 19 distribuidores actualiza equipo', async ({page}) => {
  await page.goto('/index.html',{waitUntil:'domcontentloaded'});
  const res=await page.evaluate(async()=>{
    window.APPI_AUTH={url:'https://mock.supabase.co',anonKey:'test'};
    APPIAuth.isEnabled=()=>true;APPIAuth.isLocallyAuthorized=()=>true;APPIAuth.userId=()=> 'cuenta-prueba';APPIAuth.currentProfile=()=>({dip:'02-9999999',rol:'usuario'});APPIConexionPSA.set({center:'02',number:'9999999',password:'dummy'});
    localStorage.setItem('appsi_psa_files',JSON.stringify({linea:true,garantias:false,garantiasOrg:false}));
    const previo={titular:{nombre:'TITULAR PRUEBA'},personas:Array.from({length:21},(_,i)=>({id:i,nombre:'ANTERIOR '+i,codigo:'02-'+i,nivel:1,cat:'D'})),raices:[],fechaCarga:1};
    localStorage.setItem('equipoData',JSON.stringify(previo));window.loadEquipoFromStorage();
    const filas=[['DIP Nro : 02-9999999 Nombre y Apellido : TITULAR PRUEBA Categoría : L País : Argentina'],
      ['', '', '', 'Nombre','Cat.','Teléfono','Estado','PB Mes Actual','1°Mes Ant.','2°Mes Ant.','3°Mes Ant.','Alta','Cumpleaños','Correo electrónico'],
      ['', '', '0','TITULAR PRUEBA','L','','C','5','0','0','0','','',''],
      ...Array.from({length:19},(_,i)=>['','('+(i+1)+')','1','[02-'+String(1000000+i)+'] PERSONA '+i+' [AR-B]',i===0?'DJ':'D','','C',String(i),'0','0','0','','',''])];
    const par=Array.from({length:19},(_,i)=>({n:'PERSONA '+i,pb:i}));
    window.psaConsultaEdge=async()=>({ok:true,periodo:window.appiPeriodoBA(),idx:{linea:'69'},errores:[],linea:{filas,par,pb:171}});
    const ok=await window.sincronizarTodoPSA({center:'02',number:'9999999',password:'dummy'});
    const equipo=JSON.parse(localStorage.getItem('equipoData'));
    return {ok,count:equipo.personas.length,cat:equipo.personas[0].cat,estado:localStorage.getItem('appi_linea_estado'),verified:!!equipo.verificadaPSA};
  });
  expect(res).toMatchObject({ok:true,count:19,cat:'DJ',estado:null,verified:true});
});


test('v932: tabla actual manda aun con lectura auxiliar 19/20 y excluye filas posteriores a TOTALES', async ({page}) => {
  await page.goto('/index.html',{waitUntil:'domcontentloaded'});
  const r=await page.evaluate(async()=>{
    window.APPI_AUTH={url:'https://mock.supabase.co',anonKey:'test'};
    APPIAuth.isEnabled=()=>true;APPIAuth.isLocallyAuthorized=()=>true;APPIAuth.userId=()=> 'cuenta-prueba';APPIAuth.currentProfile=()=>({dip:'02-9999999',rol:'usuario'});APPIConexionPSA.set({center:'02',number:'9999999',password:'dummy'});
    localStorage.setItem('appsi_psa_files',JSON.stringify({linea:true,garantias:false,garantiasOrg:false}));
    localStorage.setItem('equipoData',JSON.stringify({titular:{nombre:'TITULAR'},personas:Array.from({length:21},(_,i)=>({id:i,nombre:'ANTERIOR '+i,codigo:'02-'+i,nivel:1,cat:'D'})),raices:[],fechaCarga:1}));loadEquipoFromStorage();
    const filas=[['DIP Nro : 02-9999999 Nombre y Apellido : TITULAR PRUEBA Categoría : L País : Argentina'],['','Nivel','Nombre','Cat.','Teléfono','Estado','PB Mes Actual','Alta','Cumpleaños'],
      ...Array.from({length:19},(_,i)=>['','1','[02-'+String(1000000+i)+'] '+(i===0?'OSES, CANDELA':'PERSONA '+i),'DJ','','C',i===0?'7':'0','','27-nov']),
      ['','','','','TOTALES','','7'],['','1','[02-8888888] PIE DE INFORME','D','','C','0']];
    const par=Array.from({length:20},(_,i)=>({n:'PAR AUXILIAR '+i,pb:0}));
    window.psaConsultaEdge=async()=>({ok:true,periodo:window.appiPeriodoBA(),idx:{},errores:[],linea:{filas,par,pb:0}});
    const ok=await sincronizarTodoPSA({center:'02',number:'9999999',password:'dummy'});
    const eq=JSON.parse(localStorage.getItem('equipoData'));
    return {ok,n: eq.personas.length, nombres:eq.personas.map(p=>p.nombre),cat:eq.personas[0].cat,pb:eq.personas[0].pnAct,estado:localStorage.getItem('appi_linea_estado')};
  });
  expect(r.ok).toBe(true);expect(r.n).toBe(19);expect(r.nombres).toContain('OSES, CANDELA');expect(r.nombres).not.toContain('PIE DE INFORME');expect(r.cat).toBe('DJ');expect(r.pb).toBe(7);expect(r.estado).toBeNull();
});

test('v932: filtro anterior invisible vuelve a Todos', async({page})=>{
 await page.goto('/index.html',{waitUntil:'domcontentloaded'});
 const r=await page.evaluate(()=>{equipoData={titular:{nombre:'TITULAR'},personas:[{id:1,nombre:'OSES, CANDELA',codigo:'8-25000063',cat:'DJ',nivel:1,pnAct:0,hijos:[]}],raices:[]};equipoFilterCat='activos';equipoActiveTab='lista';renderEquipo();return {filtro:equipoFilterCat,html:document.getElementById('personListWrap').textContent}});
 expect(r.filtro).toBe('all');expect(r.html).toContain('OSES, CANDELA');
});
