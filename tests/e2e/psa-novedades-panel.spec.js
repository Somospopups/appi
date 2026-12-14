const { test, expect } = require('@playwright/test');

const USER_ID = '11111111-1111-4111-8111-111111111111';
// Fecha LOCAL de hoy: la app arma "hoy" con el reloj del equipo y este
// fixture se compara contra eso. Con UTC falla entre 21:00 y 24:00.
const hoy = new Date().toISOString();
const hoyDia = (() => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); })();

function tokenFor(sub) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ sub, exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url');
  return `${header}.${payload}.firma`;
}

const EQUIPO = {
  titular: { dip: '02-9802014', nombre: 'María Pérez', categoria: 'DC' },
  personas: [{
    id: 0, nivel: 0, codigo: '02-9802014', nombre: 'María Pérez', cat: 'DC', pnAct: 9,
    garantias: { vendidas: 12, vencidas: 4, pendientes: 1 }, hijos: []
  }]
};
const CONTACTOS = [
  { id: 'c1', estado: 'seguimiento', nombre: 'Jorge Salas', telefono: '3515550002', telefono_normalizado: '3515550002', tipo: 'contacto', proximo_contacto: hoyDia, created_at: hoy, updated_at: hoy },
  { id: 'c2', estado: 'presentacion', nombre: 'Lucía Vega', telefono: '3515550003', telefono_normalizado: '3515550003', tipo: 'encuestado', proximo_contacto: hoyDia, created_at: hoy, updated_at: hoy },
  { id: 'c3', estado: 'nuevo', nombre: 'Carla Muñoz', telefono: '3515550001', telefono_normalizado: '3515550001', tipo: 'contacto', created_at: hoy, updated_at: hoy }
];

async function entrar(page, movil = true) {
  if (movil) await page.setViewportSize({ width: 390, height: 840 });
  const accessToken = tokenFor(USER_ID);
  const now = new Date().toISOString();
  const profile = {
    user_id: USER_ID, username: null, dip: '02-9802014', sucursal: '02', numero_distribuidor: '9802014',
    nombre: 'María Pérez', socio_nombre: null, rol: 'usuario', activo: true, debe_cambiar_password: false,
    membresia_meses: 1, membresia_inicio: now, membresia_vence: new Date(Date.now() + 30 * 86400000).toISOString()
  };
  await page.route('**/auth-config.js', route => route.fulfill({
    contentType: 'application/javascript',
    body: "window.APPI_AUTH={enabled:true,url:'https://mock.supabase.co',anonKey:'anon-key-publica-de-prueba',distributorEmailDomain:'distribuidores.appi.invalid',adminLogin:{username:'popups',email:'admin-popups@appi.invalid'},loginAliases:{},offlineDays:7};"
  }));
  await page.route('https://mock.supabase.co/**', route => {
    const url = new URL(route.request().url());
    const cors = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
    if (url.pathname === '/auth/v1/token') return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ access_token: accessToken, refresh_token: 'r', expires_in: 3600, user: { id: USER_ID } }) });
    if (url.pathname === '/rest/v1/appi_perfiles') return route.fulfill({ status: 200, headers: cors, body: JSON.stringify([profile]) });
    if (url.pathname === '/functions/v1/dispositivo-puente') return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ devices: [] }) });
    if (url.pathname === '/rest/v1/appi_gestion_contactos' && route.request().method() === 'GET') return route.fulfill({ status: 200, headers: cors, body: JSON.stringify(CONTACTOS) });
    return route.fulfill({ status: 200, headers: cors, body: '[]' });
  });
  await page.addInitScript(([uid, equipo, contactos]) => {
    localStorage.setItem('welcomeSeen', '1');
    localStorage.setItem('appi_tarjetas_auto', '0');
    localStorage.setItem('tutoVisto_v2', '1');
    localStorage.setItem('appi_notif_listo_v1', '1');
    localStorage.setItem('appi_notif_popup_later', String(Date.now() + 400 * 24 * 3600 * 1000));
    localStorage.setItem('equipoData', JSON.stringify(equipo));
    localStorage.setItem(`appi_gestion_cache_v1_${uid}`, JSON.stringify({ contacts: contactos, surveys: [], activities: [], savedAt: Date.now() }));
    localStorage.setItem(`appi_porque_v1_${uid}`, JSON.stringify({ niveles: ['Ganar dinero', 'Que mi familia viva tranquila'] }));
    localStorage.setItem(`appi_tour_parque_v1_${uid}`, '1');
  }, [USER_ID, EQUIPO, CONTACTOS]);
  await page.goto('/index.html', { waitUntil: 'networkidle' });
  await page.locator('#distributorInput').fill('02-9802014');
  await page.locator('#distributorPassword').fill('Clave1234');
  await page.locator('#btnDistributorLogin').click();
  await expect(page.locator('#lockScreen')).toHaveClass(/hidden/);
}

