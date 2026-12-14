const { test, expect } = require('@playwright/test');

const USER_A = '11111111-1111-4111-8111-111111111111';
const USER_B = '22222222-2222-4222-8222-222222222222';
const USER_ADMIN = '33333333-3333-4333-8333-333333333333';

function tokenFor(sub) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ sub, exp: Math.floor(Date.now() / 1000) + 3600, email: `${sub}@test` })).toString('base64url');
  return `${header}.${payload}.firma`;
}

async function mockSupabase(page) {
  const cloud = new Map([[USER_A, new Map()], [USER_B, new Map()], [USER_ADMIN, new Map()]]);
  const passwordChanges = [];
  const pendingRequests = [];
  let whatsapp = '5493515551234';
  let offline = false;
  const profiles = {
    [USER_A]: { user_id: USER_A, username: null, dip: '02-9802014', sucursal: '02', numero_distribuidor: '9802014', nombre: 'Distribuidor A', socio_nombre: null, rol: 'usuario', activo: true, debe_cambiar_password: false, membresia_meses: 1, membresia_inicio: new Date().toISOString(), membresia_vence: new Date(Date.now()+30*86400000).toISOString() },
    [USER_B]: { user_id: USER_B, username: null, dip: '03-1234567', sucursal: '03', numero_distribuidor: '1234567', nombre: 'Distribuidor B', socio_nombre: null, rol: 'usuario', activo: true, debe_cambiar_password: false, membresia_meses: 3, membresia_inicio: new Date().toISOString(), membresia_vence: new Date(Date.now()+90*86400000).toISOString() },
    [USER_ADMIN]: { user_id: USER_ADMIN, username: 'popups', dip: null, sucursal: null, numero_distribuidor: null, nombre: 'POPUPS', socio_nombre: null, rol: 'admin', activo: true, debe_cambiar_password: false }
  };
  const cors = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };

  await page.route('**/auth-config.js', route => route.fulfill({
    contentType: 'application/javascript',
    body: `window.APPI_AUTH={enabled:true,url:'https://mock.supabase.co',anonKey:'anon-key-publica-de-prueba-1234567890',distributorEmailDomain:'distribuidores.appi.invalid',adminLogin:{username:'popups',email:'admin-popups@appi.invalid'},loginAliases:{},offlineDays:7};`
  }));

  await page.route('https://mock.supabase.co/**', async route => {
    const request = route.request();
    if (offline) return route.abort('internetdisconnected');
    const url = new URL(request.url());
    const authorization = request.headers().authorization || '';
    const access = authorization.replace(/^Bearer\s+/i, '');
    let sub = '';
    try { sub = JSON.parse(Buffer.from(access.split('.')[1] || '', 'base64url').toString()).sub || ''; } catch (_) {}

    if (url.pathname === '/auth/v1/token' && url.searchParams.get('grant_type') === 'password') {
      const body = request.postDataJSON();
      const target = body.email.startsWith('dip-02-9802014@') ? USER_A : body.email.startsWith('dip-03-1234567@') ? USER_B : body.email === 'admin-popups@appi.invalid' ? USER_ADMIN : '';
      if (!target || body.password !== 'Clave1234') return route.fulfill({ status: 400, headers: cors, body: JSON.stringify({ error: 'Credenciales incorrectas' }) });
      return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ access_token: tokenFor(target), refresh_token: `refresh-${target}`, expires_in: 3600, token_type: 'bearer', user: { id: target } }) });
    }

    if (url.pathname === '/auth/v1/user' && request.method() === 'PUT') {
      passwordChanges.push(request.postDataJSON().password);
      return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ id: sub }) });
    }
    if (url.pathname === '/auth/v1/logout') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' }, body: '' });

    if (url.pathname === '/functions/v1/solicitud-cuenta') {
      const body = request.postDataJSON();
      if (body.action === 'config') return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ whatsapp }) });
      const created = { id: `request-${pendingRequests.length+1}`, nombre: body.nombre, socio_nombre: body.socio_nombre || null, dip: '04-7654321', sucursal: '04', numero_distribuidor: '7654321', telefono: String(body.telefono).replace(/\D/g,''), estado: 'pendiente', created_at: new Date().toISOString() };
      pendingRequests.push(created);
      return route.fulfill({ status: 201, headers: cors, body: JSON.stringify({ ok: true, request_id: created.id, whatsapp_url: `https://wa.me/${whatsapp}?text=solicitud` }) });
    }

    if (url.pathname === '/functions/v1/admin-distribuidores') {
      const body = request.postDataJSON();
      if (sub !== USER_ADMIN) return route.fulfill({ status: 403, headers: cors, body: JSON.stringify({ error: 'Se requiere una cuenta administradora.' }) });
      if (body.action === 'list') return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ users: Object.values(profiles) }) });
      if (body.action === 'list_requests') return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ requests: pendingRequests }) });
      if (body.action === 'get_settings') return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ whatsapp }) });
      if (body.action === 'membership_stats') return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ total_revenue: 15000, monthly_revenue: 5000, active_users: 2, grace_period_users: 0, expired_users: 0 }) });
      if (body.action === 'ensure_membership') return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ membership: { user_id: body.user_id, status: 'active' } }) });
      if (body.action === 'set_grace_period') return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ membership: { user_id: body.user_id, status: 'grace_period', grace_period_until: body.grace_period_until } }) });
      if (body.action === 'register_membership_payment') return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ ok: true, expires_at: new Date(Date.now()+30*86400000).toISOString() }) });
      if (body.action === 'set_whatsapp') { whatsapp=body.numero; return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ whatsapp }) }); }
      if (body.action === 'set_membership') { const user=profiles[body.user_id];user.membresia_meses=body.membership_months;user.membresia_vence=new Date(Date.now()+body.membership_months*30*86400000).toISOString();return route.fulfill({status:200,headers:cors,body:JSON.stringify({user})}); }
      if (body.action === 'delete_user') { delete profiles[body.user_id];return route.fulfill({status:200,headers:cors,body:'{"ok":true}'}); }
      return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ ok: true }) });
    }

    if (url.pathname === '/rest/v1/appi_perfiles') {
      return route.fulfill({ status: 200, headers: cors, body: JSON.stringify(profiles[sub] ? [profiles[sub]] : []) });
    }
    if (url.pathname === '/rest/v1/rpc/appi_confirmar_cambio_password') {
      if(profiles[sub])profiles[sub].debe_cambiar_password=false;
      return route.fulfill({ status: 200, headers: cors, body: '{}' });
    }

    if (url.pathname === '/rest/v1/appi_datos' && request.method() === 'GET') {
      const rows = [...(cloud.get(sub) || new Map()).entries()].map(([data_key, data]) => ({ data_key, data, updated_at: new Date().toISOString() }));
      return route.fulfill({ status: 200, headers: cors, body: JSON.stringify(rows) });
    }

    if (url.pathname === '/rest/v1/appi_datos' && request.method() === 'POST') {
      const rows = request.postDataJSON();
      for (const row of rows) cloud.get(row.user_id).set(row.data_key, row.data);
      return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' }, body: '' });
    }

    if (url.pathname === '/rest/v1/appi_datos' && request.method() === 'DELETE') {
      cloud.get(sub)?.delete(url.searchParams.get('data_key')?.replace(/^eq\./, ''));
      return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' }, body: '' });
    }

    return route.fulfill({ status: 404, headers: cors, body: JSON.stringify({ error: 'Ruta simulada no encontrada' }) });
  });
  return { cloud, profiles, passwordChanges, pendingRequests, setOffline(value) { offline = value; } };
}

