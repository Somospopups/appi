const {test, expect} = require('@playwright/test');
const {entrar, continuarLista} = require('./helpers/app-entrar.js');
async function abrir(page){
 await page.addInitScript(() => localStorage.setItem('appi_psa_privado_v2_11111111-1111-4111-8111-111111111113', JSON.stringify({center:'02',number:'9802014',password:'solo-prueba',remember:false})));
 await page.setViewportSize({width:390,height:844});
 await entrar(page);await page.evaluate(()=>window.abrirLista());await continuarLista(page);
 await page.fill('#lpSearch','611010510');
}
test('sin perfil comprobado, no atribuye un costo de otra categoría', async ({page})=>{
 await abrir(page); const item=page.locator('#lpList .lp-item').first();
 await expect(item.locator('.lp-costo-inline').last()).toContainText('Costo no disponible');
 await expect(page.locator('#lpPerfilCosto')).not.toContainText('Costos:');
 await expect(item).not.toContainText('$612.260');
});
test('lista limpia y botón de tarjetas reúne medios y placas en presupuesto',async({page})=>{
 await abrir(page);
 await expect(page.locator('#lpCont .lp-note, #lpActualizar, #lpCont .lp-meta-cotejo, #lpCont #lpPromocionesImagenes')).toHaveCount(0);
 await page.locator('#lpList .lp-price-choice').last().click();await page.locator('#lpFab').click();
 const btn=page.getByRole('button',{name:'Ver tarjetas y financiación'}), panel=page.locator('#lpMediosPanel');
 await expect(btn).toBeVisible();await expect(panel).toBeHidden();await expect(page.locator('#lpMediosLpmTit')).toHaveCount(0);
 await btn.click();await expect(panel).toBeVisible();await expect(panel.locator('.lp-medio-card')).not.toHaveCount(0);
 await expect(panel).toContainText('Este origen no publica fechas de vigencia');
 await expect(panel.locator('#lpInfoCotejo')).toContainText('324 precios individuales cotejados');
 await expect(panel.locator('#lpInfoCotejo')).toContainText('requieren confirmación');
 await expect(panel.locator('#lpPromocionesImagenes')).toContainText('Imágenes de financiación');
 await btn.click();await expect(panel).toBeHidden();
});
