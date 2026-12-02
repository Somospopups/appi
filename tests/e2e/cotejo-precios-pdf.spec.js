const {test, expect} = require('@playwright/test');
const {entrar, continuarLista} = require('./helpers/app-entrar.js');
async function lista(page,dia){
 await page.addInitScript(d => {window.__APPI_FECHA_PROMO__=d;},dia);
 await entrar(page); await page.evaluate(() => window.abrirLista()); await continuarLista(page);
}
test('señala productos no verificados también al presupuestar', async ({page}) => {
 await lista(page,'2026-12-02');
 await expect(page.locator('#lpCont')).toContainText('324 precios individuales cotejados');
 await page.fill('#lpSearch','PSA UV LED');
 const item=page.locator('#lpList .lp-item').filter({hasText:'PSA UV LED'}).first();
 await expect(item).toContainText('Precio sin verificar');
 await item.locator('[data-act="mas"]').click(); await page.locator('#lpFab').click();
 await expect(page.locator('#lpSheetLines')).toContainText('precios no verificados');
});
test('cuando el cotejo envejece se advierte incluso el producto cotejado', async ({page}) => {
 await lista(page,'2026-12-06');
 await page.fill('#lpSearch','611010510');
 const item=page.locator('#lpList .lp-item').first();
 await expect(item).toContainText('Precio sin verificar');
});
test('variantes con el mismo SKU se agregan al presupuesto de forma independiente', async ({page}) => {
 await lista(page,'2026-12-02');
 await page.fill('#lpSearch','FIPOR N° 3');
 const dos=page.locator('#lpList .lp-item').filter({hasText:'FIPOR N° 3 X 2 UNID.'}).first();
 const cuatro=page.locator('#lpList .lp-item').filter({hasText:'FIPOR N° 3 X 4 UNID.'}).first();
 await dos.locator('[data-act="mas"]').click();
 await cuatro.locator('[data-act="mas"]').click();
 await page.locator('#lpFab').click();
 await expect(page.locator('#lpSheetLines')).toContainText('FIPOR N° 3 X 2 UNID.');
 await expect(page.locator('#lpSheetLines')).toContainText('FIPOR N° 3 X 4 UNID.');
 await expect(page.locator('#lpSheetTot')).toContainText('$88.050');
});