async function login(page, dip) {
  await page.locator('#distributorInput').fill(dip);
  await page.locator('#distributorPassword').fill('Clave1234');
  await page.locator('#btnDistributorLogin').click();
  await expect(page.locator('#view-home')).toHaveClass(/active/);
  await expect(page.locator('#lockScreen')).toHaveClass(/hidden/);
}

test('en escritorio los botones del login reciben el clic', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await mockSupabase(page);
  await page.goto('/index.html', { waitUntil: 'networkidle' });
  await expect(page.locator('#distributorLoginPanel')).toBeVisible();
  await expect(page.locator('#btnDistributorLogin')).toBeVisible();
  await expect(page.locator('#loginTabCreate')).toBeVisible();
  await expect(page.locator('#loginCreateHint')).toBeVisible();
  await expect(page.locator('#loginCreateHint')).toContainText('¿Es tu primera vez?');
  const createVisual = await page.locator('#loginTabCreate').evaluate(button => ({
    background: getComputedStyle(button).backgroundImage,
    badge: getComputedStyle(button, '::before').content,
    animationCount: getComputedStyle(button).animationIterationCount
  }));
  expect(createVisual.background).toContain('linear-gradient');
  expect(createVisual.badge).toContain('NUEVO');
  expect(createVisual.animationCount).toBe('3');

  const hit = await page.evaluate(() => {
    const btn = document.getElementById('btnDistributorLogin');
    const lock = document.getElementById('lockScreen');
    const r = btn.getBoundingClientRect();
    const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return {
      pointerEvents: getComputedStyle(lock).pointerEvents,
      hitIsButton: !!(el && (el.id === 'btnDistributorLogin' || el.closest('#btnDistributorLogin')))
    };
  });
  expect(hit.pointerEvents).toBe('auto');
  expect(hit.hitIsButton).toBe(true);

  // Aunque un estilo viejo deje el overlay en none, el botón tiene que seguir vivo.
  await page.evaluate(() => {
    const lock = document.getElementById('lockScreen');
    lock.style.setProperty('pointer-events', 'none', 'important');
  });
  const stillHits = await page.evaluate(() => {
    const btn = document.getElementById('btnDistributorLogin');
    const r = btn.getBoundingClientRect();
    const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !!(el && (el.id === 'btnDistributorLogin' || el.closest('#btnDistributorLogin')));
  });
  expect(stillHits).toBe(true);

  await page.locator('#btnDistributorLogin').click();
  await expect(page.locator('#loginError')).toBeVisible();
  await expect(page.locator('#loginError')).toContainText(/sucursal|contraseña|distribuidor/i);

  await page.locator('#loginTabCreate').click();
  await expect(page.locator('#loginTabCreate')).toHaveClass(/active/);
  await expect(page.locator('#loginCreateHint')).toBeHidden();
  await expect(page.locator('#loginCreatePane')).toBeVisible();
  await expect(page.locator('#btnRequestAccount')).toBeVisible();
});

