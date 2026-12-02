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
  await expect(page.locator('#lpPromocionesImagenes')).toContainText('2026-12-10');
});
test('no ofrece imágenes vencidas', async ({page}) => {
  await abrir(page, '2026-12-11');
  await expect(page.locator('#lpPromocionesImagenes [data-compartir-imagen]')).toHaveCount(0);
  await expect(page.locator('#lpPromocionesImagenes')).toContainText('No hay imágenes con vigencia verificada');
});
