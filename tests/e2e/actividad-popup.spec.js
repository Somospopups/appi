const {test,expect}=require('@playwright/test');
async function iniciar(page){
 await page.addInitScript(()=>{localStorage.setItem('welcomeSeen','1');localStorage.setItem('tutoVisto_v2','1');localStorage.setItem('appi_tarjetas_auto','0');localStorage.setItem('appi_aviso_psa_off','1')});
 await page.goto('/index.html',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>{APPIAuth.isEnabled=()=>true;APPIAuth.isLocallyAuthorized=()=>true;APPIAuth.userId=()=>"popup-prueba";APPIAuth.currentProfile=()=>({dip:"02-9999999",rol:"usuario"});APPIConexionPSA.set({center:'02',number:'9999999',password:'dummy',remember:false});});
}
test('popup visible muestra consulta real, termina e informa informes y permite minimizar',async({page})=>{
 await iniciar(page);
 await page.evaluate(()=>{
  window.APPI_AUTH={url:'https://mock.supabase.co',anonKey:'test'};
  localStorage.setItem('appsi_psa_files',JSON.stringify({linea:true,garantias:false,garantiasOrg:false}));
  window.__responder=null;window.psaConsultaEdge=()=>new Promise(r=>window.__responder=r);
  window.__sync=sincronizarTodoPSA({center:'02',number:'9999999',password:'dummy'});
 });
 const popup=page.locator('#appiActividadFondo');await expect(popup).toBeVisible();await expect(popup).toContainText('APPI está trabajando');await expect(popup).toContainText('Línea descendente');
 await popup.getByRole('button',{name:'Minimizar'}).click();await expect(popup).toBeHidden();await expect(page.locator('#appiActividadChip')).toBeVisible();await page.locator('#appiActividadChip').click();
 await page.evaluate(()=>window.__responder({ok:true,periodo:window.appiPeriodoBA(),errores:[],idx:{},linea:{filas:[['DIP Nro : 02-9999999 Nombre y Apellido : TITULAR PRUEBA Categoría : L País : Argentina'],['','Nivel','Nombre','Cat.','Teléfono','Estado','PB Mes Actual','Alta'],['','1','[02-1000001] PERSONA PRUEBA','D','','C','5','']],par:[]}}));
 await expect(popup).toContainText('APPI terminó');await expect(popup).toContainText('Actualizados: Línea descendente');await expect(popup).not.toContainText('dummy');
});
test('fallo muestra pendientes y datos guardados, nunca éxito',async({page})=>{
 await iniciar(page);
 await page.evaluate(async()=>{window.APPI_AUTH={url:'https://mock.supabase.co',anonKey:'test'};localStorage.setItem('appsi_psa_files',JSON.stringify({linea:true,garantias:false,garantiasOrg:false}));window.psaConsultaEdge=async()=>{throw new Error('red')};await sincronizarTodoPSA({center:'02',number:'9999999',password:'dummy'})});
 const popup=page.locator('#appiActividadFondo');await expect(popup).toBeVisible();await expect(popup).toContainText('Actualización con pendientes');await expect(popup).toContainText('No se pudo actualizar desde PSA');await expect(popup).toContainText('datos guardados');
});
test('tareas simultáneas no desaparecen al terminar una, se muestran fallos',async({page})=>{
 await iniciar(page);
 await page.evaluate(()=>{window.__a=APPIActividad.iniciar('Leyendo la nube…');window.__b=APPIActividad.iniciar('Consultando Línea…');APPIActividad.terminar(window.__a,'error','No se pudo leer la nube.');});
 await expect(page.locator('#appiActividadFondo')).toContainText('APPI está trabajando');await expect(page.locator('#appiActividadFondo')).toContainText('Consultando Línea');
 await page.evaluate(()=>APPIActividad.terminar(window.__b,'ok','Línea descendente actualizada.'));
 await expect(page.locator('#appiActividadFondo')).toContainText('Actualización con pendientes');await expect(page.locator('#appiActividadFondo')).toContainText('No se pudo leer la nube');await expect(page.locator('#appiActividadFondo')).toContainText('Línea descendente actualizada');
});
test('Histórico indica mes y no asegura éxito cuando PSA falla',async({page})=>{
 await iniciar(page);
 await page.evaluate(()=>{window.psaSincronizarHistorico=()=>new Promise((_r,reject)=>window.__fallar=reject);window.__hist=__APPI_HISTORICO__.syncPSAPeriod('2026-11',{user:false})});
 await expect(page.locator('#appiActividadFondo')).toContainText('2026-11');await page.evaluate(()=>window.__fallar(Error('prueba')));
 await expect(page.locator('#appiActividadFondo')).toContainText('No se pudo actualizar el cierre 2026-11');
});
test('respuesta parcial distingue archivo leído del pendiente',async({page})=>{
 await iniciar(page);
 await page.evaluate(async()=>{window.APPI_AUTH={url:'https://mock.supabase.co',anonKey:'test'};localStorage.setItem('appsi_psa_files',JSON.stringify({linea:true,garantias:true,garantiasOrg:false}));window.psaConsultaEdge=async()=>({ok:true,periodo:window.appiPeriodoBA(),errores:[],idx:{},linea:{filas:[['DIP Nro : 02-9999999 Nombre y Apellido : TITULAR PRUEBA Categoría : L País : Argentina'],['','Nivel','Nombre','Cat.','Teléfono','Estado','PB Mes Actual','Alta'],['','1','[02-1000001] PERSONA PRUEBA','D','','C','5','']],par:[]},garantias:null});await sincronizarTodoPSA({center:'02',number:'9999999',password:'dummy'})});
 const p=page.locator('#appiActividadFondo');await expect(p).toContainText('Actualización con pendientes');await expect(p).toContainText('Actualizados: Línea descendente');await expect(p).toContainText('Pendientes: Garantías de usuarios');
});
test('popup cabe en un celular pequeño y respeta movimiento reducido',async({browser})=>{
 const context=await browser.newContext({viewport:{width:320,height:568},reducedMotion:'reduce'});const page=await context.newPage();await iniciar(page);await page.evaluate(()=>window.APPIActividad.iniciar('Consultando en PSA: Línea descendente y Garantías de usuarios…'));
 const rect=await page.locator('#appiActividadCaja').boundingBox();expect(rect.x).toBeGreaterThanOrEqual(0);expect(rect.x+rect.width).toBeLessThanOrEqual(320);await expect(page.locator('.aa-bar i')).toHaveCSS('animation-name','none');
 await page.screenshot({path:'/home/user/v936-popup.png'});await context.close();
});