test('cada distribuidor sincroniza y ve únicamente sus datos', async ({ page }) => {
  const backend = await mockSupabase(page);
  const { cloud } = backend;
  await page.goto('/index.html', { waitUntil: 'networkidle' });

  await expect(page.locator('#distributorLoginPanel')).toBeVisible();
  await expect(page.locator('#legacyActivationPanel')).toHaveCount(0);
  await login(page, '029802014');
  const ownership=await page.evaluate(()=>{
    const check=value=>{try{return validarTitularContraCuenta(value)}catch(error){return false}};
    return {
      ownNumber:check({dip:'9802014',sucursal:'02'}),
      ownFull:check({dip:'02-9802014',sucursal:'Sucursal comercial 77'}),
      ownEquivalentBranch:check({dip:'9802014',sucursal:'002'}),
      wrongNumber:check({dip:'7654321',sucursal:'04'}),
      wrongBranch:check({dip:'9802014',sucursal:'03'}),
      parsedDip:digitosIdentidad(extraerDipTitular('D.I.P. Nro.: 02 / 9802014 Nombre y Apellido: María Pérez')),
      parsedSplitDip:digitosIdentidad(extraerDipTitular('DIP N°:', '02-9802014')),
      staleProfileFields:compararTitularConPerfil(
        {dip:'9802014',sucursal:'02'},
        {dip:'02-9802014',sucursal:'99',numero_distribuidor:'029802014'}
      ).ok,
      realReportFormat:compararTitularConPerfil(
        {dip:'2-98020174',sucursal:'2 - CORDOBA'},
        {dip:'02-98020174',sucursal:'02',numero_distribuidor:'98020174'}
      ).ok
    };
  });
  expect(ownership).toEqual({
    ownNumber:true,
    ownFull:true,
    ownEquivalentBranch:true,
    wrongNumber:false,
    wrongBranch:false,
    parsedDip:'029802014',
    parsedSplitDip:'029802014',
    staleProfileFields:true,
    realReportFormat:true
  });
  await page.evaluate(() => APPIAuth.changePassword('NuevaClave2026!'));
  expect(backend.passwordChanges).toEqual(['NuevaClave2026!']);

  await page.evaluate(userId => {
    localStorage.setItem('presu_2026_7', JSON.stringify({ ingresos: 1000, propietario: 'A' }));
    localStorage.setItem(`appi_cal_tareas_v1_${userId}`, JSON.stringify({ '2026-08-17': [{ id: 1, texto: 'Demo', done: false }] }));
    localStorage.setItem(`appi_porque_v1_${userId}`, JSON.stringify({ niveles: ['Mi familia'] }));
  }, USER_A);
  await page.evaluate(() => APPIDataSync.syncNow(true));
  expect(cloud.get(USER_A).has('presu_2026_7')).toBe(true);
  expect(cloud.get(USER_A).has(`appi_cal_tareas_v1_${USER_A}`)).toBe(true);
  expect(cloud.get(USER_A).has(`appi_porque_v1_${USER_A}`)).toBe(true);

  backend.setOffline(true);
  // Sin networkidle: con el backend caído la app reintenta y la red nunca
  // se queda 500 ms en silencio, así que la espera se iba hasta el timeout.
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('#view-home')).toHaveClass(/active/);
  await expect(page.locator('#distributorLoginPanel')).toBeHidden();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('presu_2026_7')).propietario)).toBe('A');
  backend.setOffline(false);

  await page.evaluate(() => APPIDataSync.logoutAndLock({ removeCache: false }));
  expect(await page.evaluate(() => localStorage.getItem('presu_2026_7'))).toBeNull();
  await page.reload({ waitUntil: 'networkidle' });
  await login(page, '03-1234567');

  expect(await page.evaluate(() => localStorage.getItem('presu_2026_7'))).toBeNull();
  expect(cloud.get(USER_B).has('presu_2026_7')).toBe(false);
  expect(await page.evaluate(() => APPIAuth.currentProfile().dip)).toBe('03-1234567');
});

