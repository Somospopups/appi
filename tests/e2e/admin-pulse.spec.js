const {test,expect}=require('@playwright/test');
async function abrirAdmin(page){
 await page.goto('/index.html',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>{
  window.fetch=async (url,opts={})=>{const u=String(url), b=opts.body?JSON.parse(opts.body):{};let d=[];
   if(u.includes('/functions/v1/admin-distribuidores'))d=b.action==='list'?{users:[]}:b.action==='list_requests'?{requests:[]}:b.action==='get_settings'?{whatsapp:''}:{};
   return new Response(JSON.stringify(d),{status:200,headers:{'Content-Type':'application/json'}})};
  window.APPIAuth=Object.assign({},window.APPIAuth,{currentProfile:()=>({rol:'admin',user_id:'admin-test',activo:true}),accessToken:()=>'test-token'});
  document.body.classList.add('appi-admin');document.querySelectorAll('.view').forEach(x=>x.classList.remove('active'));document.getElementById('view-admin').classList.add('active');
  document.getElementById('bootScreen')?.classList.add('gone');document.getElementById('lockScreen')?.classList.add('hidden');window.APPIAdminPanel.open();
 });
}
for(const [nombre,viewport] of [['móvil',{width:390,height:844}],['escritorio',{width:1440,height:900}]])test(`Pulse ${nombre}: navegación y funciones conservadas`,async({page})=>{
 await page.setViewportSize(viewport);await abrirAdmin(page);
 const nav=page.locator('#adminTabs');await expect(nav).toBeVisible();await expect(page.locator('.admin-pulse-welcome')).toContainText('Tu panel, en orden');
 for(const id of ['solicitudes','cuentas','analiticas','mas','hoy']){
  await nav.locator(`[data-admin-tab="${id}"]`).click();await expect(page.locator('#adminPane-'+id)).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 await nav.locator('[data-admin-tab="analiticas"]').click();await expect(page.locator('#adminAnaliticasBody')).toBeVisible();
 await nav.locator('[data-admin-tab="cuentas"]').click();await expect(page.locator('#adminFabCreate')).toBeVisible();await page.locator('#adminFabCreate').click();await expect(page.locator('#adminCreateOverlay')).toBeVisible();await page.locator('#adminCreateClose').click();
 await nav.locator('[data-admin-tab="mas"]').click();await page.locator('#adminConfigToggle').click();await expect(page.locator('#adminConfigBody')).toBeVisible();
 await page.evaluate(()=>document.body.classList.add('dark'));await expect(page.locator('#adminConfigToggle')).toBeVisible();
 await page.evaluate(()=>document.body.classList.remove('dark'));await nav.locator('[data-admin-tab="hoy"]').click();await page.screenshot({path:`/home/user/pulse-${nombre}.png`,fullPage:true});
});
