const {test,expect}=require('@playwright/test');
async function start(page){
 await page.addInitScript(()=>{localStorage.setItem('appsi_psa_creds',JSON.stringify({center:'8',number:'12345678',password:'old-test',remember:true}));localStorage.setItem('welcomeSeen','1');localStorage.setItem('tutoVisto_v2','1');localStorage.setItem('appi_tarjetas_auto','0');localStorage.setItem('appi_aviso_psa_off','1')});
 await page.goto('/index.html',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>{window.__testUser='usuario-A';window.__profile={dip:'8-12345678',rol:'usuario'};window.APPIAuth.isEnabled=()=>true;window.APPIAuth.isLocallyAuthorized=()=>true;window.APPIAuth.userId=()=>window.__testUser;window.APPIAuth.currentProfile=()=>window.__profile;});
}
test('credencial antigua sin propietario no se usa y se borra',async({page})=>{await start(page);const r=await page.evaluate(()=>({vieja:localStorage.getItem('appsi_psa_creds'),credencial:psaGetCreds()}));expect(r).toEqual({vieja:null,credencial:null});});
test('cuentas distintas no comparten conexiones y rechaza conectar PSA de otro distribuidor',async({page})=>{
 await start(page);
 const r=await page.evaluate(()=>{
  APPIConexionPSA.set({center:'08',number:'12345678',password:'prueba-A',remember:true});
  const first=psaGetCreds().number;window.__testUser='usuario-B';window.__profile={dip:'10-87654321',rol:'usuario'};const fuga=psaGetCreds();let rechazado=false;try{APPIConexionPSA.set({center:'8',number:'12345678',password:'prueba-A'})}catch(e){rechazado=/no coincide/.test(e.message)};
  APPIConexionPSA.set({center:'10',number:'87654321',password:'prueba-B'});const second=psaGetCreds().number;window.__testUser='usuario-A';window.__profile={dip:'8-12345678',rol:'usuario'};const restored=psaGetCreds().number;return {first,fuga,rechazado,second,restored};
 });
 expect(r).toEqual({first:'12345678',fuga:null,rechazado:true,second:'87654321',restored:'12345678'});
});
test('sin sesión no expone credenciales ni permite consultarlas',async({page})=>{
 await start(page);const r=await page.evaluate(()=>{APPIConexionPSA.set({center:'8',number:'12345678',password:'prueba-A'});window.APPIAuth.isLocallyAuthorized=()=>false;let denied=false;try{APPIConexionPSA.set({center:'8',number:'12345678',password:'prueba-A'})}catch(e){denied=true}return {cred:psaGetCreds(),denied}});expect(r).toEqual({cred:null,denied:true});
});
test('una respuesta de PSA no se aplica si se cambia de cuenta durante la consulta',async({page})=>{
 await start(page);const r=await page.evaluate(async()=>{
  APPIConexionPSA.set({center:'8',number:'12345678',password:'prueba-A'});window.APPI_AUTH={url:'https://mock.example',anonKey:'test'};window.APPIAuth.accessToken=()=>'';
  let resolver;window.fetch=()=>new Promise(resolve=>resolver=resolve);const promise=psaConsultaEdge({center:'8',number:'12345678',password:'prueba-A',action:'sync'}).then(()=>false,e=>e.message.includes('cambió'));
  window.__testUser='usuario-B';window.__profile={dip:'10-87654321',rol:'usuario'};resolver({ok:true,status:200,json:async()=>({ok:true})});return await promise;
 });expect(r).toBe(true);
});
test('claves MI PSA no se envían a sincronización de datos de la nube',async({page})=>{
 await start(page);const r=await page.evaluate(()=>{APPIConexionPSA.set({center:'8',number:'12345678',password:'prueba-A'});return Object.keys(APPIDataSync.collect()).filter(k=>k.includes('psa_privado')||k==='appsi_psa_creds')});expect(r).toEqual([]);
});
test('sincronización aplica solo la cuenta vinculada y bloquea credenciales ajenas',async({page})=>{
 await start(page);const r=await page.evaluate(async()=>{
  APPIConexionPSA.set({center:'8',number:'12345678',password:'prueba-A'});window.APPI_AUTH={url:'https://mock.example',anonKey:'test'};localStorage.setItem('appsi_psa_files',JSON.stringify({linea:true,garantias:false,garantiasOrg:false}));let llamadas=0;
  window.psaConsultaEdge=async()=>{llamadas++;return {ok:true,periodo:appiPeriodoBA(),idx:{},errores:[],linea:{filas:[['DIP Nro : 8-12345678 Nombre y Apellido : TITULAR PRUEBA Categoría : L País : Argentina'],['','Nivel','Nombre','Cat.','Teléfono','Estado','PB Mes Actual','Alta'],['','1','[8-10000001] PERSONA PRUEBA','DJ','','C','3','']],par:[]}}};
  const ajena=await sincronizarTodoPSA({center:'10',number:'87654321',password:'prueba-B'});const own=await sincronizarTodoPSA(psaGetCreds());return {ajena,own,llamadas,n:JSON.parse(localStorage.getItem('equipoData')).personas.length};
 });expect(r).toEqual({ajena:false,own:true,llamadas:1,n:1});
});
test('cerrar sesión quita conexión PSA del dispositivo',async({page})=>{
 await start(page);const r=await page.evaluate(async()=>{APPIConexionPSA.set({center:'8',number:'12345678',password:'prueba-A'});window.APPIAuth.logout=async()=>{};await APPIDataSync.logoutAndLock({removeCache:false});return {cred:psaGetCreds(),hayClave:!!localStorage.getItem('appi_psa_privado_v2_usuario-A')};});expect(r).toEqual({cred:null,hayClave:false});
});
test('un Bono recibido después de cambiar de cuenta no se guarda en la nueva',async({page})=>{
 await start(page);const r=await page.evaluate(async()=>{
  APPIConexionPSA.set({center:'8',number:'12345678',password:'prueba-A'});window.APPI_AUTH={url:'https://mock.example',anonKey:'test'};
  let resolver;window.fetch=()=>new Promise(resolve=>resolver=resolve);
  const p=APBon.fetch().then(()=>false,()=>true);window.__testUser='usuario-B';window.__profile={dip:'10-87654321',rol:'usuario'};
  resolver({ok:true,json:async()=>({ok:true,bonos:{nombre:'persona anterior'}})});
  return {rechazado:await p,cache:localStorage.getItem('appi_bonos_v1')};
 });expect(r).toEqual({rechazado:true,cache:null});
});

