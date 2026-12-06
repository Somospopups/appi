/* Actividad real de sincronización. No mide porcentajes ni lee datos personales. */
(function(){
'use strict';
let seq=0, trabajos=new Map(), resultados=[], panel=null, chip=null, oculto=false, cierre=null, ultimo=null;
const css=`
#appiActividadFondo{position:fixed;inset:0;z-index:70000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(19,28,43,.26);pointer-events:none;font-family:system-ui,-apple-system,sans-serif}
#appiActividadFondo[hidden],#appiActividadChip[hidden]{display:none!important}
#appiActividadCaja{pointer-events:none;width:min(390px,100%);box-sizing:border-box;background:linear-gradient(155deg,#fff 0%,#f3faf9 100%);border:1px solid rgba(82,149,159,.22);border-radius:24px;box-shadow:0 20px 65px rgba(21,46,63,.28);padding:22px;color:#263749}
.aa-head{display:flex;gap:13px;align-items:center}.aa-icon{width:49px;height:49px;flex:none;border-radius:16px;background:linear-gradient(135deg,#0e6b80,#36c7a5);display:grid;place-items:center;color:#fff;font-size:24px;box-shadow:0 7px 16px rgba(18,120,131,.2)}
.aa-title{font-size:18px;font-weight:850;line-height:1.2}.aa-sub{font-size:12px;color:#71828d;margin-top:4px}.aa-stage{margin:19px 0 11px;font-size:14px;font-weight:750;line-height:1.45;overflow-wrap:anywhere}.aa-bar{height:8px;border-radius:99px;background:#e4efed;overflow:hidden}.aa-bar i{display:block;width:38%;height:100%;border-radius:99px;background:linear-gradient(90deg,#087b92,#3ccba7);animation:aa-mover 1.5s ease-in-out infinite}.aa-bar.done i{width:100%;animation:none}.aa-bar.warn i{background:#dca54c}
@keyframes aa-mover{0%{transform:translateX(-105%)}100%{transform:translateX(270%)}}@media(prefers-reduced-motion:reduce){.aa-bar i{animation:none;width:50%}}
.aa-detail{margin:13px 0 0;padding:0;list-style:none;font-size:12px;color:#607481;line-height:1.5;max-height:30vh;overflow:auto}.aa-detail li+li{margin-top:5px}.aa-button{pointer-events:auto;margin-top:16px;border:0;background:#eaf3f3;color:#126d79;padding:10px 15px;border-radius:12px;font:700 12px system-ui;cursor:pointer}
#appiActividadChip{position:fixed;z-index:70000;right:14px;bottom:calc(90px + env(safe-area-inset-bottom));border:0;border-radius:50px;background:#106d79;color:white;padding:10px 14px;font:700 12px system-ui;box-shadow:0 6px 20px #214b5c50;cursor:pointer}
`;
function montar(){
 if(panel||!document.body)return;
 const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
 panel=document.createElement('div');panel.id='appiActividadFondo';panel.hidden=true;
 panel.innerHTML='<section id="appiActividadCaja" role="dialog" aria-modal="false" aria-labelledby="aaTitulo"><div class="aa-head"><div class="aa-icon" aria-hidden="true">◌</div><div><div class="aa-title" id="aaTitulo"></div><div class="aa-sub">APPI · actividad</div></div></div><div class="aa-stage" aria-live="polite"></div><div class="aa-bar" role="progressbar" aria-label="Actividad en curso"><i></i></div><ul class="aa-detail"></ul><button class="aa-button" type="button">Minimizar</button></section>';
 chip=document.createElement('button');chip.id='appiActividadChip';chip.type='button';chip.hidden=true;chip.textContent='◌ Ver actividad';
 panel.querySelector('.aa-button').onclick=function(){oculto=true;panel.hidden=true;chip.hidden=false};
 chip.onclick=function(){oculto=false;chip.hidden=true;panel.hidden=false};
 document.body.append(panel,chip);
}
function pintar(){
 montar();if(!panel)return;
 const active=[...trabajos.values()],enCurso=active.length>0,failed=resultados.some(x=>x.estado!=='ok');
 if(!enCurso&&!ultimo)return;
 panel.querySelector('.aa-title').textContent=enCurso?'APPI está trabajando':failed?'Actualización con pendientes':'APPI terminó';
 panel.querySelector('.aa-icon').textContent=enCurso?'◌':failed?'!':'✓';
 panel.querySelector('.aa-stage').textContent=enCurso?active[active.length-1].etapa:(failed?'Algunos datos no pudieron actualizarse.':'Terminamos de leer los datos indicados.');
 const bar=panel.querySelector('.aa-bar');bar.classList.toggle('done',!enCurso);bar.classList.toggle('warn',!enCurso&&failed);bar.setAttribute('aria-label',enCurso?'Actividad en curso':'Actividad finalizada');
 const ul=panel.querySelector('.aa-detail');ul.replaceChildren();
 const lines=enCurso?(active.length>1?active.slice(0,-1).map(x=>x.etapa):[]):resultados.map(x=>x.detalle);
 lines.filter((x,i)=>lines.indexOf(x)===i).slice(-8).forEach(x=>{const li=document.createElement('li');li.textContent=x;ul.appendChild(li)});
 panel.querySelector('.aa-button').textContent=enCurso?'Minimizar':'Cerrar';
 chip.textContent=enCurso?'◌ APPI está trabajando':failed?'! Ver pendientes':'✓ Ver última actividad';
 panel.hidden=oculto;chip.hidden=!oculto;
}
function iniciar(etapa){
 clearTimeout(cierre);if(!trabajos.size && (!ultimo || Date.now()-ultimo>2000)){resultados=[];oculto=false}const id=++seq;trabajos.set(id,{etapa:String(etapa||'Actualizando datos…')});ultimo=Date.now();pintar();return id;
}
function etapa(id,texto){if(!trabajos.has(id))return;trabajos.get(id).etapa=String(texto);pintar()}
function terminar(id,estado,detalle){if(!trabajos.has(id))return;trabajos.delete(id);resultados.push({estado:estado==='ok'?'ok':'error',detalle:String(detalle||'No se pudo completar la actualización.')});ultimo=Date.now();pintar();if(!trabajos.size&&resultados.every(x=>x.estado==='ok'))cierre=setTimeout(()=>{oculto=true;pintar()},9000)}
window.APPIActividad={iniciar,etapa,terminar};
})();
