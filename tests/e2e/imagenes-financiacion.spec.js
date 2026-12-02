const {test, expect} = require('@playwright/test');
const {entrar, continuarLista} = require('./helpers/app-entrar.js');
async function abrir(page, fecha) {
  await page.addInitScript(dia => { window.__APPI_FECHA_PROMO__ = dia; }, fecha);
  await entrar(page);
  await page.evaluate(() => window.abrirLista());
  await continuarLista(page);
  await page.locator('#lpPromocionesImagenes summary').click();
}
test('ofrece sólo las piezas verificadas y vigentes', async ({page}) => {
  await abrir(page, '2026-12-02');
  await expect(page.locator('#lpPromocionesImagenes [data-compartir-imagen]')).toHaveCount(3);
  await expect(page.locator('#lpPromocionesImagenes [data-descargar-imagen]')).toHaveCount(3);
  await expect(page.locator('#lpPromocionesImagenes')).toContainText('10/12/2026');
});
test('no ofrece imágenes vencidas', async ({page}) => {
  await abrir(page, '2026-12-11');
  await expect(page.locator('#lpPromocionesImagenes [data-compartir-imagen]')).toHaveCount(0);
  await expect(page.locator('#lpPromocionesImagenes')).toContainText('No hay imágenes con vigencia verificada');
});
test('botones de imagen usan el estilo APPI y no desbordan en móvil', async ({page}) => {
  await page.setViewportSize({width: 360, height: 800});
  await abrir(page, '2026-12-02');
  const card=page.locator('.lp-img-card').first();
  const share=card.locator('[data-compartir-imagen]');
  const download=card.locator('[data-descargar-imagen]');
  await expect(share).toBeVisible(); await expect(download).toBeVisible();
  const data=await share.evaluate(el => {const cs=getComputedStyle(el), r=el.getBoundingClientRect();return {color:cs.backgroundColor, radius:parseFloat(cs.borderRadius),height:r.height,right:r.right};});
  expect(data.color).not.toBe('rgb(239, 239, 239)');
  expect(data.radius).toBeGreaterThanOrEqual(10);
  expect(data.height).toBeGreaterThanOrEqual(44);
  expect(data.right).toBeLessThanOrEqual(360);
  await page.evaluate(()=>document.body.classList.add('dark'));
  await expect(card).toHaveCSS('background-color','rgb(48, 50, 71)');
});
test('compartir envía el archivo de la pieza seleccionada', async ({page}) => {
  await abrir(page, '2026-12-02');
  await page.evaluate(() => {
    window.__compartido = null;
    Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true});
    Object.defineProperty(navigator,'share',{configurable:true,value:data=>{window.__compartido={nombre:data.files[0].name,tipo:data.files[0].type};return Promise.resolve();}});
  });
  await page.locator('[data-compartir-imagen]').first().click();
  await expect(page.locator('#appiDialogTitle')).toHaveText('Confirmar financiación');
  await page.locator('#appiDialogOk').click();
  await expect.poll(()=>page.evaluate(()=>window.__compartido)).not.toBeNull();
  expect((await page.evaluate(()=>window.__compartido)).tipo).toBe('image/jpeg');
});


test('cancelar la advertencia de una pieza no comparte el archivo', async ({page}) => {
  await abrir(page, '2026-12-02');
  await page.evaluate(() => {window.__compartido=0;Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true});Object.defineProperty(navigator,'share',{configurable:true,value:()=>{window.__compartido++;return Promise.resolve();}});});
  await page.locator('[data-compartir-imagen]').nth(1).click();
  await expect(page.locator('#appiDialogMessage')).toContainText('15 cuotas');
  await page.locator('#appiDialogCancel').click();
  expect(await page.evaluate(()=>window.__compartido)).toBe(0);
  await page.locator('[data-compartir-imagen]').nth(2).click();
  await expect.poll(()=>page.evaluate(()=>window.__compartido)).toBe(1);
});
