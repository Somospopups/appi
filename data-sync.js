(function(){
'use strict';

const DB_NAME='appi-account-cache-v1';
const STORE='snapshots';
const ACTIVE_USER_KEY='appi_active_user_v1';
const AUDIO_META_KEY='grabadora_reuniones_light';
const PERSON_PREFIX='persona_socio__';
const SHARED_KEYS=new Set(['equipoData','usuarios_garantias','lastUpdate_equipo','appi_bonos_v1','appi_linea_v1','appi_dip_perfil_v1','appsi_psa_lastSync','appsi_psa_idx','appi_linea_lastFetch','appi_linea_estado','appsi_psa_files']);
const audioMetaKey=workspaceId=>`appi_local_audio_meta_${workspaceId}`;
const EXACT_KEYS=new Set([
  'equipoData','usuarios_garantias','appi_bonos_v1','appi_linea_v1','appi_dip_perfil_v1','appsi_psa_lastSync','appsi_psa_idx','appi_linea_lastFetch','appi_linea_estado','appsi_psa_files','seguimientoPersonas','cultura_quitada_v703','appi_keep_notas',
  'themeDark','home_sec_mes','home_sec_neg','appi_firma_wa_v1','appi_foto_perfil_v1','appi_reuniones_v1'
]);
// Los módulos nuevos también forman parte del espacio personal de la cuenta.
// Mantenerlos en esta lista garantiza nube, backup y separación titular/socio.
const PREFIXES=[
  'rueda','siete_','presu_','lastUpdate_','bonus_notif_',
  'appi_suenos_v1_','appi_porque_v1_','appi_stock_v1_','appi_prestamos_v1_','appi_pendientes_v1_','appi_cal_tareas_v1_','appi_tarjetas_v1_',
  'appi_acciones_v1_','appi_progreso_v1_','appi_agenda_personal_v1_','appi_wa_cuidado_','appi_ducha_rinnova_v1_','appi_metodo_envio_v1_','appi_metodo_envio_v2_',
  'appi_mensajes_v1_','appi_tu_mes_eventos_v1_','appi_campus_psa_v1_','appi_margarita_contactos_v1_',
  // Las correcciones de teléfono (v633) viven con la cuenta: si la persona
  // entra desde otro equipo o borra los datos del navegador, la lista vuelve
  // con los números que arregló a mano.
  'appi_telf_editados_v1_'
];
const state={ready:false,userId:'',workspaceId:'',personType:'titular',values:{},changedAt:{},dirty:new Set(),deleted:new Set(),dropCloudKeys:new Set(),cacheTimer:null,syncTimer:null,syncing:false,syncPromise:null,lastError:''};
const nativeSet=Storage.prototype.setItem;
const nativeRemove=Storage.prototype.removeItem;

function isDataKey(key){
  key=String(key||'');
  if(EXACT_KEYS.has(key))return true;
  return PREFIXES.some(prefix=>key.startsWith(prefix));
}
function activePersonType(){const person=window.APPIAuth&&window.APPIAuth.activePerson?window.APPIAuth.activePerson():null;return person&&person.tipo==='socio'?'socio':'titular'}
function isAccionesKey(key){return String(key||'').startsWith('appi_acciones_v1_')}
function isProgresoKey(key){return String(key||'').startsWith('appi_progreso_v1_')}
function isMensajesKey(key){return String(key||'').startsWith('appi_mensajes_v1_')}
function isCampusKey(key){return String(key||'').startsWith('appi_campus_psa_v1_')}
function accionesLegacyCloudKey(key){return String(key||'').startsWith(PERSON_PREFIX+'appi_acciones_v1_')}
function isSharedKey(key){
  key=String(key||'');
  // La jornada y su Impulso pertenecen a la cuenta: titular y socio comparten
  // las mismas acciones y no pueden ganar el bonus dos veces en un día.
  return SHARED_KEYS.has(key)||isAccionesKey(key)||isProgresoKey(key)||isMensajesKey(key)||isCampusKey(key);
}
function cloudDataKey(key,personType=state.personType){return personType==='socio'&&!isSharedKey(key)?PERSON_PREFIX+key:key}
function localDataKey(cloudKey,personType=state.personType){
  const key=String(cloudKey||'');
  if(isSharedKey(key))return key;
  // v399: las marcas que el socio tenía aparte entran a la lista única de la cuenta.
  if(accionesLegacyCloudKey(key))return key.slice(PERSON_PREFIX.length);
  if(personType==='socio')return key.startsWith(PERSON_PREFIX)&&isDataKey(key.slice(PERSON_PREFIX.length))?key.slice(PERSON_PREFIX.length):'';
  return !key.startsWith(PERSON_PREFIX)&&isDataKey(key)?key:'';
}
function parseJsonObj(raw){
  try{const o=JSON.parse(raw||'{}');return o&&typeof o==='object'&&!Array.isArray(o)?o:{};}catch(e){return {};}
}
function newerMarca(a,b){
  if(!a)return b;if(!b)return a;
  return String(a.at||'')>=String(b.at||'')?a:b;
}
function mergeAccionesValue(left,right){
  const a=parseJsonObj(left),b=parseJsonObj(right);
  const completadas={};
  new Set([...Object.keys(a.completadas||{}),...Object.keys(b.completadas||{})]).forEach(k=>{
    completadas[k]=newerMarca((a.completadas||{})[k],(b.completadas||{})[k]);
  });
  // v913: la rotación también es de la cuenta. Titular y socio comparten qué
  // personas ya fueron asignadas, incluso cuando la tarea quedó pendiente.
  const asignadas={};
  new Set([...Object.keys(a.asignadas||{}),...Object.keys(b.asignadas||{})]).forEach(k=>{
    const x=(a.asignadas||{})[k],y=(b.asignadas||{})[k];
    const dx=typeof x==='object'&&x?x.dia:x,dy=typeof y==='object'&&y?y.dia:y;
    asignadas[k]=String(dx||'')>=String(dy||'')?x:y;
  });
  const mergeLista=(x,y,key)=>{
    const xa=Array.isArray(x&&x[key])?x[key]:[],ya=Array.isArray(y&&y[key])?y[key]:[];
    const id=v=>key==='lista'?String(v&&v.m||'')+':'+String(v&&v.t||''):String(v||'');
    const limpiar=arr=>{const seen=new Set();return arr.filter(v=>{const k=id(v);if(!k||seen.has(k))return false;seen.add(k);return true})};
    const ax=limpiar(xa),ay=limpiar(ya),kx=ax.map(id),ky=ay.map(id),limite=key==='lista'?13:20;
    if(!ax.length)return ay.slice(0,limite);
    if(!ay.length)return ax.slice(0,limite);
    if(kx.length===ky.length&&kx.every((k,i)=>k===ky[i]))return ax.slice(0,limite);
    const sx=new Set(kx),sy=new Set(ky);
    if(kx.every(k=>sy.has(k)))return ay.slice(0,limite);
    if(ky.every(k=>sx.has(k)))return ax.slice(0,limite);
    // Dos equipos pudieron crear la jornada antes de sincronizar. La unión se
    // ordena de forma estable para que ambos terminen viendo exactamente lo mismo.
    const porId=new Map();
    [...ax,...ay].forEach(v=>{const k=id(v),prev=porId.get(k);if(!prev||JSON.stringify(v)<JSON.stringify(prev))porId.set(k,v)});
    const orden={cumple:0,porvencer:1,retro:2,renovacion:3,checkin:4};
    return [...porId.values()].sort((p,q)=>{
      if(key!=='lista')return id(p).localeCompare(id(q));
      return (orden[p&&p.m]??9)-(orden[q&&q.m]??9)||String(p&&p.t||'').localeCompare(String(q&&q.t||''));
    }).slice(0,limite);
  };
  const dias={};
  new Set([...Object.keys(a.dias||{}),...Object.keys(b.dias||{})]).forEach(k=>{
    const x=(a.dias||{})[k]||{},y=(b.dias||{})[k]||{},marcas={};
    new Set([...Object.keys(x.marcas||{}),...Object.keys(y.marcas||{})]).forEach(m=>{
      marcas[m]=newerMarca((x.marcas||{})[m],(y.marcas||{})[m]);
    });
    const acc={...(x.acc||{})};
    Object.keys(y.acc||{}).forEach(id=>{if(y.acc[id])acc[id]=true});
    // Las marcas y notas llevan reloj: una corrección o nota borrada no revive
    // al sincronizar con un dispositivo que todavía conserva la versión vieja.
    const accEstado={}, notas={}, fotos={};
    new Set([...Object.keys(x.accEstado||{}),...Object.keys(y.accEstado||{})]).forEach(id=>{
      accEstado[id]=newerMarca((x.accEstado||{})[id],(y.accEstado||{})[id]);
      if(accEstado[id].e==='hecha')acc[id]=true;else delete acc[id];
    });
    new Set([...Object.keys(x.notas||{}),...Object.keys(y.notas||{})]).forEach(id=>{
      notas[id]=newerMarca((x.notas||{})[id],(y.notas||{})[id]);
    });
    new Set([...Object.keys(x.fotos||{}),...Object.keys(y.fotos||{})]).forEach(id=>{
      const p=(x.fotos||{})[id],q=(y.fotos||{})[id];
      fotos[id]=!p?q:!q?p:JSON.stringify(p)<=JSON.stringify(q)?p:q;
    });
    const lista=mergeLista(x,y,'lista'),relleno=mergeLista(x,y,'relleno');
    let hechas=0,noHechas=0;
    Object.keys(marcas).forEach(m=>{const e=marcas[m]&&marcas[m].e;if(e==='hecha')hechas++;else if(e==='no_hecha')noHechas++;});
    hechas+=relleno.filter(id=>!!acc[id]).length;
    noHechas+=relleno.filter(id=>accEstado[id]&&accEstado[id].e==='no_hecha').length;
    const jornadaGarantizada=Array.isArray(x.relleno)||Array.isArray(y.relleno);
    const total=Math.max(Number(x.total)||0,Number(y.total)||0,Object.keys(marcas).length+relleno.length,jornadaGarantizada?10:0);
    dias[k]={marcas,acc,accEstado,fotos,notas,histSeleccion:newerMarca(x.histSeleccion,y.histSeleccion),lista,relleno,total,hechas,noHechas,ganado:!!(total&&hechas===total)};
  });
  return JSON.stringify({dias,completadas,asignadas});
}
// Mi avance guarda una línea de partida, fotografías diarias, eventos y planes.
// Se unen por identidad para que dos dispositivos no pisen evidencia entre sí.
function mergeProgresoValue(left,right){
  const a=parseJsonObj(left),b=parseJsonObj(right);
  const at=v=>String(v&&v.at||v&&v.capturedAt||v&&v.updatedAt||v&&v.createdAt||'');
  const pickNewer=(x,y)=>{if(!x)return y;if(!y)return x;return at(x)>=at(y)?x:y};
  const pickOlder=(x,y)=>{if(!x)return y;if(!y)return x;const ax=at(x),ay=at(y);if(!ax)return y;if(!ay)return x;return ax<=ay?x:y};
  const mergeMap=(x,y,picker)=>{
    const out={};
    new Set([...Object.keys(x||{}),...Object.keys(y||{})]).forEach(k=>{out[k]=picker((x||{})[k],(y||{})[k])});
    return out;
  };
  const snapshots=mergeMap(a.snapshots,b.snapshots,pickNewer);
  const events=mergeMap(a.events,b.events,pickOlder);
  const plans={};
  new Set([...Object.keys(a.plans||{}),...Object.keys(b.plans||{})]).forEach(day=>{
    const x=(a.plans||{})[day],y=(b.plans||{})[day];
    if(!x||!y){plans[day]=x||y;return}
    const newest=pickNewer(x,y),oldest=pickOlder(x,y),items={};
    [...(Array.isArray(x.items)?x.items:[]),...(Array.isArray(y.items)?y.items:[])].forEach(item=>{
      const id=String(item&&item.id||item&&item.type||'');if(!id)return;
      const prev=items[id];
      if(!prev){items[id]=item;return}
      const detail=at(item)>=at(prev)?item:prev;
      const baseline=pickOlder(prev.baseline,item.baseline);
      items[id]={...detail,baseline:baseline||detail.baseline};
    });
    const planOrder={seguimientos:0,demostraciones:1,visitas:2,contactos:3,presupuestos:4};
    const ordered=Object.keys(items).map(k=>items[k]).sort((p,q)=>(planOrder[p&&p.type]??9)-(planOrder[q&&q.type]??9)||String(p&&p.id||'').localeCompare(String(q&&q.id||'')));
    plans[day]={...newest,date:newest.date||day,createdAt:oldest.createdAt||newest.createdAt,updatedAt:newest.updatedAt||newest.createdAt,items:ordered};
  });
  const baseline=pickOlder(a.baseline,b.baseline);
  const createdAt=pickOlder({at:a.createdAt},{at:b.createdAt});
  return JSON.stringify({version:1,createdAt:createdAt&&createdAt.at||a.createdAt||b.createdAt||new Date().toISOString(),baseline,snapshots,events,plans});
}
function rememberLegacyAcciones(cloudKeys,personType=state.personType){
  (cloudKeys||[]).forEach(cloudKey=>{
    state.dropCloudKeys.add(cloudKey);
    const localKey=localDataKey(cloudKey,personType);
    if(localKey)state.dirty.add(localKey);
  });
}
function collect(){
  const values={};
  for(let i=0;i<localStorage.length;i++){
    const key=localStorage.key(i);
    if(isDataKey(key))values[key]=localStorage.getItem(key);
  }
  return values;
}
function hasMeaningfulData(values){return Object.keys(values||{}).some(key=>!['themeDark','home_sec_mes','home_sec_neg'].includes(key))}
function sameValues(left,right){
  const a=Object.keys(left||{}),b=Object.keys(right||{});if(a.length!==b.length)return false;
  return a.every(key=>Object.prototype.hasOwnProperty.call(right||{},key)&&String(left[key])===String(right[key]));
}
function openDB(){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open(DB_NAME,1);
    request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(STORE))request.result.createObjectStore(STORE,{keyPath:'userId'})};
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error||new Error('No se pudo abrir el caché de la cuenta'));
  });
}
async function cacheGet(userId){
  const db=await openDB();
  return new Promise((resolve,reject)=>{const request=db.transaction(STORE,'readonly').objectStore(STORE).get(userId);request.onsuccess=()=>{db.close();resolve(request.result||null)};request.onerror=()=>{db.close();reject(request.error)}});
}
async function cachePut(record){
  const db=await openDB();
  return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).put(record);tx.oncomplete=()=>{db.close();resolve(record)};tx.onerror=()=>{db.close();reject(tx.error)}});
}
async function cacheDelete(userId){
  const db=await openDB();
  return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).delete(userId);tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>{db.close();reject(tx.error)}});
}
function cacheRecord(){return {userId:state.workspaceId,values:{...state.values},changedAt:{...state.changedAt},savedAt:Date.now()}}
function saveCacheSoon(){
  clearTimeout(state.cacheTimer);
  state.cacheTimer=setTimeout(()=>{if(state.ready&&state.userId)cachePut(cacheRecord()).catch(error=>console.warn('Caché de cuenta',error))},120);
}
function scheduleSync(){
  saveCacheSoon();
  clearTimeout(state.syncTimer);
  state.syncTimer=setTimeout(()=>syncNow(false).catch(error=>console.warn('Sincronización APPI',error)),800);
}
function markSet(key,value){
  if(!state.ready)return;
  if(key===AUDIO_META_KEY&&state.userId){nativeSet.call(localStorage,audioMetaKey(state.workspaceId),String(value));return}
  if(!isDataKey(key))return;
  state.values[key]=String(value);state.changedAt[key]=Date.now();state.deleted.delete(key);state.dirty.add(key);scheduleSync();
}
function markRemove(key){
  if(!state.ready)return;
  if(key===AUDIO_META_KEY&&state.userId){nativeRemove.call(localStorage,audioMetaKey(state.workspaceId));return}
  if(!isDataKey(key))return;
  if(isProtectedPlanillaKey(key)&&!window.__appiForgetPlanilla){
    if(state.values[key]!=null)nativeSet.call(localStorage,key,state.values[key]);
    return;
  }
  delete state.values[key];state.changedAt[key]=Date.now();state.dirty.delete(key);state.deleted.add(key);scheduleSync();
}
Storage.prototype.setItem=function(key,value){nativeSet.call(this,key,value);if(this===localStorage)markSet(String(key),value)};
Storage.prototype.removeItem=function(key){nativeRemove.call(this,key);if(this===localStorage)markRemove(String(key))};

