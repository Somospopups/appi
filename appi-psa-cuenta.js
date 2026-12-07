/* MI PSA es local y solo accesible a la cuenta APPI que lo guardó. */
(function(){'use strict';
const LEGACY='appsi_psa_creds', PREFIX='appi_psa_privado_v2_';
// El valor antiguo no tiene propietario comprobable: jamás se migra ni se usa.
try{localStorage.removeItem(LEGACY);if(!localStorage.getItem('appi_psa_aislamiento_v937')){['appi_bonos_v1','appi_linea_v1','appi_linea_lastFetch','appi_linea_estado','appsi_psa_files','appsi_psa_lastSync','appsi_psa_cache_minegocio','appsi_psa_idx','appi_dip_perfil_v1'].forEach(k=>localStorage.removeItem(k));localStorage.setItem('appi_psa_aislamiento_v937','1')}}catch(e){}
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
function get(){const id=owner();if(!id)return null;try{const c=JSON.parse(localStorage.getItem(PREFIX+id)||'null');return c&&coincide(c)?c:null}catch(e){return null}}
function set(c){const id=owner();if(!id)throw Error('Ingresá a tu cuenta APPI antes de conectar MI PSA.');if(!c||!c.center||!c.number||!c.password)throw Error('Completá los datos de MI PSA.');if(!coincide(c))throw Error('La cuenta MI PSA no coincide con el distribuidor de esta cuenta APPI. Para usar otra cuenta, cerrá sesión e ingresá a su APPI.');localStorage.setItem(PREFIX+id,JSON.stringify(c));try{localStorage.removeItem(LEGACY)}catch(e){}return true}
function coincideGuardada(c){const saved=get();return !!(saved&&c&&digits(saved.center)===digits(c.center)&&digits(saved.number)===digits(c.number)&&saved.password===c.password)}
function remove(){let id='';try{id=String(window.APPIAuth.userId()||'')}catch(e){}if(id)localStorage.removeItem(PREFIX+id);localStorage.removeItem(LEGACY)}
window.APPIConexionPSA={get,set,remove,owner,coincideGuardada};
})();
