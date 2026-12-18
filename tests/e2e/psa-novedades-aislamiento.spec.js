const { test, expect } = require('@playwright/test');
const fs = require('fs');
const novedades = fs.readFileSync('appi-psa-novedades.js','utf8');
async function setup(page) {
 await page.goto('/index.html', { waitUntil:'domcontentloaded' });
 await page.evaluate(() => {
  document.body.innerHTML='<div id="psaNovedadesWrap"><div id="psaNovedadesHead"></div><div id="psaNovedadesBody"></div></div>';
  window.__owner='A'; window.__requests=[];
  window.APPI_AUTH={url:'https://test.invalid',anonKey:'test'};
  window.APPIAuth={accessToken:()=>window.__owner};
  window.APPIConexionPSA={owner:()=>window.__owner, get:()=>window.__owner ? {center:'1',number:window.__owner,password:'test-'+window.__owner}:null, coincideGuardada:c=>!!window.__owner && c.number===window.__owner && c.password==='test-'+window.__owner};
  window.fetch=()=>new Promise(resolve=>window.__requests.push(resolve));
 });
 await page.addScriptTag({ content:novedades });
}
test('el contenido de A no se reutiliza para B',async({page})=>{
 await setup(page);await page.evaluate(()=>APPINovedadesPSA.abrir());
 await page.evaluate(()=>window.__requests[0]({ok:true,json:async()=>({ok:true,chats:[{nombre:'Cuenta A',mensajes:[{texto:'Ejemplo'}]}]})}));
 await expect(page.locator('#psaNovedadesBody')).toContainText('Cuenta A');
 await page.evaluate(()=>{window.__owner='B';window.dispatchEvent(new Event('appi-auth-change'));APPINovedadesPSA.abrir()});
 await expect(page.locator('#psaNovedadesBody')).not.toContainText('Cuenta A');
 expect(await page.evaluate(()=>window.__requests.length)).toBe(2);
 await page.evaluate(()=>window.__requests[1]({ok:true,json:async()=>({ok:true,chats:[{nombre:'Cuenta B',mensajes:[{texto:'Ejemplo'}]}]})}));
 await expect(page.locator('#psaNovedadesBody')).toContainText('Cuenta B');
});
test('la respuesta tardía de A no pinta ni reemplaza el contenido de B',async({page})=>{
 await setup(page);await page.evaluate(()=>{APPINovedadesPSA.abrir();window.__owner='B';window.dispatchEvent(new Event('appi-auth-change'));APPINovedadesPSA.abrir()});
 await page.evaluate(()=>window.__requests[1]({ok:true,json:async()=>({ok:true,chats:[{nombre:'Cuenta B',mensajes:[{texto:'Ejemplo'}]}]})}));
 await expect(page.locator('#psaNovedadesBody')).toContainText('Cuenta B');
 await page.evaluate(()=>window.__requests[0]({ok:true,json:async()=>({ok:true,chats:[{nombre:'Cuenta A',mensajes:[{texto:'Ejemplo'}]}]})}));
 await page.waitForTimeout(100);await expect(page.locator('#psaNovedadesBody')).not.toContainText('Cuenta A');await expect(page.locator('#psaNovedadesBody')).toContainText('Cuenta B');
});
test('desconectar elimina el contenido visible y la respuesta pendiente',async({page})=>{
 await setup(page);await page.evaluate(()=>{APPINovedadesPSA.abrir();window.__owner='';document.dispatchEvent(new Event('appi-psa-desconectada'));window.__requests[0]({ok:true,json:async()=>({ok:true,chats:[{nombre:'Cuenta A',mensajes:[{texto:'Ejemplo'}]}]})})});
 await page.waitForTimeout(100);await expect(page.locator('#psaNovedadesBody')).not.toContainText('Cuenta A');await expect(page.locator('#psaNovedadesWrap')).toBeHidden();
});
test('presenta galería sin duplicados y rechaza URLs ajenas a PSA',async({page})=>{
 await setup(page);await page.evaluate(()=>APPINovedadesPSA.abrir());
 await page.evaluate(()=>window.__requests[0]({ok:true,json:async()=>({ok:true,chats:[{nombre:'Difusión',mensajes:[{texto:'Novedad',adjunto:{tipo:'IMG',url:'https://assets.psa.com.ar/flyer.jpg'}}]}],flyers:[{tipo:'IMG',url:'https://assets.psa.com.ar/flyer.jpg'},{tipo:'PDF',url:'https://psaenaccion.psa.com.ar/media/aviso.pdf'},{tipo:'IMG',url:'https://example.com/flyer.jpg'},{tipo:'IMG',url:'javascript:alert(1)'}]})}));
 await page.locator('.psa-novedad summary').click();
 await expect(page.getByText('Flyers para compartir')).toBeVisible();
 await expect(page.locator('.psa-flyer')).toHaveCount(2);
 await expect(page.locator('.psa-flyer img')).toHaveCount(1);
 await expect(page.locator('.psa-flyer a')).toHaveCount(2);
 expect(await page.locator('.psa-flyer a').allTextContents()).toEqual(['Abrir','Abrir']);
 expect(await page.locator('.psa-flyer a').evaluateAll(a=>a.every(x=>x.href.startsWith('https://') && new URL(x.href).hostname.endsWith('.psa.com.ar')))).toBe(true);
});
test('si falla la descarga informa abrir en PSA sin fingir éxito',async({page})=>{
 await setup(page);await page.evaluate(()=>APPINovedadesPSA.abrir());
 await page.evaluate(()=>window.__requests[0]({ok:true,json:async()=>({ok:true,chats:[],flyers:[{tipo:'PDF',url:'https://psaenaccion.psa.com.ar/media/aviso.pdf'}]})}));
 await expect(page.getByText('Archivos sin categoría identificada')).toBeVisible();
 await page.locator('[data-psa-flyer]').click();
 await page.evaluate(()=>window.__requests[1]({ok:false}));
 await expect(page.locator('.psa-flyer-estado')).toContainText('No se pudo preparar el archivo');
});
test('respuesta de archivo no inicia descarga si cambió de cuenta',async({page})=>{
 await setup(page);await page.evaluate(()=>APPINovedadesPSA.abrir());
 await page.evaluate(()=>window.__requests[0]({ok:true,json:async()=>({ok:true,chats:[],flyers:[{tipo:'PDF',url:'https://psaenaccion.psa.com.ar/media/aviso.pdf'}]})}));
 await page.locator('[data-psa-flyer]').click();
 await page.evaluate(()=>{window.__owner='B';window.dispatchEvent(new Event('appi-auth-change'));window.__requests[1]({ok:true,url:'https://psaenaccion.psa.com.ar/media/aviso.pdf',blob:async()=>new Blob(['%PDF'],{type:'application/pdf'})})});
 await expect(page.locator('#psaNovedadesBody')).toBeEmpty();
});
test('informa claramente cuando la función aún no está desplegada',async({page})=>{
 await setup(page);await page.evaluate(()=>APPINovedadesPSA.abrir());
 await page.evaluate(()=>window.__requests[0]({ok:false,status:404,json:async()=>({code:'NOT_FOUND'})}));
 await expect(page.locator('#psaNovedadesBody')).toContainText('aún no está desplegada');
});
test('permite descargar un flyer válido de PSA cuando el navegador lo admite',async({page})=>{
 await setup(page);await page.evaluate(()=>{Object.defineProperty(navigator,'share',{configurable:true,value:undefined});APPINovedadesPSA.abrir()});
 await page.evaluate(()=>window.__requests[0]({ok:true,json:async()=>({ok:true,chats:[],flyers:[{tipo:'PDF',url:'https://psaenaccion.psa.com.ar/media/aviso.pdf'}]})}));
 await page.locator('[data-psa-flyer]').click();
 const descarga=page.waitForEvent('download');
 await page.evaluate(()=>window.__requests[1]({ok:true,url:'https://psaenaccion.psa.com.ar/media/aviso.pdf',blob:async()=>new Blob(['%PDF-ejemplo'],{type:'application/pdf'})}));
 expect((await descarga).suggestedFilename()).toBe('flyer-psa.pdf');
 await expect(page.locator('.psa-flyer-estado')).toContainText('Se inició la descarga');
});
test('presenta novedades con formato legible y elimina contenido peligroso',async({page})=>{
 await setup(page);await page.evaluate(()=>{window.__alerta=false;APPINovedadesPSA.abrir()});
 await page.evaluate(()=>window.__requests[0]({ok:true,json:async()=>({ok:true,chats:[{nombre:'Argentina',mensajes:[{texto:'<p><strong>Legales con vigencia</strong></p><p>Información oficial y <a href="https://psa.com.ar/ayuda" onclick="window.__alerta=true">ver más</a>.</p><script>window.__alerta=true</script><img src=x onerror="window.__alerta=true"><a href="javascript:alert(1)">Enlace inseguro</a>'}]}]})}));
 const card=page.locator('.psa-novedad');await expect(card.locator('summary')).toContainText('Argentina');
 await expect(card.locator('.psa-mensaje-texto')).toBeHidden();await card.locator('summary').click();
 await expect(card.locator('strong')).toHaveText('Legales con vigencia');
 await expect(card.locator('.psa-mensaje-texto')).not.toContainText('<strong>');
 await expect(card.locator('a')).toHaveCount(1);await expect(card.locator('a')).toHaveAttribute('rel','noopener noreferrer');
 expect(await page.evaluate(()=>window.__alerta)).toBe(false);
});
test('informa si falló la lectura de mensajes de un canal',async({page})=>{
 await setup(page);await page.evaluate(()=>APPINovedadesPSA.abrir());
 await page.evaluate(()=>window.__requests[0]({ok:true,json:async()=>({ok:true,chats:[{nombre:'PSA',mensajes:[],detalle:'Fallo remoto'}]})}));
 await page.locator('.psa-novedad summary').click();await expect(page.getByText('No se pudieron cargar todos los mensajes de esta novedad. Volvé a intentar más tarde.')).toBeVisible();
});

