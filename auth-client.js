(function(){
'use strict';

const SESSION_KEY='appi_auth_session_v1';
const ACTIVE_PERSON_KEY='appi_active_person_v1';
const REACTIVATION_PREFIX='appi_onboarding_reactivar_v1_';
const DEFAULTS={
  enabled:false,
  url:'',
  anonKey:'',
  distributorEmailDomain:'distribuidores.appi.invalid',
  adminLogin:{username:'popups',email:'admin-popups@appi.invalid'},
  loginAliases:{},
  offlineDays:7
};

function config(){
  return {...DEFAULTS,...(window.APPI_AUTH||{})};
}
function isEnabled(){return config().enabled===true}
function isConfigured(){
  const cfg=config();
  return isEnabled()&&/^https:\/\//i.test(cfg.url||'')&&String(cfg.anonKey||'').length>20;
}
function dipDigits(value){return String(value||'').replace(/\D/g,'').slice(0,14)}
function normalizeDip(value){
  const digits=dipDigits(value);
  return digits.length>2?`${digits.slice(0,2)}-${digits.slice(2)}`:digits;
}
function parseDip(value){
  const digits=dipDigits(value);
  if(digits.length<3||digits.length>14)throw authError('Ingresá la sucursal de 2 dígitos y el número de distribuidor.','invalid_dip');
  return {canonical:`${digits.slice(0,2)}-${digits.slice(2)}`,sucursal:digits.slice(0,2),numero:digits.slice(2),compact:digits};
}
function normalizeLoginIdentifier(value){
  const raw=String(value||'').trim().toLowerCase();
  if(/[a-z]/.test(raw))return raw.replace(/[^a-z0-9._-]/g,'').slice(0,30);
  return normalizeDip(raw);
}
function resolveLoginIdentifier(value){
  const identifier=normalizeLoginIdentifier(value),cfg=config(),admin=cfg.adminLogin||{};
  if(identifier&&identifier===String(admin.username||'').toLowerCase()){
    if(!admin.email)throw authError('La cuenta administradora todavía no está configurada.','admin_not_configured');
    return {identifier,kind:'admin',email:String(admin.email).toLowerCase(),canonical:''};
  }
  const aliases=cfg.loginAliases||{},target=Object.prototype.hasOwnProperty.call(aliases,identifier)?aliases[identifier]:identifier;
  return {identifier,kind:'distributor',...parseDip(target)};
}
function emailForDip(value){
  const dip=parseDip(value).canonical;
  return `dip-${dip}@${config().distributorEmailDomain}`;
}
function jwtPayload(token){
  try{
    const part=String(token||'').split('.')[1];
    if(!part)return null;
    const base=part.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(part.length/4)*4,'=');
    return JSON.parse(decodeURIComponent(escape(atob(base))));
  }catch(e){return null}
}
function authError(message,code='auth_error',status=0){
  const error=new Error(message);error.code=code;error.status=status;return error;
}
function readJson(text){try{return text?JSON.parse(text):{}}catch(e){return {}}}
function load(){
  try{return JSON.parse(localStorage.getItem(SESSION_KEY)||'null')}catch(e){return null}
}
function save(value){
  if(value)localStorage.setItem(SESSION_KEY,JSON.stringify(value));
  else localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new CustomEvent('appi-auth-change',{detail:value}));
  return value;
}
function clearActivePerson(){try{sessionStorage.removeItem(ACTIVE_PERSON_KEY)}catch(e){}}
function clear(){clearActivePerson();save(null)}
function reactivationKey(id){return REACTIVATION_PREFIX+String(id||'').trim()}
function markReactivationReview(id,reason){
  if(!id)return false;
  try{
    localStorage.setItem(reactivationKey(id),JSON.stringify({reason:String(reason||'suspended'),detectedAt:Date.now()}));
    return true;
  }catch(e){return false}
}
function needsReactivationReview(id=userId()){
  if(!id)return false;
  try{return !!localStorage.getItem(reactivationKey(id))}catch(e){return false}
}
function completeReactivationReview(id=userId()){
  if(!id)return false;
  try{localStorage.removeItem(reactivationKey(id));return true}catch(e){return false}
}
function offlineLimitMs(){return Math.max(1,Number(config().offlineDays)||7)*86400000}
function offlineEligible(value=load()){
  return !!(value&&value.profile&&value.profile.activo!==false&&value.lastValidatedAt&&Date.now()-Number(value.lastValidatedAt)<=offlineLimitMs());
}
function isLocallyAuthorized(){return !isEnabled()||offlineEligible()}
function apiUrl(path){return String(config().url||'').replace(/\/$/,'')+path}
function baseHeaders(token){
  const headers={apikey:config().anonKey};
  if(token)headers.Authorization=`Bearer ${token}`;
  return headers;
}
async function request(path,options={},token=''){
  if(!isConfigured())throw authError('El acceso por distribuidor todavía no está configurado.','not_configured');
  let response;
  try{
    response=await fetch(apiUrl(path),{
      ...options,
      cache:'no-store',
      headers:{...baseHeaders(token),...(options.headers||{})}
    });
  }catch(error){
    throw authError('No se pudo conectar con APPI. Revisá tu conexión.','network_error');
  }
  const text=await response.text(),data=readJson(text);
  if(!response.ok){
    const rawMessage=String(data.msg||data.message||data.error_description||data.error||'');
    const message=/invalid login credentials/i.test(rawMessage)?'Usuario o contraseña incorrectos.':rawMessage||(
      response.status===400?'Usuario o contraseña incorrectos.':
      response.status===401?'La sesión dejó de ser válida.':
      response.status===403?'Esta cuenta está bloqueada.':
      'No se pudo completar el acceso.'
    );
    throw authError(String(message),response.status===400?'invalid_credentials':'server_error',response.status);
  }
  return data;
}
function finMembresiaMs(vence){
  if(!vence) return 0;
  const s=String(vence).trim();
  const m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  let y,mo,d;
  if(m){ y=+m[1]; mo=+m[2]-1; d=+m[3]; }
  else {
    const dt=new Date(vence);
    if(isNaN(dt.getTime())) return 0;
    y=dt.getFullYear(); mo=dt.getMonth(); d=dt.getDate();
  }
  return new Date(y, mo, d, 23, 59, 59, 999).getTime();
}
function diasMembresiaRestantes(fin){
  const ms=typeof fin==='number'?fin:finMembresiaMs(fin);
  if(!ms) return 0;
  const hoy=new Date();
  const a=new Date(hoy.getFullYear(),hoy.getMonth(),hoy.getDate());
  const b=new Date(new Date(ms).getFullYear(), new Date(ms).getMonth(), new Date(ms).getDate());
  return Math.max(0, Math.round((b-a)/86400000));
}
async function fetchProfile(session){
  const payload=jwtPayload(session&&session.access_token);
  if(!payload||!payload.sub)throw authError('La sesión recibida no es válida.','invalid_session');
  const query=`/rest/v1/appi_perfiles?select=user_id,username,dip,sucursal,numero_distribuidor,nombre,socio_nombre,rol,activo,debe_cambiar_password,membresia_meses,membresia_inicio,membresia_vence,dia_pago&user_id=eq.${encodeURIComponent(payload.sub)}&limit=1`;
  let rows;
  try{
    rows=await request(query,{headers:{Accept:'application/json'}},session.access_token);
  }catch(e){
    if(String(e.message||'').includes('dia_pago')){
      const q2=query.replace(',dia_pago','');
      rows=await request(q2,{headers:{Accept:'application/json'}},session.access_token);
      if(Array.isArray(rows)) rows.forEach(r=>{ if(r.dia_pago===undefined) r.dia_pago=null; });
    }else throw e;
  }
  const profile=Array.isArray(rows)?rows[0]:null;
  if(!profile)throw authError('La cuenta no tiene un perfil de distribuidor.','profile_missing',403);
  if(profile.activo===false){
    if(profile.rol!=='admin')markReactivationReview(payload.sub,'account_disabled');
    throw authError('Esta cuenta está desactivada. Contactá al administrador.','account_disabled',403);
  }
  if(profile.rol!=='admin'){
    /* El último día de membresía cuenta entero (hora Argentina del teléfono).
       Antes se cortaba al instante guardado, a menudo a las 00:00 UTC:
       con 1 día en el cartel, ya no dejaba entrar. */
    const expires=finMembresiaMs(profile.membresia_vence);
    if(!expires){
      markReactivationReview(payload.sub,'membership_missing');
      throw authError('Tu cuenta todavía no tiene una membresía activa. Contactá a administración.','membership_missing',403);
    }
    if(Date.now()>expires){
      markReactivationReview(payload.sub,'membership_expired');
      // Si la cuenta estaba en modo PRUEBA, el mensaje lo dice con todas las
      // letras. La consulta va aparte y protegida: si la migración de la
      // prueba todavía no corrió, el bloqueo genérico sigue funcionando.
      let enPrueba=false;
      try{
        const flag=await request(`/rest/v1/appi_perfiles?select=membresia_prueba&user_id=eq.${encodeURIComponent(payload.sub)}&limit=1`,{headers:{Accept:'application/json'}},session.access_token);
        enPrueba=!!(Array.isArray(flag)&&flag[0]&&flag[0].membresia_prueba);
      }catch(e){}
      if(enPrueba)throw authError('Tu período de PRUEBA de APPI terminó. Contactá a administración para activar tu membresía.','membership_expired',403);
      throw authError('Tu membresía de APPI venció. Contactá a administración para renovarla.','membership_expired',403);
    }
    profile.membresia_dias_restantes=diasMembresiaRestantes(expires);
  }
  return profile;
}
function normalizeSession(data){
  const payload=jwtPayload(data&&data.access_token)||{};
  return {
    access_token:data.access_token,
    refresh_token:data.refresh_token,
    token_type:data.token_type||'bearer',
    expires_in:Number(data.expires_in)||3600,
    expires_at:Number(data.expires_at)||payload.exp||Math.floor(Date.now()/1000)+3600,
    user:data.user||null
  };
}
async function login(identifier,password){
  const parsed=resolveLoginIdentifier(identifier),passwordText=String(password||'').trim();
  if(passwordText.length<6)throw authError('La contraseña debe tener al menos 6 caracteres.','invalid_password');
  const data=await request('/auth/v1/token?grant_type=password',{
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({email:parsed.email||emailForDip(parsed.canonical),password:passwordText})
  });
  const session=normalizeSession(data),profile=await fetchProfile(session);
  if(parsed.kind==='admin'){
    if(profile.rol!=='admin'||String(profile.username||'').toLowerCase()!==parsed.identifier)throw authError('La cuenta no tiene acceso al panel administrador.','profile_mismatch',403);
  }else if(parseDip(profile.dip).canonical!==parsed.canonical){
    throw authError('La cuenta no coincide con el distribuidor ingresado.','profile_mismatch',403);
  }
  clearActivePerson();
  return save({session,profile,lastValidatedAt:Date.now(),offline:false});
}
function loginAdmin(password){return login(config().adminLogin&&config().adminLogin.username||'popups',password)}
async function changePassword(newPassword){
  const password=String(newPassword||'');
  if(password.length<12||!/[A-Z]/.test(password)||!/[a-z]/.test(password)||!/[0-9]/.test(password)){
    throw authError('La contraseña necesita 12 caracteres, mayúscula, minúscula y número.','weak_password');
  }
  const saved=load();
  if(!saved||!saved.session||!saved.session.access_token)throw authError('Volvé a iniciar sesión para cambiar la contraseña.','no_session',401);
  const user=await request('/auth/v1/user',{
    method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({password})
  },saved.session.access_token);
  await request('/rest/v1/rpc/appi_confirmar_cambio_password',{
    method:'POST',headers:{'Content-Type':'application/json'},body:'{}'
  },saved.session.access_token);
  const profile={...(saved.profile||{}),debe_cambiar_password:false};
  return save({...saved,profile,session:{...saved.session,user},lastValidatedAt:Date.now(),offline:false});
}
async function refresh(saved=load()){
  if(!saved||!saved.session||!saved.session.refresh_token)throw authError('No hay una sesión para renovar.','no_session',401);
  const data=await request('/auth/v1/token?grant_type=refresh_token',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({refresh_token:saved.session.refresh_token})
  });
  const session=normalizeSession(data),profile=await fetchProfile(session);
  return save({session,profile,lastValidatedAt:Date.now(),offline:false});
}
async function validate(saved=load()){
  if(!saved||!saved.session||!saved.session.access_token)throw authError('Iniciá sesión para usar APPI.','no_session',401);
  const now=Math.floor(Date.now()/1000);
  if(Number(saved.session.expires_at||0)<now+120)return refresh(saved);
  const profile=await fetchProfile(saved.session);
  return save({...saved,profile,lastValidatedAt:Date.now(),offline:false});
}
async function authorize(){
  if(!isEnabled())return {ok:true,legacy:true};
  if(!isConfigured())return {ok:false,reason:'not_configured'};
  const saved=load();
  if(!saved)return {ok:false,reason:'no_session'};
  try{
    const current=await validate(saved);
    return {ok:true,value:current,offline:false};
  }catch(error){
    if((error.status===0||error.code==='network_error')&&offlineEligible(saved)){
      const offline={...saved,offline:true};save(offline);
      return {ok:true,value:offline,offline:true};
    }
    if(error.status===401||error.status===403||error.code==='profile_missing'||error.code==='account_disabled')clear();
    return {ok:false,reason:error.code||'auth_error',error};
  }
}
async function logout(){
  const saved=load(),token=saved&&saved.session&&saved.session.access_token;
  // Desautorizar localmente sin depender de la red. La revocación remota usa
  // el token capturado y nunca vuelve a borrar una sesión nueva.
  clear();
  if(token&&isConfigured()){
    try{await request('/auth/v1/logout',{method:'POST'},token)}catch(e){}
  }
}
function accessToken(){const value=load();return value&&value.session&&value.session.access_token||''}
function userId(){const value=load(),payload=jwtPayload(value&&value.session&&value.session.access_token);return payload&&payload.sub||''}
function currentProfile(){const value=load();return value&&value.profile||null}
function accountPeople(profile=currentProfile()){
  if(!profile||profile.rol==='admin')return [];
  const people=[{tipo:'titular',nombre:String(profile.nombre||'Titular').trim()||'Titular'}];
  const partner=String(profile.socio_nombre||'').trim();if(partner)people.push({tipo:'socio',nombre:partner});
  return people;
}
function activePerson(){
  const profile=currentProfile(),people=accountPeople(profile);if(!people.length)return null;if(people.length===1)return people[0];
  try{const saved=JSON.parse(sessionStorage.getItem(ACTIVE_PERSON_KEY)||'null'),person=people.find(item=>item.tipo===saved?.tipo);return saved&&saved.userId===userId()&&person?person:null}catch(e){return null}
}
function selectPerson(tipo){
  const person=accountPeople().find(item=>item.tipo===String(tipo||''));if(!person)throw authError('Elegí una persona válida para continuar.','invalid_person');
  try{sessionStorage.setItem(ACTIVE_PERSON_KEY,JSON.stringify({userId:userId(),tipo:person.tipo}))}catch(e){}
  window.dispatchEvent(new CustomEvent('appi-person-change',{detail:person}));return person;
}
function needsPersonChoice(){return accountPeople().length>1&&!activePerson()}
function status(){
  const saved=load();
  return {enabled:isEnabled(),configured:isConfigured(),authorized:isLocallyAuthorized(),offline:!!(saved&&saved.offline),profile:saved&&saved.profile||null,lastValidatedAt:saved&&saved.lastValidatedAt||0};
}

window.APPIAuth={
  SESSION_KEY,ACTIVE_PERSON_KEY,REACTIVATION_PREFIX,config,isEnabled,isConfigured,normalizeDip,normalizeLoginIdentifier,resolveLoginIdentifier,parseDip,emailForDip,login,loginAdmin,changePassword,authorize,refresh,validate,logout,
  load,clear,clearActivePerson,offlineEligible,isLocallyAuthorized,accessToken,userId,currentProfile,accountPeople,activePerson,selectPerson,needsPersonChoice,status,
  markReactivationReview,needsReactivationReview,completeReactivationReview
};
})();