function applyValues(values){
  const previousReady=state.ready;state.ready=false;
  try{
    for(let i=localStorage.length-1;i>=0;i--){const key=localStorage.key(i);if(isDataKey(key))nativeRemove.call(localStorage,key)}
    Object.entries(values||{}).forEach(([key,value])=>{if(isDataKey(key)&&value!=null)nativeSet.call(localStorage,key,String(value))});
  }finally{state.ready=previousReady}
}
function cfg(){return window.APPIAuth&&window.APPIAuth.config?window.APPIAuth.config():{}}
async function cloudFetch(path,options={}){
  const configuration=cfg(),token=window.APPIAuth.accessToken();
  if(!configuration.url||!configuration.anonKey||!token)throw new Error('La nube de la cuenta no está disponible.');
  let response;
  try{
    response=await fetch(String(configuration.url).replace(/\/$/,'')+path,{...options,cache:'no-store',headers:{apikey:configuration.anonKey,Authorization:`Bearer ${token}`,...(options.headers||{})}});
  }catch(error){const e=new Error('Sin conexión para sincronizar.');e.network=true;throw e}
  if(response.status===401){
    await window.APPIAuth.refresh();
    return cloudFetch(path,options);
  }
  if(!response.ok){const text=await response.text();throw new Error(text||`Error de sincronización ${response.status}`)}
  if(response.status===204)return null;
  const text=await response.text();try{return text?JSON.parse(text):null}catch(e){return null}
}
async function pullCloud(personType=state.personType){
  const rows=await cloudFetch('/rest/v1/appi_datos?select=data_key,data,updated_at&order=data_key.asc');
  const values={},changedAt={},dropCloudKeys=[];
  for(const row of rows||[]){
    const cloudKey=String(row.data_key||'');
    const key=localDataKey(cloudKey,personType);if(!key)continue;
    const value=row.data&&Object.prototype.hasOwnProperty.call(row.data,'value')?row.data.value:null;
    if(value!=null){
      if(values[key]!=null&&isAccionesKey(key))values[key]=mergeAccionesValue(values[key],String(value));
      else values[key]=String(value);
    }
    changedAt[key]=Math.max(changedAt[key]||0,new Date(row.updated_at||0).getTime()||0);
    if(accionesLegacyCloudKey(cloudKey))dropCloudKeys.push(cloudKey);
  }
  return {values,changedAt,dropCloudKeys};
}
function isProtectedPlanillaKey(key){
  return key==='equipoData'||key==='usuarios_garantias'||key==='lastUpdate_equipo';
}
function planillaValueAlive(value){
  if(value==null)return false;
  const s=String(value).trim();
  return !!s && s!=='null' && s!=='{}' && s!=='[]';
}
function merge(local,remote,preferLocal=false){
  const values={},changedAt={},dirty=[];
  const keys=new Set([...Object.keys(local.values||{}),...Object.keys(remote.values||{})]);
  for(const key of keys){
    const localHas=Object.prototype.hasOwnProperty.call(local.values||{},key),remoteHas=Object.prototype.hasOwnProperty.call(remote.values||{},key);
    const lt=Number(local.changedAt&&local.changedAt[key])||0,rt=Number(remote.changedAt&&remote.changedAt[key])||0;
    const localAlive=localHas&&planillaValueAlive(local.values[key]);
    const remoteAlive=remoteHas&&planillaValueAlive(remote.values[key]);
    if(isProtectedPlanillaKey(key)){
      if(localAlive&&remoteAlive){
        let useLocal=preferLocal||lt>rt;
        if(!preferLocal&&lt===rt)useLocal=String(local.values[key]).length>=String(remote.values[key]).length;
        // Para dos copias comprobadas de Línea, gana la consulta PSA más
        // reciente, no el dispositivo que haya editado después una garantía.
        if(key==='equipoData'){
          const l=parseJsonObj(local.values[key]),r=parseJsonObj(remote.values[key]);
          const lf=Date.parse(l.verificadaPSA&&l.verificadaPSA.fecha||''),rf=Date.parse(r.verificadaPSA&&r.verificadaPSA.fecha||'');
          if(Number.isFinite(lf)&&Number.isFinite(rf)&&lf!==rf)useLocal=lf>rf;
        }
        if(useLocal){values[key]=local.values[key];changedAt[key]=lt||Date.now();if(local.values[key]!==remote.values[key])dirty.push(key)}
        else {values[key]=remote.values[key];changedAt[key]=rt}
      }else if(localAlive){
        values[key]=local.values[key];changedAt[key]=lt||Date.now();dirty.push(key);
      }else if(remoteAlive){
        values[key]=remote.values[key];changedAt[key]=rt;
      }
      continue;
    }
    if(isAccionesKey(key)&&localHas&&remoteHas){
      const merged=mergeAccionesValue(local.values[key],remote.values[key]);
      values[key]=merged;changedAt[key]=Math.max(lt,rt,Date.now());
      if(merged!==String(remote.values[key]||''))dirty.push(key);
      continue;
    }
    if(isProgresoKey(key)&&localHas&&remoteHas){
      const merged=mergeProgresoValue(local.values[key],remote.values[key]);
      values[key]=merged;changedAt[key]=Math.max(lt,rt,Date.now());
      if(merged!==String(remote.values[key]||''))dirty.push(key);
      continue;
    }
    const useLocal=localHas&&(!remoteHas||preferLocal||lt>rt);
    if(useLocal){values[key]=local.values[key];changedAt[key]=lt||Date.now();if(!remoteHas||local.values[key]!==remote.values[key])dirty.push(key)}
    else if(remoteHas){values[key]=remote.values[key];changedAt[key]=rt}
  }
  return {values,changedAt,dirty};
}
async function dropLegacyAcciones(){
  const userId=state.userId||(window.APPIAuth&&window.APPIAuth.userId?window.APPIAuth.userId():'');
  if(!userId||!state.dropCloudKeys.size)return;
  const keys=[...state.dropCloudKeys];
  for(const key of keys){
    await cloudFetch(`/rest/v1/appi_datos?user_id=eq.${encodeURIComponent(userId)}&data_key=eq.${encodeURIComponent(key)}`,{method:'DELETE'});
    state.dropCloudKeys.delete(key);
  }
}
async function pullLatest(){
  const remote=await pullCloud(state.personType);
  rememberLegacyAcciones(remote.dropCloudKeys);
  const merged=merge({values:state.values,changedAt:state.changedAt},remote,false);
  state.values={...(merged.values||{})};state.changedAt={...(merged.changedAt||{})};merged.dirty.forEach(key=>state.dirty.add(key));
  applyValues(state.values);await cachePut(cacheRecord()).catch(()=>{});
  try{window.dispatchEvent(new CustomEvent('appi-datasync-applied'))}catch(e){}
  return true;
}
// Restaura únicamente la copia de este dispositivo. No hace red y, cuando el
// mismo espacio ya está activo, tampoco toca localStorage: el Home puede salir
// en el primer dibujo sin esperar IndexedDB ni Supabase.
async function resumeLocal({claimLegacy=true}={}){
  if(!window.APPIAuth||!window.APPIAuth.isEnabled()||!window.APPIAuth.isLocallyAuthorized())return {ready:false};
  const userId=window.APPIAuth.userId();if(!userId)throw new Error('La cuenta no tiene un identificador válido.');
  const personType=activePersonType(),workspaceId=`${userId}:${personType}`;
  const previousWorkspace=localStorage.getItem(ACTIVE_USER_KEY)||'';
  const sameWorkspace=previousWorkspace===workspaceId||(personType==='titular'&&previousWorkspace===userId);
  const working=collect(),workingAudio=localStorage.getItem(AUDIO_META_KEY);

  state.userId=userId;state.workspaceId=workspaceId;state.personType=personType;state.lastError='';state.dropCloudKeys=new Set();state.deleted=new Set();

  if(sameWorkspace){
    state.values={...working};state.changedAt={};state.dirty=new Set();state.ready=true;
    nativeSet.call(localStorage,ACTIVE_USER_KEY,workspaceId);
    return {ready:true,local:true,sameWorkspace:true,keys:Object.keys(working).length,personType};
  }

  if(workingAudio!=null&&previousWorkspace)nativeSet.call(localStorage,audioMetaKey(previousWorkspace),workingAudio);
  let cache=await cacheGet(workspaceId).catch(()=>null);
  if(!cache&&personType==='titular')cache=await cacheGet(userId).catch(()=>null);
  let values=cache&&cache.values||{},changedAt=cache&&cache.changedAt||{};
  if(!previousWorkspace&&claimLegacy&&personType==='titular'&&hasMeaningfulData(working)&&!hasMeaningfulData(values)){
    const now=Date.now();values=working;changedAt={};Object.keys(working).forEach(key=>changedAt[key]=now);
  }
  state.values={...values};state.changedAt={...changedAt};state.dirty=new Set();
  applyValues(state.values);
  nativeRemove.call(localStorage,AUDIO_META_KEY);
  const userAudio=localStorage.getItem(audioMetaKey(workspaceId));if(userAudio!=null)nativeSet.call(localStorage,AUDIO_META_KEY,userAudio);
  nativeSet.call(localStorage,ACTIVE_USER_KEY,workspaceId);state.ready=true;
  return {ready:true,local:true,sameWorkspace:false,keys:Object.keys(state.values).length,personType};
}