test('asocia flyers solamente con su canal y separa los archivos sin origen',async({page})=>{
 await setup(page);await page.evaluate(()=>APPINovedadesPSA.abrir());
 await page.evaluate(()=>window.__requests[0]({ok:true,json:async()=>({ok:true,chats:[
  {nombre:'Argentina',mensajes:[{texto:'Uno',adjunto:{tipo:'IMG',url:'https://assets.psa.com.ar/ar.jpg'}}]},
  {nombre:'Bolivia',mensajes:[{texto:'Dos',adjunto:{tipo:'IMG',url:'https://assets.psa.com.ar/bo.jpg'}}]}],
  flyers:[{tipo:'IMG',url:'https://assets.psa.com.ar/ar.jpg'},{tipo:'IMG',url:'https://assets.psa.com.ar/bo.jpg'},{tipo:'PDF',url:'https://assets.psa.com.ar/otro.pdf'}]})}));
 const ar=page.locator('.psa-novedad').filter({hasText:'Argentina'}), bo=page.locator('.psa-novedad').filter({hasText:'Bolivia'});
 await ar.locator('summary').click();await bo.locator('summary').click();
 await expect(ar.locator('img')).toHaveAttribute('src','https://assets.psa.com.ar/ar.jpg');
 await expect(bo.locator('img')).toHaveAttribute('src','https://assets.psa.com.ar/bo.jpg');
 await expect(page.locator('#psaNovedadesBody > .psa-flyers')).toContainText('Archivos sin categoría identificada');
 await expect(page.locator('#psaNovedadesBody > .psa-flyers .psa-flyer a')).toHaveAttribute('href','https://assets.psa.com.ar/otro.pdf');
 await ar.locator('[data-psa-flyer]').click();await page.evaluate(()=>window.__requests[1]({ok:false}));
 await expect(ar.locator('.psa-flyer-estado')).toContainText('No se pudo preparar');
 await expect(bo.locator('.psa-flyer-estado')).toBeEmpty();
});
test('vuelve clickeables enlaces de texto y HTML sin ejecutar enlaces inseguros',async({page})=>{
 await setup(page);await page.evaluate(()=>APPINovedadesPSA.abrir());
 await page.evaluate(()=>window.__requests[0]({ok:true,json:async()=>({ok:true,chats:[{nombre:'Argentina',mensajes:[{texto:'<p>Visita https://ejemplo.com/promo?x=1&amp;y=2, o bit.ly/prueba. <a href="https://psa.com.ar/oferta">Oferta</a> <a href="javascript:alert(1)">No seguro</a></p>'}]}]})}));
 await page.locator('.psa-novedad summary').click();
 let links=page.locator('.psa-mensaje-texto a');await expect(links).toHaveCount(3);
 await expect(links.nth(0)).toHaveAttribute('href','https://ejemplo.com/promo?x=1&y=2');
 await expect(links.nth(1)).toHaveAttribute('href','https://bit.ly/prueba');
 await expect(links.nth(2)).toHaveAttribute('href','https://psa.com.ar/oferta');
 await expect(links.nth(0)).toHaveAttribute('target','_blank');
 await expect(links.nth(0)).toHaveAttribute('rel','noopener noreferrer');
});
test('cada placa queda junto al mensaje del que proviene, incluso a partir del quinto mensaje',async({page})=>{
 await setup(page);await page.evaluate(()=>APPINovedadesPSA.abrir());
 await page.evaluate(()=>window.__requests[0]({ok:true,json:async()=>({ok:true,chats:[
  {nombre:'Argentina',mensajes:[
   {texto:'Anuncio uno',adjunto:{tipo:'IMG',url:'https://assets.psa.com.ar/uno.jpg'}},
   {texto:'Anuncio dos',adjunto:{tipo:'IMG',url:'https://assets.psa.com.ar/dos.jpg'}},
   {texto:'Tercero'},{texto:'Cuarto'},
   {texto:'Quinto',adjunto:{tipo:'IMG',url:'https://assets.psa.com.ar/cinco.jpg'}}]},
  {nombre:'Bolivia',mensajes:[{texto:'Otro país',adjunto:{tipo:'IMG',url:'https://assets.psa.com.ar/bolivia.jpg'}}]}],flyers:[]})}));
 const ar=page.locator('.psa-novedad').filter({hasText:'Argentina'}), bo=page.locator('.psa-novedad').filter({hasText:'Bolivia'});
 await ar.locator('summary').click();await bo.locator('summary').click();
 await expect(ar.locator('.psa-mensaje')).toHaveCount(5);
 await expect(ar.locator('.psa-mensaje').nth(0).locator('img')).toHaveAttribute('src','https://assets.psa.com.ar/uno.jpg');
 await expect(ar.locator('.psa-mensaje').nth(1).locator('img')).toHaveAttribute('src','https://assets.psa.com.ar/dos.jpg');
 await expect(ar.locator('.psa-mensaje').nth(4).locator('img')).toHaveAttribute('src','https://assets.psa.com.ar/cinco.jpg');
 await expect(bo.locator('img')).toHaveAttribute('src','https://assets.psa.com.ar/bolivia.jpg');
});

