const { test, expect } = require('@playwright/test');

/* Fechas de compra/vencimiento en Usuarios (v335). Antes las fechas
   imposibles se "acomodaban" solas (mes 13 -> enero del año siguiente,
   31/02 -> marzo) y las fechas reales de Excel (número de serie) se
   mostraban como números tipo "44663". */

test.beforeEach(async ({ page }) => {
  await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
});

test('las fechas imposibles se rechazan en vez de acomodarse solas', async ({ page }) => {
  const r = await page.evaluate(() => [
    window.parseFechaU('17/13/2022'),   // mes 13 → null
    window.parseFechaU('32/01/2022'),   // día 32 → null
    window.parseFechaU('31/02/2022'),   // febrero no tiene 31 → null
    window.parseFechaU('4/17/2022'),    // mes 17 (día/mes invertidos) → null
    window.parseFechaU('17/4/2002'),    // válida
    window.parseFechaU('17/04/2022'),   // válida
    window.parseFechaU('17/04/22'),     // año corto → 2022
  ].map(d => (d && !isNaN(d) ? d.toISOString().slice(0, 10) : null)));
  expect(r).toEqual([null, null, null, null, '2002-04-17', '2022-04-17', '2022-04-17']);
});

test('una fecha real de Excel (número de serie) se convierte a DD/MM/YYYY', async ({ page }) => {
  // El serial de Excel para el 17/04/2022 es 44668.
  const r = await page.evaluate(() => window.fechaDeCeldaU(44668));
  expect(r).toBe('17/04/2022');
});

test('una celda de fecha en texto se normaliza a dos dígitos', async ({ page }) => {
  // La planilla puede traer "17/4/2002": APPI la muestra igual que a las que
  // vienen con dos dígitos (17/04/2002).
  const r = await page.evaluate(() => window.fechaDeCeldaU('17/4/2002'));
  expect(r).toBe('17/04/2002');
});

test('v931: cumpleaños conserva día/mes y el año real, y no inventa año', async ({page}) => {
  const r=await page.evaluate(()=>{
    const valores=['02/12','2-dic','02 de diciembre','2-dic-1975','02/12/1975','1975-12-02T00:00:00.000Z','29/02','29/02/2024','31/02/2025','31/04','29/02/2023'];
    return valores.map(v=>({raw:v,ymd:window.ymdDesdeCelda(v),parse:parseCumpleCelda(v),cliente:window.fechaDeCeldaU(v)}));
  });
  expect(r[0].parse).toBe('02/12');expect(r[1].parse).toBe('02/12');expect(r[1].cliente).toBe('02/12');expect(r[2].parse).toBe('02/12');
  expect(r[3].parse).toBe('1975-12-02');expect(r[3].cliente).toBe('02/12/1975');
  expect(r[4].parse).toBe('1975-12-02');expect(r[5].parse).toBe('1975-12-02');
  expect(r[6].parse).toBe('29/02');expect(r[7].parse).toBe('2024-02-29');
  for(const item of r.slice(8))expect(item.ymd).toBeNull();
});

test('v931: no usa otra columna como cumpleaños si el informe no la trae', async ({page}) => {
  const r=await page.evaluate(()=>{
    const base=[['DIP Nro : 02-9999999 Nombre y Apellido : TITULAR PRUEBA Categoría : L País : Argentina'],
      ['','Nivel','Nombre','Cat.','Teléfono','Estado','PB Mes Actual','Alta','Correo'],
      ['','1','[02-1000001] PERSONA PRUEBA','D','','C','3','01/01/2020','correo@example.com']];
    const sin=procesarExcel(base).personas[0].cumple;
    const con=base.map(x=>x.slice());con[1].push('Cumpleaños');con[2].push('2-dic-1975');
    return {sin,con:procesarExcel(con).personas[0].cumple};
  });
  expect(r).toEqual({sin:'',con:'1975-12-02'});
});

test('v931: fecha UTC no cambia el día al evaluar cumpleaños', async ({browser}) => {
  const context=await browser.newContext({timezoneId:'America/Argentina/Buenos_Aires'});
  const page=await context.newPage();await page.goto('/index.html',{waitUntil:'domcontentloaded'});
  const r=await page.evaluate(()=>{
    window.hoyArgentina=()=>new Date(2026,11,2);
    return {fecha:window.ymdDesdeCelda(new Date('1975-12-02T00:00:00Z')), correcto:window.APPIMensajes.cumpleHoy({cumpleRaw:new Date('1975-12-02T00:00:00Z')}), imposible:window.APPIMensajes.cumpleHoy({cumpleRaw:'32/11/1975'})};
  });
  expect(r.fecha).toEqual({y:1975,m:12,d:2});expect(r.correcto).toBe(true);expect(r.imposible).toBe(false);
  await context.close();
});

test('v931: cumpleaños anteriores al ISO también aparecen en el equipo y la tarjeta', async ({page}) => {
  const r=await page.evaluate(()=>{
    window.hoyArgentina=()=>new Date(2026,11,2);
    const data={titular:{nombre:'TITULAR'},personas:[{id:1,nombre:'PERSONA PRUEBA',codigo:'02-111',cat:'D',nivel:1,pnAct:0,cumple:'02/12',tel:'3515551001',hijos:[]}],raices:[],fechaCarga:Date.now()};
    localStorage.setItem('equipoData',JSON.stringify(data));loadEquipoFromStorage();
    renderEquipoDashboard();
    const pantalla=document.getElementById('equipoContent').textContent;
    const tarjeta=window.APPIHomeTarjetas.armarTarjetas().find(t=>t.cat==='cumples');
    return {pantalla,tarjeta:tarjeta&&tarjeta.html};
  });
  expect(r.pantalla).toContain('PERSONA PRUEBA');expect(r.pantalla).toContain('Cumplen HOY');expect(r.tarjeta).toContain('Persona Prueba');
});