test('titular y socio eligen su identidad y separan el espacio personal', async ({ page }) => {
  const backend=await mockSupabase(page);
  backend.profiles[USER_A].nombre='María Pérez';
  backend.profiles[USER_A].socio_nombre='Juan Gómez';
  backend.cloud.get(USER_A).set('presu_2099_0',{value:JSON.stringify({propietario:'titular'})});
  backend.cloud.get(USER_A).set('persona_socio__presu_2099_0',{value:JSON.stringify({propietario:'socio'})});
  await page.goto('/index.html',{waitUntil:'networkidle'});
  await page.locator('#distributorInput').fill('02-9802014');
  await page.locator('#distributorPassword').fill('Clave1234');
  await page.locator('#btnDistributorLogin').click();
  await expect(page.locator('#personChoiceOverlay')).toBeVisible();
  await expect(page.locator('[data-person-type="titular"]')).toContainText('María Pérez');
  await expect(page.locator('[data-person-type="socio"]')).toContainText('Juan Gómez');
  await page.locator('[data-person-type="socio"]').click();
  await expect(page.locator('#lockScreen')).toHaveClass(/hidden/);
  await expect(page.locator('#homeGreeting')).toHaveText('Hola Juan 👋');
  expect(await page.evaluate(()=>APPIAuth.activePerson())).toEqual({tipo:'socio',nombre:'Juan Gómez'});
  await expect.poll(()=>page.evaluate(async()=>{const dbs=await indexedDB.databases();return dbs.map(db=>db.name).includes(`appi-historico-v1-${APPIAuth.userId()}-socio`)})).toBe(true);
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('presu_2099_0')).propietario)).toBe('socio');
  expect(await page.evaluate(()=>({personal:APPIDataSync.cloudDataKey('appi_keep_notas'),shared:APPIDataSync.cloudDataKey('equipoData'),acciones:APPIDataSync.cloudDataKey('appi_acciones_v1_x')}))).toEqual({personal:'persona_socio__appi_keep_notas',shared:'equipoData',acciones:'appi_acciones_v1_x'});
  expect(await page.evaluate(()=>APPIDataSync.isSharedKey('appi_acciones_v1_x'))).toBe(true);
  await page.evaluate(()=>{
    localStorage.setItem('appi_keep_notas',JSON.stringify([{id:1,texto:'Nota del socio'}]));
    localStorage.setItem('equipoData',JSON.stringify({titular:null,personas:[],raices:[]}));
  });
  await page.evaluate(()=>APPIDataSync.syncNow(true));
  expect(backend.cloud.get(USER_A).has('persona_socio__appi_keep_notas')).toBe(true);
  expect(backend.cloud.get(USER_A).has('equipoData')).toBe(true);
  backend.cloud.get(USER_A).set('equipoData',{value:JSON.stringify({titular:{nombre:'Excel actualizado'},personas:[],raices:[]})});
  await page.waitForTimeout(10);
  await page.evaluate(()=>APPIDataSync.syncNow(true));
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('equipoData')).titular.nombre)).toBe('Excel actualizado');
  const devices=await page.evaluate(()=>{
    APPIDeviceBridge.state.devices=[
      {id:'1',persona_tipo:'titular',activo:true,nombre:'Teléfono de María'},
      {id:'2',persona_tipo:'socio',activo:true,nombre:'Teléfono de Juan'}
    ];
    return APPIDeviceBridge.devicesForActivePerson().map(device=>device.nombre);
  });
  expect(devices).toEqual(['Teléfono de Juan']);
});

