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
 await expect(page.locator('#lpPerfilCosto')).toContainText('verificá tu categoría');
 await expect(item).not.toContainText('$612.260');
});
test('medios de pago aparecen solo cuando se despliegan y conservan advertencia',async({page})=>{
 await abrir(page);await page.locator('#lpList .lp-price-choice').last().click();await page.locator('#lpFab').click();
 const panel=page.locator('#lpMediosLpmTit');const contenido=page.locator('#lpMediosLpm');
 await expect(panel).toBeVisible();await expect(contenido).toBeHidden();
 await panel.locator('summary').click();await expect(contenido).toBeVisible();
 await expect(contenido).toContainText('Este origen no publica fechas');
 await panel.locator('summary').click();await expect(contenido).toBeHidden();
});
test('cotejo discreto conserva fecha, cobertura y advertencia',async({page})=>{
 await abrir(page);const panel=page.locator('.lp-meta-cotejo');
 await expect(panel.locator('summary')).toContainText('consultá vigencia');
 await expect(panel.locator('p')).toBeHidden();await panel.locator('summary').click();
 await expect(panel.locator('p')).toBeVisible();await expect(panel.locator('p')).toContainText('324 precios individuales cotejados');
 await expect(panel.locator('p')).toContainText('packs y opciones de ingreso requieren confirmación');
});