test('Novedades PSA abre y cierra el panel real de inicio con respuesta simulada', async ({page}) => {
 await entrar(page);
 await page.evaluate(() => {
   window.APPIConexionPSA.set({center:'02',number:'9802014',password:'solo-prueba'});
   document.dispatchEvent(new Event('appi-psa-conectada'));
   window.fetch = async (url, opts) => {
     if (String(url).includes('psa-en-accion')) return {ok:true,json:async()=>({ok:true,chats:[{nombre:'Novedad de prueba',mensajes:[{texto:'Mensaje simulado'}]}]})};
     throw new Error('Fuera de la simulación');
   };
 });
 const head=page.locator('#psaNovedadesHead');
 // Cerrar una eventual invitación a conectar PSA del fixture, sin modificar el panel probado.
 const later=page.getByRole('button',{name:'Más tarde'}); if (await later.isVisible()) await later.click();
 await expect(head).toBeVisible();
 await head.click();
 await expect(page.locator('#psaNovedadesWrap')).toHaveClass(/open/);
 await expect(page.locator('#psaNovedadesBody')).toBeVisible();
 await page.locator('.psa-novedad summary').click();
 await expect(page.locator('#psaNovedadesBody')).toContainText('Mensaje simulado');
 await expect(page.getByText('Mensaje simulado')).toBeVisible();
 await expect(head).toHaveAttribute('aria-expanded','true');
 await head.click();
 await expect(page.locator('#psaNovedadesBody')).toBeHidden();
 await expect(head).toHaveAttribute('aria-expanded','false');
 await head.focus(); await page.keyboard.press('Enter');
 await expect(page.locator('#psaNovedadesBody')).toBeVisible();
 await page.evaluate(()=>document.dispatchEvent(new Event('appi-psa-desconectada')));
 await expect(page.locator('#psaNovedadesBody')).toBeHidden();
});
test('en móvil la placa usa el ancho disponible sin recortes y los botones son cómodos', async ({page}) => {
 await page.route('https://assets.psa.com.ar/flyer-prueba.png', route=>route.fulfill({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="300" height="600"><rect width="300" height="600" fill="#1696aa"/></svg>'}));
 await entrar(page);
 await page.evaluate(() => {
   window.APPIConexionPSA.set({center:'02',number:'9802014',password:'solo-prueba'});
   document.dispatchEvent(new Event('appi-psa-conectada'));
   window.fetch = async url => {
    if (String(url).includes('psa-en-accion')) return {ok:true,json:async()=>({ok:true,chats:[{nombre:'Argentina',mensajes:[{texto:'Aviso simulado',adjunto:{tipo:'IMG',url:'https://assets.psa.com.ar/flyer-prueba.png'}}]}]})};
    throw new Error('Fuera de la simulación');
   };
 });
 const later=page.getByRole('button',{name:'Más tarde'}); if (await later.isVisible()) await later.click();
 await page.locator('#psaNovedadesHead').click();await page.locator('.psa-novedad summary').click();
 const imagen=page.locator('.psa-flyer img');await expect(imagen).toBeVisible();
 await expect.poll(()=>imagen.evaluate(e=>e.naturalWidth)).toBe(300);
 const med=await imagen.evaluate(e=>({w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height,card:e.closest('.psa-flyer').getBoundingClientRect().width}));
 expect(med.w).toBeGreaterThan(240);expect(med.w/med.card).toBeGreaterThan(.98);expect(med.h/med.w).toBeCloseTo(2,1);
 for(const el of [page.locator('.psa-flyer-acciones a'),page.locator('.psa-flyer-acciones button')]){const box=await el.boundingBox();expect(box.height).toBeGreaterThanOrEqual(44);}
});