test('la contraseña temporal obliga a crear una contraseña personal', async ({ page }) => {
  const backend=await mockSupabase(page);
  backend.profiles[USER_A].debe_cambiar_password=true;
  await page.goto('/index.html',{waitUntil:'networkidle'});
  await page.locator('#distributorInput').fill('02-9802014');
  await page.locator('#distributorPassword').fill('Clave1234');
  await page.locator('#btnDistributorLogin').click();
  await expect(page.locator('#forcedPasswordOverlay')).toBeVisible();
  await expect(page.locator('#lockScreen')).not.toHaveClass(/hidden/);
  await page.locator('#forcedNewPassword').fill('NuevaClave2026!');
  await page.locator('#forcedConfirmPassword').fill('NuevaClave2026!');
  await page.locator('#btnForcedPasswordSave').click();
  await expect(page.locator('#lockScreen')).toHaveClass(/hidden/);
  await expect(page.locator('#view-home')).toHaveClass(/active/);
  expect(backend.passwordChanges).toContain('NuevaClave2026!');
  expect(backend.profiles[USER_A].debe_cambiar_password).toBe(false);
});

test('avisa al distribuidor una semana antes del vencimiento', async ({ page }) => {
  const backend=await mockSupabase(page);
  // Fijar seis días restantes con margen, independientemente de la hora.
  backend.profiles[USER_A].membresia_vence=new Date(Date.now()+5.5*86400000).toISOString();
  await page.goto('/index.html',{waitUntil:'networkidle'});
  await login(page,'02-9802014');
  await expect(page.locator('#appiDialogTitle')).toHaveText('Membresía por vencer');
  await expect(page.locator('#appiDialogMessage')).toContainText('6 días');
});

test('una solicitud nueva abre WhatsApp y queda pendiente', async ({ page }) => {
  const backend=await mockSupabase(page);
  await page.goto('/index.html',{waitUntil:'networkidle'});
  await page.evaluate(()=>{window.__lastOpen='';window.open=url=>{window.__lastOpen=url;return null}});
  await page.locator('#loginTabCreate').click();
  await page.locator('#requestFullName').fill('Persona Nueva');
  await page.locator('#requestHasPartner').check();
  await expect(page.locator('#requestPartnerField')).toBeVisible();
  await page.locator('#requestPartnerName').fill('Socio Nuevo');
  await page.locator('#requestDip').fill('04-7654321');
  await page.locator('#requestPhone').fill('3515551234');
  await page.locator('#btnRequestAccount').click();
  await expect(page.locator('#requestAccountSuccess')).toContainText('pendiente');
  expect(backend.pendingRequests).toHaveLength(1);
  expect(backend.pendingRequests[0].socio_nombre).toBe('Socio Nuevo');
  expect(await page.evaluate(()=>window.__lastOpen)).toContain('wa.me');
});

