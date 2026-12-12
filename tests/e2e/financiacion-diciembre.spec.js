const { test, expect } = require('@playwright/test');
const { entrar, continuarLista } = require('./helpers/app-entrar.js');
async function presupuesto(page, dia) {
  await page.addInitScript(d => {window.__APPI_FECHA_PROMO__ = d;localStorage.setItem('appi_psa_privado_v2_11111111-1111-4111-8111-111111111113',JSON.stringify({center:'02',number:'9802014',password:'clave-de-prueba',remember:false}));}, dia);
  await entrar(page); await page.evaluate(() => window.abrirLista());
  await page.waitForSelector('.lp-item'); await continuarLista(page);
  await page.fill('#lpSearch','611010510');
  await page.locator('#lpList .lp-price-choice').nth(1).click();
  await page.locator('#lpFab').click();
}
test('planes de diciembre muestran discrepancia de Cabal y fuentes', async ({page}) => {
 await presupuesto(page,'2026-12-02');
 await page.getByRole('button',{name:'Credicoop / Cabal',exact:true}).click();
 await expect(page.locator('#lpCuotas')).toContainText('15 cuotas');
 await expect(page.locator('#lpPlanInfo')).toContainText('imagen incluye 15 cuotas');
 await expect(page.locator('#lpPlanInfo')).toContainText('legal solo menciona');
 await expect(page.locator('#lpPlanInfo a')).toHaveCount(2);
});
test('los planes de diciembre no aparecen antes ni después de la vigencia', async ({page}) => {
 await presupuesto(page,'2026-12-20');
 await expect(page.getByRole('button',{name:'Credicoop / Cabal',exact:true})).toHaveCount(0);
 await expect(page.locator('#lpPlanAlerta')).toBeVisible();
});
test('el PDF incluye la advertencia y fuentes para Cabal', async ({page}, testInfo) => {
  await presupuesto(page,'2026-12-02');
  await page.getByRole('button',{name:'Credicoop / Cabal',exact:true}).click();
  await page.evaluate(() => { window.APPIDialog.prompt = () => Promise.resolve(''); });
  const pending = page.waitForEvent('download', { timeout: 30000 });
  await page.locator('#lpSheetPdf').click();
  await expect(page.locator('#appiDialogTitle')).toHaveText('Confirmar financiación');
  await page.locator('#appiDialogOk').click();
  const download = await pending;
  const file = testInfo.outputPath('presupuesto.pdf');
  await download.saveAs(file);
  const {execFileSync} = require('child_process');
  const text = execFileSync('python3', ['-c', 'from pypdf import PdfReader; import sys; print("\\n".join(p.extract_text() or "" for p in PdfReader(sys.argv[1]).pages))', file], {encoding:'utf8'});
  expect(text).toContain('ATENCIÓN');
  expect(text).toContain('imagen incluye 15 cuotas');
  expect(text).toContain('legales-financiacion-vigencia_1-12-2026-.pdf');
});


test('antes de ofrecer un plan con diferencias se puede cancelar sin generar presupuesto', async ({page}) => {
  await presupuesto(page,'2026-12-02');
  await page.getByRole('button',{name:'Hipotecario',exact:true}).click();
  await page.evaluate(() => { window.__prompt=0; window.APPIDialog.prompt=()=>{window.__prompt++;return Promise.resolve(null)}; });
  await page.locator('#lpSheetPdf').click();
  await expect(page.locator('#appiDialogMessage')).toContainText('legal excluye billetera electrónica');
  await expect(page.locator('#appiDialogOk')).toHaveText('Sí, confirmé con PSA');
  await page.locator('#appiDialogCancel').click();
  expect(await page.evaluate(()=>window.__prompt)).toBe(0);
  await page.locator('#lpSheetPdf').click();
  await expect(page.locator('#appiDialogTitle')).toHaveText('Confirmar financiación');
  await page.locator('#appiDialogOk').click();
  await expect.poll(()=>page.evaluate(()=>window.__prompt)).toBe(1);
});

test('un plan sin discrepancia no pide confirmación adicional', async ({page}) => {
  await presupuesto(page,'2026-12-02');
  await page.getByRole('button',{name:'Banco Nación',exact:true}).click();
  await page.evaluate(() => {window.__prompt=0;window.__confirma=0;window.APPIDialog.confirm=()=>{window.__confirma++;return Promise.resolve(false)};window.APPIDialog.prompt=()=>{window.__prompt++;return Promise.resolve(null)};});
  await page.locator('#lpSheetPdf').click();
  await expect.poll(()=>page.evaluate(()=>window.__prompt)).toBe(1);
  expect(await page.evaluate(()=>window.__confirma)).toBe(0);
});

test('si cambia el plan mientras se confirma, no se genera', async ({page}) => {
  await presupuesto(page,'2026-12-02');
  await page.getByRole('button',{name:'Hipotecario',exact:true}).click();
  await page.evaluate(() => {window.__prompt=0;window.__toast='';window.showToast=(s)=>window.__toast=s;window.APPIDialog.prompt=()=>{window.__prompt++;return Promise.resolve(null)};});
  await page.locator('#lpSheetPdf').click();
  await expect(page.locator('#appiDialogTitle')).toHaveText('Confirmar financiación');
  await page.evaluate(()=>localStorage.setItem('appi_lista_pago_v1',JSON.stringify({cuotas:1,banco:''})));
  await page.locator('#appiDialogOk').click();
  await expect.poll(()=>page.evaluate(()=>window.__toast)).toContain('plan cambió o venció');
  expect(await page.evaluate(()=>window.__prompt)).toBe(0);
});

test('una selección guardada de una versión anterior también exige confirmación', async ({page}) => {
  await page.addInitScript(()=>localStorage.setItem('appi_lista_pago_v1',JSON.stringify({cuotas:15,banco:'cabal'})));
  await presupuesto(page,'2026-12-02');
  await page.evaluate(() => {window.__prompt=0;window.APPIDialog.prompt=()=>{window.__prompt++;return Promise.resolve(null)};});
  await page.locator('#lpSheetPdf').click();
  await expect(page.locator('#appiDialogTitle')).toHaveText('Confirmar financiación');
  await expect(page.locator('#appiDialogMessage')).toContainText('15 cuotas');
  await page.locator('#appiDialogCancel').click();
  expect(await page.evaluate(()=>window.__prompt)).toBe(0);
});


test('planes del 11 al 19: Cabal sin 15 y advertencia Santander', async ({page})=>{
 await presupuesto(page,'2026-12-11');
 await page.getByRole('button',{name:'Credicoop / Cabal',exact:true}).click();
 await expect(page.locator('#lpCuotas')).toContainText('18 cuotas');
 await expect(page.locator('#lpCuotas')).not.toContainText('15 cuotas');
 await page.getByRole('button',{name:'Santander',exact:true}).click();
 await expect(page.locator('#lpPlanInfo')).toContainText('109/12/2026');
 await page.locator('#lpSheetPdf').click();
 await expect(page.locator('#appiDialogTitle')).toHaveText('Confirmar financiación');
});
