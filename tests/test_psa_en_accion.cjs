const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const {execFileSync} = require('node:child_process');
const code = execFileSync('npx',['--yes','esbuild@0.25.10','supabase/functions/psa-en-accion/index.ts','--bundle','--platform=node','--format=cjs','--external:https://*'],{encoding:'utf8'});
function entorno({usuario=true,activo=true,dip='8-12345678',mensaje=null}={}) {
 let handler, llamadas=[];
 const client={auth:{getUser:async()=>usuario?{data:{user:{id:'test'}},error:null}:{data:{user:null},error:'invalid'}},from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:{rol:'usuario',activo,membresia_vence:'2099-01-01',dip}})})})})};
 const contexto={require:(id)=>{if(id.startsWith('https://'))return {createClient:()=>client};throw Error('módulo no autorizado')},Deno:{env:{get:()=> 'configurada'},serve:f=>handler=f},console,Response,Request,URL,Date,JSON,encodeURIComponent,fetch:async(url)=>{llamadas.push(url);if(url.endsWith('/api/auth/token-auth/'))return new Response(JSON.stringify({token:'solo-prueba'}),{status:200});if(url.includes('/api/chat/chats/?type=BC'))return new Response(JSON.stringify({results:mensaje===null?[]:[{id:'1',name:'Aviso'}]}),{status:200});if(url.includes('/api/chat/chats/1/messages/'))return new Response(JSON.stringify({results:[{text:mensaje}]}),{status:200});throw Error('Consulta inesperada')}};
 vm.runInNewContext(code,contexto);return {handler,llamadas};
}
function req(body,autorizacion='Bearer cuenta-test'){return new Request('https://test.invalid',{method:'POST',headers:{authorization:autorizacion,'Content-Type':'application/json'},body:JSON.stringify(body)})}
const datos={center:'08',number:'12345678',password:'ejemplo'};
test('rechaza sesión no válida sin llamar a PSA',async()=>{const e=entorno({usuario:false});const r=await e.handler(req(datos));assert.equal(r.status,401);assert.equal(e.llamadas.length,0)});
test('rechaza usuario inactivo sin llamar a PSA',async()=>{const e=entorno({activo:false});const r=await e.handler(req(datos));assert.equal(r.status,403);assert.equal(e.llamadas.length,0)});
test('rechaza credenciales de otro DIP sin llamar a PSA',async()=>{const e=entorno({dip:'8-99999999'});const r=await e.handler(req(datos));assert.equal(r.status,403);assert.equal(e.llamadas.length,0)});
test('permite cuenta coincidente y solo consulta difusión en respuesta simulada',async()=>{const e=entorno();const r=await e.handler(req(datos));assert.equal(r.status,200);assert.equal((await r.json()).ok,true);assert.equal(e.llamadas.length,2);assert.match(e.llamadas[1],/type=BC/)});

test('conserva un mensaje largo sin el corte antiguo de 600 caracteres',async()=>{const texto='<p>'+('Mensaje importante '.repeat(100))+'FINAL</p>';const r=await entorno({mensaje:texto}).handler(req(datos));const resultado=await r.json();assert.equal(resultado.chats[0].mensajes[0].texto,texto)});
