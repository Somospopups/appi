const { test, expect } = require('@playwright/test');
const { entrar, continuarLista } = require('./helpers/app-entrar.js');
async function presupuesto(page, dia) {
  await page.addInitScript(d => window.__APPI_FECHA_PROMO__ = d, dia);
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
 await presupuesto(page,'2026-12-11');
 await expect(page.getByRole('button',{name:'Credicoop / Cabal',exact:true})).toHaveCount(0);
 await expect(page.locator('#lpPlanAlerta')).toBeVisible();
});
test('el PDF incluye la advertencia y fuentes para Cabal', async ({page}, testInfo) => {
  await presupuesto(page,'2026-12-02');
  await page.getByRole('button',{name:'Credicoop / Cabal',exact:true}).click();
  await page.evaluate(() => { window.APPIDialog.prompt = () => Promise.resolve(''); });
  const pending = page.waitForEvent('download', { timeout: 30000 });
  await page.locator('#lpSheetPdf').click();
  const download = await pending;
  const file = testInfo.outputPath('presupuesto.pdf');
  await download.saveAs(file);
  const {execFileSync} = require('child_process');
  const text = execFileSync('python3', ['-c', 'from pypdf import PdfReader; import sys; print("\\n".join(p.extract_text() or "" for p in PdfReader(sys.argv[1]).pages))', file], {encoding:'utf8'});
  expect(text).toContain('ATENCIÓN');
  expect(text).toContain('imagen incluye 15 cuotas');
  expect(text).toContain('legales-financiacion-vigencia_1-12-2026-.pdf');
});
