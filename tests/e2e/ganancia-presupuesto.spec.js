const { test, expect } = require('@playwright/test');
const base = require('./helpers/app-entrar.js');
const fs = require('fs');
const path = require('path');

// v827 · TARJETA "TU GANANCIA" (SOLO PARA EL DISTRIBUIDOR):
// al abrir el Presupuesto (sheet de la Lista de precios), ARRIBA de las líneas
// aparece un bloque PRIVADO con la ganancia del presupuesto usando la columna
// de costo de SU cuenta (perfil sincronizado desde PSA) y las listas oficiales
// (psa-ganancias.json). Botón para enviársela a SU WhatsApp. NUNCA va al PDF
// del cliente. La función consulta-serial (action 'perfil') va mockeada.

const GAN = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'psa-ganancias.json'), 'utf8'));

const PERFIL = {
  categoria: 'LIDER DE EQUIO',
  tributaria: 'Responsable inscripto',
  telefono: '+543513102865',
  saldo: 2728.01,
  ultimaDevolucion: { fecha: '01/08/2026', importe: 431532.92 },
  ts: new Date().toISOString()
};

function initComun(cart, perfil) {
  return (page) => page.addInitScript((a) => {
    try {
      localStorage.setItem('appi_psa_aislamiento_v937', '1');
      localStorage.setItem('appi_psa_privado_v2_11111111-1111-4111-8111-111111111113', JSON.stringify({ center: '02', number: '9802014', password: 'clave-de-prueba', remember: false }));
      localStorage.setItem('appi_lista_carrito_v1', JSON.stringify(a.cart));
      if (a.perfil) localStorage.setItem('appi_lista_perfil_v2_11111111-1111-4111-8111-111111111113', JSON.stringify({ ts: Date.now(), dip:'2-9802014', perfil: a.perfil }));
    } catch (e) {}
  }, { cart, perfil });
}

function mockGan(page) {
  page.route('**/psa-ganancias.json*', (route) => route.fulfill({
    status: 200, contentType: 'application/json', body: JSON.stringify(GAN)
  }));
}

async function abrirSheetCon(page, cart, perfil) {
  // Estas pruebas verifican la tabla permanente de ganancia, no una campaña
  // temporal. Fijar el día posterior evita que un descuento vigente cambie
  // importes o visibilidad de una regresión que no trata sobre promociones.
  await page.addInitScript(() => { window.__APPI_FECHA_PROMO__ = '2026-11-09'; });
  await initComun(cart, perfil)(page);
  await base.entrar(page);
  mockGan(page);
  await page.evaluate(p => {const orig=window.fetch.bind(window);window.fetch=(url,opts)=>String(url).includes('/functions/v1/consulta-serial') && opts && JSON.parse(opts.body||'{}').action==='perfil' ? Promise.resolve({ok:true,json:async()=>({ok:!!p,perfil:p})}) : orig(url,opts);}, perfil);
  await page.evaluate(() => window.abrirLista());
  await expect(page.locator('#lpFab')).toBeVisible({ timeout: 15000 });
  await base.continuarLista(page);
  await page.locator('#lpFab').click();
  await expect(page.locator('#lpSheet')).toHaveClass(/open/);
  if (perfil) await expect(page.locator('#lpSheetGanancia')).toContainText('SOLO PARA VOS', { timeout: 15000 });
}

test('tarjeta privada: ganancia real con la columna del perfil (RI · DC-CE-LE)', async ({ page }) => {
  // 1× Senior a 781.000 (RI×DC-CE-LE = 466.999,50) → 314.000,50 ≈ 40%.
  await abrirSheetCon(page, { '611010580': 1 }, PERFIL);
  const gan = page.locator('#lpSheetGanancia');
  await expect(gan).toContainText('$314.001');
  await expect(gan).toContainText('40%');
  await expect(gan).toContainText('RI/Mono · DC/CE/LE');
  await expect(gan).toContainText('Lista PSA 9-SEP-2026');
  // Línea de saldo PSA (datos de la cuenta en tiempo real). La copia se
  // reescribió: ahora dice "Tu saldo actual registrado en PSA" y acorta la
  // devolución a "dev. fecha" (el recordatorio del 1° al 5 vive en la
  // tarjeta de devolución, que sólo aparece cuando se cobra con tarjeta).
  await expect(gan).toContainText('Tu saldo actual registrado en PSA: $2.728');
  await expect(gan).toContainText('dev. 01/08/2026');
  await expect(gan).toContainText('EN MANO (100% de tu ganancia)');
  // El PDF del cliente sigue siendo el mismo (botón Cotizar intacto).
  await expect(page.locator('#lpSheetPdf')).toBeVisible();
});

