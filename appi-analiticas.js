/* Analíticas generales: sólo contadores agregados de aperturas, sin contenido.
 * El token de sesión se usa para autorizar la petición; no se guarda en la tabla.
 * Sin cola offline, sin identificadores en el payload y sin histórico individual. */
(function(){'use strict';
const vistas={'view-home':'inicio','view-mes':'tu_mes','view-tumes':'tu_mes','view-negocio':'mi_negocio','view-herramientas':'herramientas','view-lista':'lista_precios','view-presu':'presupuestos','view-equipo':'equipo','view-historico':'historico','view-seguimiento':'seguimiento','view-gestion':'gestion','view-campus':'campus','view-stock':'stock','view-notas':'notas','view-simulador':'simulador','view-demo':'demostracion','view-encuesta':'encuesta','view-grabadora':'grabadora'};
const etiquetas={inicio:'Inicio',tu_mes:'Tu mes',mi_negocio:'Mi negocio',herramientas:'Herramientas',lista_precios:'Lista de precios',presupuesto_lista:'Presupuesto de Lista de precios',presupuestos:'Presupuestos',equipo:'Mi equipo',historico:'Histórico',seguimiento:'Seguimiento',gestion:'Mi gestión',campus:'Campus PSA',stock:'Stock',notas:'Notas',simulador:'Simulador',demostracion:'Demostración',encuesta:'Encuesta',grabadora:'Grabadora'};
const ultima=Object.create(null), enCurso=Object.create(null), key='appi_analitica_no_v1';
function permitido(){try{return localStorage.getItem(key)!=='1'}catch(_){return false}}
function datos(){try{const a=window.APPIAuth,p=a.currentProfile(),c=a.config(),t=a.accessToken();if(!a.isLocallyAuthorized()||!p||p.rol!=='usuario'||!t||!c||!c.url||!c.anonKey)return null;return {c,t};}catch(_){return null}}
async function rpc(nombre,body,d){const r=await fetch(String(d.c.url).replace(/\/$/,'')+'/rest/v1/rpc/'+nombre,{method:'POST',headers:{'Content-Type':'application/json','apikey':d.c.anonKey,'Authorization':'Bearer '+d.t},body:JSON.stringify(body)});if(!r.ok)throw Error('No disponible');if(r.status===204)return null;return r.json()}
function registrar(codigo){
 if(!permitido() || !Object.prototype.hasOwnProperty.call(etiquetas,codigo) || enCurso[codigo] || (ultima[codigo] && Date.now()-ultima[codigo]<30000))return;
 const d=datos();if(!d)return;enCurso[codigo]=true;
 rpc('appi_analitica_registrar',{p_seccion:codigo},d).then(()=>{ultima[codigo]=Date.now()}).catch(()=>{}).finally(()=>{delete enCurso[codigo]});
}
function vista(id){if(vistas[id])registrar(vistas[id])}
function preferencia(){
 const host=document.getElementById('analiticasPrivacidad');if(!host)return;
 const d=datos(); host.hidden=!d;if(!d)return;
 const on=permitido();host.querySelector('p').textContent='APPI cuenta aperturas generales de secciones para mejorar la aplicación. No guarda nombres, números de distribuidor, búsquedas ni contenido. La medición requiere conexión y podés desactivarla en este dispositivo.';
 const b=host.querySelector('button');b.textContent=on?'Desactivar medición en este dispositivo':'Activar medición en este dispositivo';b.setAttribute('aria-pressed',String(!on));
 b.onclick=()=>{try{localStorage.setItem(key,on?'1':'0')}catch(_){}preferencia()};
}
function inicio(){preferencia();setTimeout(()=>{let v=document.querySelector('.view.active');if(v)vista(v.id)},250)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',inicio);else inicio();
window.addEventListener('appi-auth-change',inicio);
window.APPIAnaliticas={vista,registrar,preferencia};
window.APPIAnaliticasAdmin={async cargar(dias){
 const a=window.APPIAuth,c=a&&a.config(),t=a&&a.accessToken(),p=a&&a.currentProfile();if(!p||p.rol!=='admin'||!t||!c)throw Error('Ingresá como administrador.');
 return rpc('appi_analitica_resumen',{p_dias:dias},{c,t});
},etiquetas};
})();
