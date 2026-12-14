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