test('al volver a abrir consulta otra vez y presenta una novedad posterior',async({page})=>{
 await setup(page);await page.evaluate(()=>APPINovedadesPSA.abrir());
 await page.evaluate(()=>window.__requests[0]({ok:true,json:async()=>({ok:true,chats:[{nombre:'Anterior',mensajes:[{texto:'Antes'}]}]})}));
 await expect(page.locator('#psaNovedadesBody')).toContainText('Anterior');
 await page.evaluate(()=>{document.querySelector('#psaNovedadesHead').click();document.querySelector('#psaNovedadesHead').click()});
 expect(await page.evaluate(()=>window.__requests.length)).toBe(2);
 await page.evaluate(()=>window.__requests[1]({ok:true,json:async()=>({ok:true,chats:[{nombre:'Lanzamiento ArSen',mensajes:[{texto:'Mensaje simulado'}]}]})}));
 await expect(page.locator('#psaNovedadesBody')).toContainText('Lanzamiento ArSen');
});
test('avisa consulta incompleta en vez de decir que no hay novedades',async({page})=>{
 await setup(page);await page.evaluate(()=>APPINovedadesPSA.abrir());
 await page.evaluate(()=>window.__requests[0]({ok:true,json:async()=>({ok:true,chats:[],incompleto:true})}));
 await expect(page.locator('#psaNovedadesBody')).toContainText('No se pudieron revisar todos');
 await expect(page.locator('#psaNovedadesBody')).not.toContainText('no tiene novedades');
});