test('administración ingresa por el candado y no tiene distribuidor asociado', async ({ page }) => {
  const nativeDialogs=[];page.on('dialog',dialog=>{nativeDialogs.push(dialog.type());dialog.dismiss()});
  await mockSupabase(page);
  await page.goto('/index.html', { waitUntil: 'networkidle' });
  await page.evaluate(()=>{window.open=()=>null});
  await page.locator('#loginTabCreate').click();
  await page.locator('#requestFullName').fill('Solicitud Pendiente');
  await page.locator('#requestDip').fill('04-7654321');
  await page.locator('#requestPhone').fill('3515551234');
  await page.locator('#btnRequestAccount').click();
  await expect(page.locator('#requestAccountSuccess')).toContainText('pendiente');
  await page.locator('#btnAdminLoginOpen').click();
  await expect(page.locator('#adminLoginOverlay')).toBeVisible();
  await page.locator('#adminLoginPassword').fill('Clave1234');
  await page.locator('#btnAdminLoginSubmit').click();
  await expect(page.locator('#view-admin')).toHaveClass(/active/);
  await expect(page.locator('#adminPanelIdentity')).toContainText('Administración del equipo');
  // El panel arranca en Hoy: la solicitud recién creada se ve en el tablero
  // (chip que parpadea) y en la tarjeta de Atención.
  await expect(page.locator('#adminHero')).toContainText('1 solicitud');
  await expect(page.locator('#adminHero')).toContainText('Recaudado en');
  await expect(page.locator('#adminAtencionCard')).toContainText('pidió acceso');
  // Solicitudes: la pendiente queda esperando aprobación.
  await page.click('#adminTabs [data-admin-tab="solicitudes"]');
  await expect(page.locator('#adminPendingList')).toContainText('Solicitud Pendiente');
  // Cuentas: el renglón del distribuidor se abre y muestra sus acciones.
  await page.click('#adminTabs [data-admin-tab="cuentas"]');
  await expect(page.locator('#adminUserList')).toContainText('Distribuidor A');
  await page.locator('.admin-user-head').first().click();
  await expect(page.locator('[data-admin-action="payment"]').first()).toBeVisible();
  await expect(page.locator('[data-admin-action="ticket"]').first()).toBeVisible();
  await expect(page.locator('[data-admin-action="people"]').first()).not.toBeVisible();
  await page.locator('.admin-danger-details summary').first().click();
  await expect(page.locator('[data-admin-action="people"]').first()).toBeVisible();
  await expect(page.locator('[data-admin-action="delete"]').first()).toBeVisible();
  await page.locator('[data-admin-action="set_vence"]').first().click();
  await expect(page.locator('#venceDia')).toBeVisible();
  await page.locator('[data-vence-cancel]').click();
  await expect(page.locator('#venceDia')).toHaveCount(0);
  expect(nativeDialogs).toEqual([]);
  const profile=await page.evaluate(()=>APPIAuth.currentProfile());
  expect(profile).toMatchObject({username:'popups',dip:null,rol:'admin'});
  await expect(page.locator('#btnAdminPanelLogout')).toBeVisible();
  await page.locator('#btnAdminPanelPassword').click();
  await expect(page.locator('#modalOverlay')).toHaveClass(/open/);
  await expect(page.locator('#accountNewPassword')).toBeVisible();
});

test('la sesión admin vive solo en el panel: sin pasear por la app y con salida', async ({ page }) => {
  await mockSupabase(page);
  await page.goto('/index.html', { waitUntil: 'networkidle' });
  await page.locator('#btnAdminLoginOpen').click();
  await page.locator('#adminLoginPassword').fill('Clave1234');
  await page.locator('#btnAdminLoginSubmit').click();
  await expect(page.locator('#view-admin')).toHaveClass(/active/);

  // 1) Desde la sesión admin no se puede entrar a la app.
  await page.evaluate(() => showView('view-home'));
  await expect(page.locator('#view-admin')).toHaveClass(/active/);
  await expect(page.locator('#view-home')).not.toHaveClass(/active/);
  // Ni el menú de la app queda a mano.
  const menuVisible = await page.evaluate(() => {
    const nodos = [document.getElementById('menuBtn'), document.querySelector('.sidebar'), document.getElementById('sidebar')];
    return nodos.some(n => n && n.offsetParent !== null);
  });
  expect(menuVisible).toBe(false);

  // 2) Cerrar sesión funciona: confirma, cierra y vuelve al candado.
  await page.locator('#btnAdminPanelLogout').click();
  await expect(page.locator('#appiDialogTitle')).toHaveText('Cerrar sesión');
  await page.locator('#appiDialogOk').click();
  await page.waitForLoadState('domcontentloaded');
  await expect(page.locator('#lockScreen')).not.toHaveClass(/hidden/, { timeout: 15000 });
});

