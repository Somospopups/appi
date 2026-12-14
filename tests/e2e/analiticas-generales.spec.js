const {test,expect}=require('@playwright/test');
const {entrar,continuarLista}=require('./helpers/app-entrar');
test.beforeEach(async({page})=>{await page.addInitScript(()=>localStorage.setItem('appi_psa_privado_v2_11111111-1111-4111-8111-111111111113',JSON.stringify({center:'02',number:'9802014',password:'simulada',remember:false})));});
test('solo manda códigos generales; permite desactivar y no envía datos de formulario',async({page})=>{
 await entrar(page);const envios=[];
 await page.route('**/rest/v1/rpc/appi_analitica_registrar',route=>{envios.push(JSON.parse(route.request().postData()));return route.fulfill({status:204,body:''})});
 await expect(page.locator('#analiticasPrivacidad')).toBeVisible();
 await page.evaluate(()=>window.abrirLista());await continuarLista(page);
 await expect.poll(()=>envios.some(x=>x.p_seccion==='lista_precios')).toBe(true);
 expect(envios.every(x=>Object.keys(x).join(',')==='p_seccion')).toBe(true);
 await page.evaluate(()=>window.showView('view-home'));await page.locator('#analiticasPrivacidad button').click();
 expect(await page.evaluate(()=>localStorage.getItem('appi_analitica_no_v1'))).toBe('1');
 const n=envios.length;await page.evaluate(()=>window.APPIAnaliticas.vista('view-notas'));await page.waitForTimeout(300);expect(envios.length).toBe(n);
 await page.locator('#analiticasPrivacidad button').click();await page.evaluate(()=>window.APPIAnaliticas.vista('view-notas'));
 await expect.poll(()=>envios.some(x=>x.p_seccion==='notas')).toBe(true);
});
test('panel administrador presenta agregados, ceros y aviso de no usuarios únicos',async({page})=>{
 await entrar(page);
 await page.route('**/rest/v1/rpc/appi_analitica_resumen',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify([{dia:'2026-12-14',seccion:'lista_precios',aperturas:4},{dia:'2026-12-14',seccion:'notas',aperturas:2}])}));
 await page.evaluate(()=>{const anterior=window.APPIAuth.currentProfile;window.APPIAuth.currentProfile=()=>({...anterior(),rol:'admin'});window.showView('view-admin');window.APPIAdminPanel.open();window.APPIAdminPanel.showAdminTab('mas')});
 await page.locator('#adminAnaliticasToggle').click();await expect(page.locator('#adminAnaliticasBody')).toContainText('no personas distintas');
 await expect(page.locator('#adminAnaliticasResultado')).toContainText('Aperturas registradas: 6');
 await expect(page.locator('#adminAnaliticasResultado')).toContainText('Lista de precios');await expect(page.locator('#adminAnaliticasResultado')).toContainText('Notas');
 await page.selectOption('#adminAnaliticasPeriodo','7');await expect(page.locator('#adminAnaliticasResultado')).toContainText('Aperturas registradas: 6');
});