test('la credencial se guarda cifrada y nunca en claro',async({page})=>{
 await start(page);const r=await page.evaluate(async()=>{
  APPIConexionPSA.set({center:'8',number:'12345678',password:'prueba-A'});
  await new Promise(function(res){setTimeout(res,500)});
  const raw=localStorage.getItem('appi_psa_privado_v2_usuario-A')||'';
  return {clave:(psaGetCreds()||{}).password,crudo:raw,cifrado:raw.indexOf('"e":"aesgcm"')>=0,contieneClave:raw.indexOf('prueba-A')>=0};
 });expect(r.clave).toBe('prueba-A');expect(r.cifrado).toBe(true);expect(r.contieneClave).toBe(false);
});
test('una cuenta distinta no lee la credencial cifrada de otra',async({page})=>{
 await start(page);const r=await page.evaluate(async()=>{
  APPIConexionPSA.set({center:'8',number:'12345678',password:'prueba-A'});
  await new Promise(function(res){setTimeout(res,500)});
  const crudoA=localStorage.getItem('appi_psa_privado_v2_usuario-A')||'';
  window.__testUser='usuario-B';window.__profile={dip:'10-87654321',rol:'usuario'};
  const ajena=psaGetCreds();
  window.__testUser='usuario-A';window.__profile={dip:'8-12345678',rol:'usuario'};
  const propia=psaGetCreds();
  return {ajena:ajena,propia:(propia||{}).password,cifrada:crudoA.indexOf('"e":"aesgcm"')>=0};
 });expect(r.ajena).toBeNull();expect(r.propia).toBe('prueba-A');expect(r.cifrada).toBe(true);
});
test('la credencial cifrada se vuelve a leer despues de recargar',async({page})=>{
 await start(page);
 await page.evaluate(async()=>{APPIConexionPSA.set({center:'8',number:'12345678',password:'prueba-A'});await new Promise(function(res){setTimeout(res,500)});});
 await page.addInitScript(()=>{localStorage.setItem('welcomeSeen','1');localStorage.setItem('tutoVisto_v2','1');localStorage.setItem('appi_tarjetas_auto','0');localStorage.setItem('appi_aviso_psa_off','1');window.__testUser='usuario-A';window.__profile={dip:'8-12345678',rol:'usuario'};window.APPIAuth.isEnabled=()=>true;window.APPIAuth.isLocallyAuthorized=()=>true;window.APPIAuth.userId=()=>window.__testUser;window.APPIAuth.currentProfile=()=>window.__profile;});
 await page.reload({waitUntil:'domcontentloaded'});
 await page.evaluate(()=>{window.__testUser='usuario-A';window.__profile={dip:'8-12345678',rol:'usuario'};window.APPIAuth.isEnabled=()=>true;window.APPIAuth.isLocallyAuthorized=()=>true;window.APPIAuth.userId=()=>window.__testUser;window.APPIAuth.currentProfile=()=>window.__profile;});
 const r=await page.evaluate(async()=>{await APPIConexionPSA.ready();const c=psaGetCreds()||{};return {clave:c.password,crudo:localStorage.getItem('appi_psa_privado_v2_usuario-A')||''};});
 expect(r.clave).toBe('prueba-A');expect(r.crudo.indexOf('"e":"aesgcm"')).toBeGreaterThanOrEqual(0);
});
