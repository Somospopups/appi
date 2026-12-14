const {test,expect} = require('@playwright/test');
const {entrar,continuarLista} = require('./helpers/app-entrar.js');
async function abrir(page, perfil) {
 await page.addInitScript(() => localStorage.setItem('appi_psa_privado_v2_11111111-1111-4111-8111-111111111113', JSON.stringify({center:'02',number:'9802014',password:'solo-prueba',remember:false})));
 await page.setViewportSize({width:390,height:844});await entrar(page);
 await page.evaluate((p)=>{
  window.__quien='A';window.__conexion={center:'02',number:'9802014',password:'simulada'};
  window.APPIConexionPSA={owner:()=>window.__quien,get:()=>window.__conexion,coincideGuardada:c=>!!window.__conexion && c.center===window.__conexion.center && c.number===window.__conexion.number && c.password===window.__conexion.password};
  const orig=window.fetch.bind(window); window.fetch=(url,opts)=>String(url).includes('/functions/v1/consulta-serial') && opts && JSON.parse(opts.body||'{}').action==='perfil' ? Promise.resolve({ok:true,json:async()=>({ok:!!p && window.__quien==='A',perfil:window.__quien==='A'?p:null})}) : orig(url,opts);
 },perfil);
 await page.evaluate(()=>window.abrirLista());await continuarLista(page);const later=page.getByRole('button',{name:'Más tarde'});if(await later.isVisible()) await later.click();await page.fill('#lpSearch','611010510');
}
for (const [cat,tributaria,normal,canje] of [
 ['DISTRIBUIDOR JUNIOR','MONOTRIBUTISTA','$612.260','$551.034'],
 ['DISTRIBUIDOR','RESPONSABLE INSCRIPTO','$593.892','$534.503'],
 ['LÍDER DE EQUIPO','MONOTRIBUTO','$569.402','$512.462'],
 ['DISTRIBUIDOR JUNIOR','NO CATEGORIZADO','$676.547','$608.893'],
 ['DISTRIBUIDOR','NO INSCRIPTO','$656.251','$590.626'],
 ['COORDINADOR EJECUTIVO','NO CATEGORIZADO','$629.189','$566.270']
]) test(`usa columna ${cat} / ${tributaria}`,async({page})=>{
 await abrir(page,{categoria:cat,tributaria});const item=page.locator('#lpList .lp-item').first();
 await expect(item.locator('.lp-price-col').first().locator('.lp-costo-inline')).toContainText(canje);
 await expect(item.locator('.lp-price-col').last().locator('.lp-costo-inline')).toContainText(normal);
 await expect(page.locator('#lpPerfilCosto')).toContainText(cat);await expect(page.locator('#lpPerfilCosto')).toContainText(tributaria);
 await expect(item.locator('.lp-price-col').last().locator('.lp-costo-inline')).toBeVisible();
 await item.locator('.lp-price-choice').last().click();await expect(page.locator('#lpFab')).toBeVisible();
});
test('no muestra costo si perfil o condición son desconocidos y no estima ganancia',async({page})=>{
 await abrir(page,{categoria:'DISTRIBUIDOR',tributaria:''});const item=page.locator('#lpList .lp-item').first();
 await expect(item.locator('.lp-costo-inline').last()).toContainText('Costo no disponible');
 await expect(item).not.toContainText('$612.260');await item.locator('.lp-price-choice').last().click();await page.locator('#lpFab').click();
 await expect(page.locator('#lpSheetGanancia')).toContainText('no se pudo verificar tu categoría');
});
test('no conserva el costo al cambiar de cuenta ni acepta perfil de otra cuenta',async({page})=>{
 await abrir(page,{categoria:'DISTRIBUIDOR JUNIOR',tributaria:'MONOTRIBUTO'});
 await expect(page.locator('#lpList .lp-costo-inline').last()).toContainText('$612.260');
 await page.evaluate(()=>{window.__quien='B';window.__conexion={center:'10',number:'12345678',password:'simulada-B'};window.dispatchEvent(new Event('appi-auth-change'));});
 await expect(page.locator('#lpList .lp-costo-inline').last()).toContainText('Costo no disponible');
 await expect(page.locator('#lpList')).not.toContainText('$612.260');
});
test('no usa perfil viejo ni uno de un DIP distinto',async({page})=>{
 await abrir(page,null);
 await page.evaluate(()=>{localStorage.setItem('appi_lista_perfil_v2_A',JSON.stringify({dip:'2-9999999',ts:Date.now(),perfil:{categoria:'DISTRIBUIDOR JUNIOR',tributaria:'MONOTRIBUTO'}}));document.dispatchEvent(new Event('appi-psa-conectada'));});
 await expect(page.locator('#lpList .lp-costo-inline').last()).toContainText('Costo no disponible');
});
test('ignora una respuesta de perfil que llega luego del cambio de cuenta',async({page})=>{
 await abrir(page,null);
 await page.evaluate(()=>{
  window.__esperaPerfil=null;
  const anterior=window.fetch;
  window.fetch=(url,opts)=>String(url).includes('/functions/v1/consulta-serial') && opts && JSON.parse(opts.body||'{}').action==='perfil' ? new Promise(resolve=>window.__esperaPerfil=resolve) : anterior(url,opts);
  document.dispatchEvent(new Event('appi-psa-conectada'));
 });
 await expect.poll(()=>page.evaluate(()=>typeof window.__esperaPerfil)).toBe('function');
 await page.evaluate(()=>{
  window.__quien='B';window.__conexion={center:'10',number:'12345678',password:'simulada-B'};
  window.dispatchEvent(new Event('appi-auth-change'));
  window.__esperaPerfil({ok:true,json:async()=>({ok:true,perfil:{categoria:'DISTRIBUIDOR JUNIOR',tributaria:'MONOTRIBUTO'}})});
 });
 await expect(page.locator('#lpPerfilCosto')).not.toContainText('DISTRIBUIDOR JUNIOR');
 await expect(page.locator('#lpList')).not.toContainText('$612.260');
});
test('con perfil válido pero sin costo oficial no inventa ganancia para un pack',async({page})=>{
 await abrir(page,{categoria:'DISTRIBUIDOR JUNIOR',tributaria:'MONOTRIBUTO'});
 await expect(page.locator('#lpPerfilCosto')).toContainText('DISTRIBUIDOR JUNIOR');
 await page.getByRole('button',{name:'Opciones de ingreso'}).click();
 await page.fill('#lpSearch','Senior4 Bianco');
 const item=page.locator('#lpList .lp-item').first();await expect(item).toContainText('Costo no disponible');
 await item.locator('[data-act="mas"]').click();await page.locator('#lpFab').click();
 await expect(page.locator('#lpSheetGanancia')).toContainText('falta el costo de PSA');
 await expect(page.locator('#lpSheetGanancia')).toContainText('No se usa un costo estimado');
});

