/* MI PSA es local y sólo accesible a la cuenta APPI que lo guardó.
 *
 * v942 · La credencial se guarda cifrada en el dispositivo (AES-GCM 256 con
 * clave derivada de la cuenta APPI que la guardó, PBKDF2-SHA256 sobre el
 * identificador y el DIP de esa cuenta). Es cifrado real, no ofuscación:
 * protege contra lectura casual de localStorage (copias, respaldos, soporte,
 * otra persona con el mismo navegador) y contra otra cuenta que no tiene esos
 * datos a mano. No es un almacén seguro frente a alguien con acceso completo
 * al navegador y al código de la app: nada guardado en el navegador lo es.
 * Cerrar sesión borra la credencial del dispositivo.
 *
 * La API sigue siendo síncrona porque cuatro módulos la usan así. Se mantiene
 * un mapa en memoria con lo ya descifrado, y el formato anterior en claro se
 * sigue leyendo (y se re-cifra apenas se puede) para no dejar nadie sin
 * conexión al actualizar.
 */
(function(){'use strict';
const LEGACY='appsi_psa_creds', PREFIX='appi_psa_privado_v2_';
// El valor antiguo no tiene propietario comprobable: jamás se migra ni se usa.
try{localStorage.removeItem(LEGACY);if(!localStorage.getItem('appi_psa_aislamiento_v937')){['appi_bonos_v1','appi_linea_v1','appi_linea_lastFetch','appi_linea_estado','appsi_psa_files','appsi_psa_lastSync','appsi_psa_cache_minegocio','appsi_psa_idx','appi_dip_perfil_v1'].forEach(k=>localStorage.removeItem(k));localStorage.setItem('appi_psa_aislamiento_v937','1')}}catch(e){}

const mem = Object.create(null);   // id -> credencial ya descifrada
const pend = Object.create(null);  // id -> promesa de descifrado en curso
let unlockPromise = null;

function owner(){
 try{const a=window.APPIAuth;if(!a||!a.isEnabled()||!a.isLocallyAuthorized())return '';return String(a.userId()||'')}catch(e){return ''}
}
function digits(x){return String(x||'').replace(/\D/g,'').replace(/^0+(?=\d)/,'')}
function coincide(c){
 try{const p=window.APPIAuth.currentProfile();if(!p||p.rol==='admin'||!p.dip)return false;
  const parts=String(p.dip).split('-');if(parts.length!==2)return false;
  return digits(parts[0])===digits(c.center) && digits(parts[1])===digits(c.number);
 }catch(e){return false}
}
function claveSesion(){
 // Estable entre recargas y entre refrescos de token: si se usara el
 // access_token, un refresh dejaría la credencial guardada ilegible. Se arma
 // con el identificador de la cuenta y su DIP, que no comparten dos cuentas.
 try{const a=window.APPIAuth;if(!a)return '';
  const id=String(a.userId()||'');
  let dip='';try{const p=a.currentProfile&&a.currentProfile();dip=p&&p.dip?String(p.dip):''}catch(e){}
  if(!id)return '';
  return id+'|'+dip+'|appi-cuenta-v1';
 }catch(e){return ''}
}
function b64(buf){
 const b=new Uint8Array(buf);let s='';
 for(let i=0;i<b.length;i++)s+=String.fromCharCode(b[i]);
 try{return btoa(s)}catch(e){return ''}
}
function unb64(s){
 const bin=atob(s);const b=new Uint8Array(bin.length);
 for(let i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);
 return b;
}
async function claveDerivada(id,salt){
 const base=claveSesion();
 if(!base)throw Error('sin sesión APPI para descifrar.');
 const mat=await crypto.subtle.importKey('raw',new TextEncoder().encode(base),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey(
  {name:'PBKDF2',salt:new TextEncoder().encode(salt),iterations:100000,hash:'SHA-256'},
  mat,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function cifrar(id,obj){
 const salt='appi-lpm-salt-v1|'+id;
 const k=await claveDerivada(id,salt);
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(JSON.stringify(obj)));
 return JSON.stringify({e:'aesgcm',v:1,iv:b64(iv.buffer),data:b64(data)});
}
async function descifrar(id,raw){
 const p=JSON.parse(raw);
 const salt='appi-lpm-salt-v1|'+id;
 const k=await claveDerivada(id,salt);
 const buf=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(p.iv)},k,unb64(p.data));
 return JSON.parse(new TextDecoder().decode(buf));
}
function leerCrudo(id){
 try{return localStorage.getItem(PREFIX+id)||''}catch(e){return ''}
}
function esCifrado(raw){try{return !!raw && JSON.parse(raw).e==='aesgcm'}catch(e){return false}}
function esPlano(raw){try{const o=JSON.parse(raw);return !!(o&&o.center&&o.number)}catch(e){return false}}

function guardar(id,obj){
 if(!obj)return;
 // Nunca se escribe en claro: mientras se cifra, la credencial vive sólo en
 // memoria (mem) y get() la sirve desde ahí. Si mientras tanto se cerró la
 // sesión o se cambió de cuenta, el resultado se descarta: el cifrado en
 // curso no puede volver a dejar un blob en el dispositivo.
 cifrar(id,obj).then(function(cif){try{if(mem[id]===obj)localStorage.setItem(PREFIX+id,cif)}catch(e){}}).catch(function(e){try{console.error('APPI: no se pudo cifrar la credencial',e)}catch(_){}});
}

function get(){
 const id=owner();if(!id)return null;
 if(mem[id])return mem[id];
 const raw=leerCrudo(id);
 if(!raw)return null;
 if(esPlano(raw)){ // formato anterior en claro: se usa y se re-cifra
  try{const o=JSON.parse(raw);if(!coincide(o))return null;mem[id]=o;recifrar(id,o);return o}catch(e){return null}}
 if(esCifrado(raw)){
  if(!pend[id]){
   pend[id]=descifrar(id,raw).then(function(o){if(owner()!==id || leerCrudo(id)!==raw || !coincide(o))return null;mem[id]=o;return o}).catch(function(){return null}).then(function(o){delete pend[id];return o});
  }
  return mem[id]||null;
 }
 return null;
}
function recifrar(id,obj){
 cifrar(id,obj).then(function(cif){try{if(mem[id]===obj)localStorage.setItem(PREFIX+id,cif)}catch(e){}}).catch(function(){});
}
function set(c){
 const id=owner();
 if(!id)throw Error('Ingresá a tu cuenta APPI antes de conectar MI PSA.');
 if(!c||!c.center||!c.number||!c.password)throw Error('Completá los datos de MI PSA.');
 if(!coincide(c))throw Error('La cuenta MI PSA no coincide con el distribuidor de esta cuenta APPI. Para usar otra cuenta, cerrá sesión e ingresá a su APPI.');
 const copia={center:c.center,number:c.number,password:c.password,remember:c.remember!==false,ts:c.ts||Date.now()};
 mem[id]=copia;
 guardar(id,copia);
 try{localStorage.removeItem(LEGACY)}catch(e){}
 try{document.dispatchEvent(new CustomEvent('appi-psa-conectada'))}catch(e){}
 return true;
}
function coincideGuardada(c){const saved=get();return !!(saved&&c&&digits(saved.center)===digits(c.center)&&digits(saved.number)===digits(c.number)&&saved.password===c.password)}
function remove(){
 let id='';try{id=String(window.APPIAuth.userId()||'')}catch(e){}
 if(id){delete mem[id];try{localStorage.removeItem(PREFIX+id)}catch(e){}}
 try{localStorage.removeItem(LEGACY)}catch(e){}
 try{document.dispatchEvent(new CustomEvent('appi-psa-desconectada'))}catch(e){}
}
function unlock(){
 if(unlockPromise)return unlockPromise;
 unlockPromise=(async function(){
  const id=owner();if(!id)return null;
  if(mem[id])return mem[id];
  const raw=leerCrudo(id);
  if(!raw)return null;
  if(esPlano(raw)){
   try{const o=JSON.parse(raw);if(!coincide(o))return null;mem[id]=o;await recifrarAsync(id,o);}catch(e){}
   return mem[id];
  }
  if(esCifrado(raw)){
   try{const o=await descifrar(id,raw);if(owner()!==id || leerCrudo(id)!==raw || !coincide(o))return null;mem[id]=o;return o}catch(e){return null}
  }
  return null;
 })();
 return unlockPromise;
}
async function recifrarAsync(id,obj){try{const cif=await cifrar(id,obj);if(mem[id]===obj)localStorage.setItem(PREFIX+id,cif)}catch(e){}}

// Se arranca el descifrado apenas carga el módulo: así el resto de la app
// encuentra la credencial lista cuando la pide.
try{if(owner())unlock()}catch(e){}
try{window.addEventListener('appi-auth-change',function(){unlockPromise=null;try{if(owner())unlock()}catch(e){}})}catch(e){}

window.APPIConexionPSA={get,set,remove,owner,coincideGuardada,unlock,ready:function(){return unlock()}};})();
