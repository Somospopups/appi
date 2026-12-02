const {test, expect} = require('@playwright/test');
const {entrar} = require('./helpers/app-entrar.js');
test('Herramientas abre la presentación de negocio correcta', async ({page}) => {
 await page.setViewportSize({width:390,height:844});
 await entrar(page);
 await page.locator('#pageTabs button[data-view="view-herramientas"]').click();
 const tarjeta = page.locator('#herrGrid .quick-tool-card').filter({hasText:'Presentación de negocio'});
 await expect(tarjeta).toHaveCount(1);
 await page.evaluate(() => { window.__appiLink = null; window.open = (...args) => {window.__appiLink=args; return null;}; });
 await tarjeta.click();
 const args = await page.evaluate(() => window.__appiLink);
 const url = new URL(args[0]);
 expect(url.host).toBe('www.canva.com');
 expect(url.pathname).toBe('/design/DAHWHoKmgrE/dOW6DCXVBogQlU65jBD7hg/view');
 expect(url.hash).toBe('#1');
 expect(args[1]).toBe('_blank');
 expect(args[2]).toContain('noopener');
});
