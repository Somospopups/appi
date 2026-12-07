const {test,expect}=require('@playwright/test');
async function iniciar(page){
 await page.addInitScript(()=>{localStorage.setItem('welcomeSeen','1');localStorage.setItem('tutoVisto_v2','1');localStorage.setItem('appi_tarjetas_auto','0');localStorage.setItem('appi_aviso_psa_off','1')});
 await page.goto('/index.html',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>{APPIAuth.isEnabled=()=>true;APPIAuth.isLocallyAuthorized=()=>true;APPIAuth.userId=()=>"cuenta-prueba";APPIAuth.currentProfile=()=>({dip:"02-9999999",rol:"usuario"});APPIConexionPSA.set({center:'02',number:'9999999',password:'dummy',remember:false});});
}
async function sinPopup(page){await expect(page.locator('#appiActividadFondo, #appiActividadChip, #appiActividadCaja')).toHaveCount(0);}
test('la Línea se actualiza sin mostrar popup ni botón flotante',async({page})=>{
 await iniciar(page);
 await page.evaluate(()=>{window.APPI_AUTH={url:'https://mock.supabase.co',anonKey:'test'};localStorage.setItem('appsi_psa_files',JSON.stringify({linea:true,garantias:false,garantiasOrg:false}));window.psaConsultaEdge=()=>new Promise(r=>window.__responder=r);window.__sync=sincronizarTodoPSA(psaGetCreds());});
 await sinPopup(page);
 const resultado=await page.evaluate(async()=>{window.__responder({ok:true,periodo:window.appiPeriodoBA(),errores:[],idx:{},linea:{filas:[['DIP Nro : 02-9999999 Nombre y Apellido : TITULAR PRUEBA Categoría : L País : Argentina'],['','Nivel','Nombre','Cat.','Teléfono','Estado','PB Mes Actual','Alta'],['','1','[02-1000001] PERSONA PRUEBA','D','','C','5','']],par:[]}});const ok=await window.__sync;return {ok,personas:JSON.parse(localStorage.getItem('equipoData')).personas.length};});
 expect(resultado).toEqual({ok:true,personas:1});await sinPopup(page);
});
test('si falla PSA conserva los datos y registra el fallo sin popup de carga',async({page})=>{
 await iniciar(page);
 const r=await page.evaluate(async()=>{window.APPI_AUTH={url:'https://mock.supabase.co',anonKey:'test'};localStorage.setItem('appsi_psa_files',JSON.stringify({linea:true,garantias:false,garantiasOrg:false}));localStorage.setItem('equipoData',JSON.stringify({titular:{nombre:'T'},personas:[{nombre:'Persona anterior',cat:'D',nivel:1}],raices:[]}));window.psaConsultaEdge=async()=>{throw new Error('red')};const ok=await sincronizarTodoPSA(psaGetCreds());return {ok,estado:localStorage.getItem('appi_linea_estado'),n:JSON.parse(localStorage.getItem('equipoData')).personas.length}});
 expect(r.ok).toBe(false);expect(r.estado).toContain('No se pudo actualizar');expect(r.n).toBe(1);await sinPopup(page);
});
test('Histórico mantiene el error propio sin popup de carga',async({page})=>{
 await iniciar(page);
 await page.evaluate(()=>{window.psaSincronizarHistorico=()=>new Promise((_r,reject)=>window.__fallar=reject);window.__hist=__APPI_HISTORICO__.syncPSAPeriod('2026-11',{user:false})});
 await sinPopup(page);const r=await page.evaluate(async()=>{window.__fallar(Error('prueba'));const r=await window.__hist;return {status:r.status,error:String(r.error)}});expect(r.status).toBe('error');expect(r.error).toContain('prueba');await sinPopup(page);
});