async function start({claimLegacy=true}={}){
  if(!window.APPIAuth||!window.APPIAuth.isEnabled()||!window.APPIAuth.isLocallyAuthorized())return {ready:false};
  const userId=window.APPIAuth.userId();if(!userId)throw new Error('La cuenta no tiene un identificador válido.');
  const personType=activePersonType(),workspaceId=`${userId}:${personType}`;
  const working=collect(),previousWorkspace=localStorage.getItem(ACTIVE_USER_KEY)||'',workingAudio=localStorage.getItem(AUDIO_META_KEY);
  if(workingAudio!=null&&previousWorkspace)nativeSet.call(localStorage,audioMetaKey(previousWorkspace),workingAudio);
  else if(workingAudio!=null&&!previousWorkspace&&claimLegacy&&personType==='titular'&&localStorage.getItem(audioMetaKey(workspaceId))==null)nativeSet.call(localStorage,audioMetaKey(workspaceId),workingAudio);
  let cache=await cacheGet(workspaceId).catch(()=>null);
  if(!cache&&personType==='titular')cache=await cacheGet(userId).catch(()=>null);
  let local={values:cache&&cache.values||{},changedAt:cache&&cache.changedAt||{}};
  const sameWorkspace=previousWorkspace===workspaceId||(personType==='titular'&&previousWorkspace===userId);
  if(sameWorkspace&&hasMeaningfulData(working)){
    const now=Date.now();local={values:working,changedAt:{...local.changedAt}};Object.keys(working).forEach(key=>{if(!local.changedAt[key])local.changedAt[key]=now});
  }else if(!previousWorkspace&&claimLegacy&&personType==='titular'&&hasMeaningfulData(working)&&!hasMeaningfulData(local.values)){
    const now=Date.now();local={values:working,changedAt:{}};Object.keys(working).forEach(key=>local.changedAt[key]=now);
  }
  let remote={values:{},changedAt:{},dropCloudKeys:[]},online=true;
  state.userId=userId;state.workspaceId=workspaceId;state.personType=personType;state.lastError='';state.dropCloudKeys=new Set();
  const actividadNube=window.APPIActividad&&window.APPIActividad.iniciar('Leyendo los datos de tu cuenta en la nube…');
  try{remote=await pullCloud(personType);if(actividadNube)window.APPIActividad.terminar(actividadNube,'ok','Datos de la cuenta leídos desde la nube.')}catch(error){online=false;state.lastError=error.message;if(actividadNube)window.APPIActividad.terminar(actividadNube,'error','No se pudo leer la nube. Se utilizan los datos guardados en este dispositivo.')}
  const preferLocal=hasMeaningfulData(local.values)&&!hasMeaningfulData(remote.values);
  const merged=online?merge(local,remote,preferLocal):local;
  state.values={...(merged.values||{})};state.changedAt={...(merged.changedAt||{})};state.dirty=new Set(merged.dirty||[]);state.deleted=new Set();
  // Mientras duró la carga remota (login largo, test que siembra datos) la
  // cuenta pudo recibir escrituras locales nuevas: el snapshot inicial
  // (`working`) ya no las representa. Se respetan y se aplican encima del
  // merge — salvo que el cloud tenga una versión distinta, que sigue
  // ganando por la regla de conflictos.
  try{
    const fresh=collect();
    // Incluye claves creadas o borradas mientras la red estaba respondiendo.
    // En v918 el Home ya está utilizable durante ese lapso: una acción real
    // de la persona siempre gana y se sube luego, nunca se borra al aplicar.
    const liveKeys=new Set([...Object.keys(state.values),...Object.keys(working),...Object.keys(fresh)]);
    for(const key of liveKeys){
      const antes=working[key],ahora=fresh[key];
      if(ahora===antes)continue;
      if(ahora===undefined){
        delete state.values[key];state.dirty.delete(key);state.deleted.add(key);
      }else{
        state.values[key]=ahora;state.deleted.delete(key);state.dirty.add(key);
        state.changedAt[key]=Date.now();
      }
    }
  }catch(e){}
  rememberLegacyAcciones(remote.dropCloudKeys,personType);
  // Si el pull no cambió nada, no volver a aplicar ni anunciar: Home ya está
  // activo y un render redundante reemplazaría calendario/mazo en plena interacción.
  const valuesChanged=!sameValues(state.values,collect());
  if(valuesChanged)applyValues(state.values);
  nativeRemove.call(localStorage,AUDIO_META_KEY);
  const userAudio=localStorage.getItem(audioMetaKey(workspaceId));if(userAudio!=null)nativeSet.call(localStorage,AUDIO_META_KEY,userAudio);
  nativeSet.call(localStorage,ACTIVE_USER_KEY,workspaceId);state.ready=true;
  await cachePut(cacheRecord()).catch(()=>{});
  if(valuesChanged){try{window.dispatchEvent(new CustomEvent('appi-datasync-applied'))}catch(e){}}
  if(online&&(state.dirty.size||state.deleted.size))await syncNow(false);
  else if(online&&state.dropCloudKeys.size)await dropLegacyAcciones();
  return {ready:true,online,claimedLegacy:preferLocal,keys:Object.keys(state.values).length,personType};
}
async function syncNow(force=false){
  if(!state.ready||!navigator.onLine)return false;
  if(state.syncing){
    try{await state.syncPromise}catch(error){if(!force)throw error}
    return force?syncNow(true):true;
  }
  const userId=state.userId||window.APPIAuth.userId();if(!userId)return false;
  const keys=[...state.dirty].filter(key=>{
    if(isProtectedPlanillaKey(key)&&!planillaValueAlive(state.values[key])){state.dirty.delete(key);return false}
    return true;
  });
  const deleted=[...state.deleted].filter(key=>{
    if(isProtectedPlanillaKey(key)&&!window.__appiForgetPlanilla){state.deleted.delete(key);return false}
    return true;
  });
  if(!keys.length&&!deleted.length){
    if(force){
      await pullLatest();
      if(state.dirty.size||state.deleted.size)return syncNow(false);
      if(state.dropCloudKeys.size)await dropLegacyAcciones();
    }
    return true;
  }
  state.syncing=true;
  state.syncPromise=(async()=>{
    try{
      if(keys.length){
        const now=new Date().toISOString();
        const rows=keys.filter(key=>Object.prototype.hasOwnProperty.call(state.values,key)).map(key=>({user_id:userId,data_key:cloudDataKey(key),data:{value:state.values[key]},updated_at:now}));
        if(rows.length)await cloudFetch('/rest/v1/appi_datos?on_conflict=user_id,data_key',{method:'POST',headers:{'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(rows)});
      }
      for(const key of deleted)await cloudFetch(`/rest/v1/appi_datos?user_id=eq.${encodeURIComponent(userId)}&data_key=eq.${encodeURIComponent(cloudDataKey(key))}` ,{method:'DELETE'});
      keys.forEach(key=>state.dirty.delete(key));deleted.forEach(key=>state.deleted.delete(key));state.lastError='';
      if(force)await pullLatest();else await cachePut(cacheRecord()).catch(()=>{});
      if(state.dropCloudKeys.size)await dropLegacyAcciones();
      return true;
    }catch(error){state.lastError=error.message;throw error}
    finally{state.syncing=false;state.syncPromise=null}
  })();
  return state.syncPromise;
}
async function logoutAndLock({removeCache=false}={}){
  // Cerrar sesión también desconecta MI PSA de este dispositivo.
  try{if(window.APPIConexionPSA)window.APPIConexionPSA.remove()}catch(e){}
  let synced=true;
  try{await syncNow(true)}catch(error){synced=false;await cachePut(cacheRecord()).catch(()=>{});if(removeCache)throw new Error('No se pudo sincronizar. Conectate antes de borrar la copia de este dispositivo.')}
  const userId=state.userId,workspaceId=state.workspaceId,audio=localStorage.getItem(AUDIO_META_KEY);
  if(removeCache&&typeof window.clearGrabadoraAudios==='function')await window.clearGrabadoraAudios();
  if(workspaceId&&audio!=null)nativeSet.call(localStorage,audioMetaKey(workspaceId),audio);
  applyValues({});nativeRemove.call(localStorage,AUDIO_META_KEY);nativeRemove.call(localStorage,ACTIVE_USER_KEY);state.ready=false;state.userId='';state.workspaceId='';state.personType='titular';state.values={};state.changedAt={};state.dirty.clear();state.deleted.clear();state.dropCloudKeys.clear();
  if(removeCache&&workspaceId){await cacheDelete(workspaceId).catch(()=>{});nativeRemove.call(localStorage,audioMetaKey(workspaceId))}
  await window.APPIAuth.logout();
  return {synced,cacheRemoved:removeCache};
}
function status(){return {ready:state.ready,userId:state.userId,workspaceId:state.workspaceId,personType:state.personType,dirty:state.dirty.size,deleted:state.deleted.size,syncing:state.syncing,lastError:state.lastError,audioLocalOnly:true}}

window.addEventListener('online',()=>{if(state.ready)syncNow(false).catch(error=>console.warn('Sincronización al reconectar',error))});
document.addEventListener('visibilitychange',()=>{
  if(!state.ready)return;
  if(document.visibilityState==='hidden')syncNow(false).catch(()=>{});
  if(document.visibilityState==='visible')syncNow(true).catch(()=>{});
});
window.addEventListener('pagehide',()=>{if(state.ready)syncNow(false).catch(()=>{})});
setInterval(()=>{if(state.ready&&navigator.onLine&&(state.dirty.size||state.deleted.size||state.dropCloudKeys.size))syncNow(false).catch(()=>{})},30000);

window.APPIDataSync={isDataKey,isSharedKey,isAccionesKey,isProgresoKey,cloudDataKey,localDataKey,mergeAccionesValue,mergeProgresoValue,collect,resumeLocal,start,syncNow,logoutAndLock,status,cacheDelete};
})();