test('MI PSA no pasa de un distribuidor a otro al salir y volver en el mismo celular', async ({page})=>{
 await page.setViewportSize({width:390,height:844});
 await mockSupabase(page);
 await page.addInitScript(()=>{localStorage.setItem('welcomeSeen','1');localStorage.setItem('tutoVisto_v2','1');localStorage.setItem('appi_tarjetas_auto','0');localStorage.setItem('appi_aviso_psa_off','1')});
 await page.goto('/index.html',{waitUntil:'networkidle'});
 await login(page,'02-9802014');
 await page.evaluate(()=>{APPIConexionPSA.set({center:'02',number:'9802014',password:'solo-prueba-A',remember:false});localStorage.setItem('appi_bonos_v1',JSON.stringify({bonos:{titular:'A'}}));localStorage.setItem('appi_linea_v1',JSON.stringify({titular:'A'}));});
 expect(await page.evaluate(()=>psaGetCreds().password)).toBe('solo-prueba-A');
 await page.evaluate(()=>APPIDataSync.logoutAndLock());await page.reload({waitUntil:'domcontentloaded'});
 await login(page,'03-1234567');
 const b=await page.evaluate(()=>({cred:psaGetCreds(),bonos:localStorage.getItem('appi_bonos_v1'),linea:localStorage.getItem('appi_linea_v1'),old:localStorage.getItem('appi_psa_privado_v2_11111111-1111-4111-8111-111111111111')}));
 expect(b).toEqual({cred:null,bonos:null,linea:null,old:null});
 await page.evaluate(()=>APPIConexionPSA.set({center:'03',number:'1234567',password:'solo-prueba-B',remember:false}));
 await page.evaluate(()=>APPIDataSync.logoutAndLock());await page.reload({waitUntil:'domcontentloaded'});
 await login(page,'02-9802014');
 const a=await page.evaluate(()=>({cred:psaGetCreds(),otra:localStorage.getItem('appi_psa_privado_v2_22222222-2222-4222-8222-222222222222')}));
 expect(a).toEqual({cred:null,otra:null});
});

test('admin vuelve al formulario funcional tras cerrar sesión',async({page})=>{
 await mockSupabase(page);await page.goto('/index.html',{waitUntil:'networkidle'});
 await page.locator('#btnAdminLoginOpen').click();await page.locator('#adminLoginPassword').fill('Clave1234');await page.locator('#btnAdminLoginSubmit').click();
 await expect(page.locator('#view-admin')).toHaveClass(/active/);
 await page.locator('#btnAdminPanelLogout').click();await page.locator('#appiDialogOk').click();
 await expect(page.locator('#distributorInput')).toBeVisible({timeout:15000});
 await login(page,'02-9802014');
});

test('cierre con red colgada conserva copia y no mezcla la siguiente cuenta',async({page})=>{
 await mockSupabase(page);await page.goto('/index.html',{waitUntil:'networkidle'});await login(page,'02-9802014');
 await page.evaluate(()=>localStorage.setItem('appi_stock_v1_prueba','dato privado A'));
 await page.route('https://mock.supabase.co/rest/v1/appi_datos**',async route=>{await new Promise(r=>setTimeout(r,12000));await route.abort().catch(()=>{})});
 await page.evaluate(()=>realizarCierreSesionAPPI({removeCache:false}));
 await expect(page.locator('#distributorInput')).toBeVisible({timeout:15000});
 await expect(page.locator('#distributorLoginPanel')).toContainText('copia local');
 await page.unroute('https://mock.supabase.co/rest/v1/appi_datos**');
 await login(page,'03-1234567');
 expect(await page.evaluate(()=>localStorage.getItem('appi_stock_v1_prueba'))).toBeNull();
});

test('admin sin conexión vuelve al login y conserva copia de su espacio',async({page})=>{
 const mock=await mockSupabase(page);await page.goto('/index.html',{waitUntil:'networkidle'});
 await page.locator('#btnAdminLoginOpen').click();await page.locator('#adminLoginPassword').fill('Clave1234');await page.locator('#btnAdminLoginSubmit').click();
 await expect(page.locator('#view-admin')).toHaveClass(/active/);
 await page.evaluate(()=>localStorage.setItem('appi_stock_v1_prueba','copia admin'));
 mock.setOffline(true);
 await page.locator('#btnAdminPanelLogout').click();await page.locator('#appiDialogOk').click();
 await expect(page.locator('#distributorInput')).toBeVisible({timeout:15000});
 await expect(page.locator('#distributorLoginPanel')).toContainText('copia local');
 const cached=await page.evaluate(()=>new Promise((resolve,reject)=>{const r=indexedDB.open('appi-account-cache-v1');r.onerror=()=>reject(r.error);r.onsuccess=()=>{const q=r.result.transaction('snapshots').objectStore('snapshots').get('33333333-3333-4333-8333-333333333333:titular');q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)}}));
 expect(cached.values.appi_stock_v1_prueba).toBe('copia admin');
});