test('línea Plan canje: usa el costo de la lista canje', async ({ page }) => {
  // 1× Senior (PLAN CANJE) a 702.900, costo canje RI×DC-CE-LE 420.299,55 → 282.600,45 ≈ 40%.
  await abrirSheetCon(page, { '611010580::canje': 1 }, PERFIL);
  const gan = page.locator('#lpSheetGanancia');
  await expect(gan).toContainText('$282.600');
  await expect(gan).toContainText('40%');
});

test('sin perfil verificado no calcula una ganancia con una categoría supuesta', async ({ page }) => {
  await abrirSheetCon(page, { 'ING-P-S4-BIANCO': 1 }, null);
  const gan = page.locator('#lpSheetGanancia');
  await expect(gan).toContainText('No se puede calcular tu ganancia');
  await expect(gan).not.toContainText('$364.815');
});

test('la ganancia no se manda a WhatsApp: el botón se quitó (f2d4931, v890)', async ({ page }) => {
  await abrirSheetCon(page, { '611010580': 2, '611030420': 1 }, PERFIL);
  // 2× Senior (628.001) + 1× Vero (245.169) → 873.170 ≈ 40%.
  const gan = page.locator('#lpSheetGanancia');
  await expect(gan).toContainText('$873.170');
  // El botón "📲 Enviarme a WhatsApp" se eliminó a propósito: la ganancia
  // es privada y no sale de la pantalla. Si algún día vuelve, que vuelva
  // con test — acá queda el piso que evita que reaparezca sin cubrir.
  await expect(gan.locator('[data-wa]')).toHaveCount(0);
  await page.evaluate(() => {
    window.__waUrl = null;
    window.open = (u) => { window.__waUrl = u; return null; };
  });
  // El contenedor puede permanecer oculto según el modo privado; despachar el
  // evento comprueba la ausencia de una acción WhatsApp sin exigir visibilidad.
  await gan.dispatchEvent('click');
  expect(await page.evaluate(() => window.__waUrl)).toBeNull();
});

test('sync de perfil: perfil viejo → se refresca solo con action "perfil"', async ({ page }) => {
  // Perfil guardado hace 2 días (vencido) + función mockeada que responde.
  await page.addInitScript(() => {
    try {
      localStorage.setItem('appi_psa_aislamiento_v937', '1');
      localStorage.setItem('appi_psa_privado_v2_11111111-1111-4111-8111-111111111113', JSON.stringify({ center: '02', number: '9802014', password: 'clave-de-prueba', remember: false }));
      localStorage.setItem('appi_lista_carrito_v1', JSON.stringify({ '611010580': 1 }));
      localStorage.setItem('appi_lista_perfil_v2_11111111-1111-4111-8111-111111111113', JSON.stringify({ ts: Date.now() - 2 * 86400000, dip:'2-9802014', perfil: PERFIL }));
    } catch (e) {}
  });
  await base.entrar(page);
  mockGan(page);
  let pidioPerfil = false;
  page.route('**/functions/v1/consulta-serial', (route) => {
    let body = {};
    try { body = JSON.parse(route.request().postData() || '{}'); } catch (e) {}
    if (body.action === 'perfil') {
      pidioPerfil = true;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, perfil: { categoria: 'LIDER DE EQUIPO', tributaria: 'Responsable inscripto', telefono: '+543513102865', saldo: 9999.99, ultimaDevolucion: { fecha: '12/08/2026', importe: 431532.92 } } }) });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, total: 0, filas: [] }) });
  });
  await page.evaluate(() => window.abrirLista());
  await expect(page.locator('#lpFab')).toBeVisible({ timeout: 15000 });
  await base.continuarLista(page);
  await page.locator('#lpFab').click();
  await expect(page.locator('#lpSheet')).toHaveClass(/open/);
  await page.waitForFunction(() => {
    const j = JSON.parse(localStorage.getItem('appi_dip_perfil_v1') || 'null');
    return j && j.perfil && j.perfil.saldo === 9999.99 && Date.now() - j.ts < 60000;
  }, null, { timeout: 15000 });
  expect(pidioPerfil).toBe(true);
  const gan = page.locator('#lpSheetGanancia');
  await expect(gan).toContainText('Tu saldo actual registrado en PSA: $10.000', { timeout: 10000 });
});

test('ganancia refleja descuento aplicado al precio de venta', async ({ page }) => {
  await abrirSheetCon(page, { '611010580': 1 }, PERFIL);
  await page.locator('#lpSheet .lp-gan-toggle').click();
  await page.locator('#lpSheetLines [data-toggle-desc]').click();
  await page.locator('#lpSheetLines [data-set-desc="10"]').click();
  await expect(page.locator('#lpSheetLines')).toContainText('−10% aplicado');
  // 781.000 - 10% = 702.900; costo 466.999,50 => 235.900,50.
  await expect(page.locator('#lpSheetGanancia')).toContainText('$235.901');
});
