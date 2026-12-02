const { test, expect } = require('@playwright/test');

test('el documento no muestra código suelto al final y conserva el diálogo PSA', async ({ page }) => {
  await page.goto('/index.html');
  const textoSuelto = await page.locator('body').evaluate(body =>
    Array.from(body.childNodes).filter(n => n.nodeType === Node.TEXT_NODE)
      .map(n => n.textContent.trim()).filter(Boolean)
  );
  expect(textoSuelto).toEqual([]);
  expect(await page.evaluate(() => typeof window.pedirPopupPSA)).toBe('function');
});