test('espera el descifrado de MI PSA antes de pedir el perfil',async({page})=>{
 await page.addInitScript(() => localStorage.setItem('appi_psa_privado_v2_11111111-1111-4111-8111-111111111113', JSON.stringify({center:'02',number:'9802014',password:'solo-prueba',remember:false})));
 await entrar(page);
 await page.evaluate(()=>{
  window.__cred=null;window.__consultas=0;let activar;
  const listo=new Promise(resolve=>activar=resolve);window.__activar=()=>{window.__cred={center:'02',number:'9802014',password:'simulada'};activar(window.__cred)};
  window.APPIConexionPSA={owner:()=> 'A',get:()=>window.__cred,coincideGuardada:c=>c===window.__cred,ready:()=>listo};
  const orig=window.fetch.bind(window);window.fetch=(url,opts)=>String(url).includes('/functions/v1/consulta-serial') && opts && JSON.parse(opts.body||'{}').action==='perfil' ? (window.__consultas++,Promise.resolve({ok:true,json:async()=>({ok:true,perfil:{categoria:'DISTRIBUIDOR JUNIOR',tributaria:'MONOTRIBUTO'}})})) : orig(url,opts);
 });
 await page.evaluate(()=>window.abrirLista());await continuarLista(page);const later=page.getByRole('button',{name:'Más tarde'});if(await later.isVisible())await later.click();
 await expect(page.locator('#lpPerfilCosto')).toContainText('Consultando');expect(await page.evaluate(()=>window.__consultas)).toBe(0);
 await page.evaluate(()=>window.__activar());await expect(page.locator('#lpPerfilCosto')).toContainText('DISTRIBUIDOR JUNIOR');
 await page.fill('#lpSearch','611010510');await expect(page.locator('#lpList .lp-costo-inline').last()).toContainText('$612.260');
});
test('si PSA no responde, termina la espera y descarta la respuesta tardía',async({page})=>{
 await abrir(page,null);
 await page.clock.install();
 await page.evaluate(()=>{
  let previo=window.fetch;window.__resolverTarde=null;
  window.fetch=(url,opts)=>String(url).includes('/functions/v1/consulta-serial') && opts && JSON.parse(opts.body||'{}').action==='perfil' ? new Promise(resolve=>window.__resolverTarde=resolve) : previo(url,opts);
  document.dispatchEvent(new Event('appi-psa-conectada'));
 });
 await expect.poll(()=>page.evaluate(()=>typeof window.__resolverTarde)).toBe('function');
 await expect(page.locator('#lpPerfilCosto')).toContainText('Consultando');
 await page.clock.fastForward(30001);
 await expect(page.locator('#lpPerfilCosto')).toContainText('No se pudo consultar MI PSA');
 await page.evaluate(()=>window.__resolverTarde({ok:true,json:async()=>({ok:true,perfil:{categoria:'DISTRIBUIDOR JUNIOR',tributaria:'MONOTRIBUTO'}})}));
 await expect(page.locator('#lpList .lp-costo-inline').last()).toContainText('Costo no disponible');
});
