const {test, expect} = require('@playwright/test');
const {entrar} = require('./helpers/app-entrar.js');
test('Herramientas no ofrece la presentación no disponible y conserva las demás herramientas', async ({page}) => {
 await page.setViewportSize({width:390,height:844});
 await entrar(page);
 await page.evaluate(()=>window.showView('view-herramientas'));
 const grid=page.locator('#herrGrid');
 await expect(grid).toBeVisible();
 await expect(grid.locator('.quick-tool-card').filter({hasText:'Presentación de negocio'})).toHaveCount(0);
 await expect(grid).toContainText('Lista de precios');
 await expect(grid).toContainText('Banco de Imágenes');
 await expect(grid).toContainText('Mi stock');
 expect(await page.evaluate(()=>typeof window.abrirPresentacionNegocio)).toBe('undefined');
});
