const { test, expect } = require('@playwright/test');

async function abrirApp(page) {
  await page.addInitScript(() => {
    localStorage.setItem('welcomeSeen', '1');
    localStorage.setItem('tutoVisto_v2', '1');
    localStorage.setItem('appi_tarjetas_auto', '0');
    localStorage.setItem('appi_aviso_psa_off', '1');
  });
  await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
}

function lineaConMiles() {
  return [
    ['DIP Nro : 02-9999999 Nombre y Apellido : TITULAR PRUEBA Socio : Sucursal : 02 Categoría : L País : Argentina'],
    ['Período Consultado: Octubre - 2026'],
    ['', '', '', 'Nombre', 'Cat.', 'Teléfono', 'Estado', 'PB Mes Actual', '1°Mes Ant.', '2°Mes Ant.', '3°Mes Ant.', 'Alta', 'Cumpleaños', 'Correo electrónico'],
    ['', '', '0', '[02-9999999] TITULAR PRUEBA [AR-B]', 'L', '', 'C', '1.500', '0', '0', '0', '', '', ''],
    ['', '', '1', '[02-1000001] RAIZ MIL [AR-B]', 'D', '', 'C', '1.234', '0', '0', '0', '', '', ''],
    ['', '', '2', '[02-1000002] HIJO DOS MIL [AR-B]', 'DJ', '', 'C', '2.345', '0', '0', '0', '', '', ''],
    ['', '', '1', '[02-1000003] RAIZ NOVECIENTOS [AR-B]', 'D', '', 'C', '950', '0', '0', '0', '', '', '']
  ];
}

const fuenteNormalizada = {
  par: [
    { n: 'TITULAR PRUEBA', pb: 1500 },
    { n: 'RAIZ MIL', pb: 1234 },
    { n: 'HIJO DOS MIL', pb: 2345 },
    { n: 'RAIZ NOVECIENTOS', pb: 950 }
  ],
  pb: 6029
};

test('conserva los miles de PSA en Mi negocio y en el cierre mensual', async ({ page }) => {
  await abrirApp(page);
  const rows = lineaConMiles();
  const result = await page.evaluate(async ({ rows, fuenteNormalizada }) => {
    const formats = ['950', '1.234', '1.234,50', '1234.50', '1 234,50', '1.234.567'];
    const parsedFormats = Object.fromEntries(formats.map(value => [value, parsePB(value)]));
    const numericDecimal = parsePB(1.234);
    const team = procesarExcel(rows);
    const integrity = validarIntegridadPBEquipo(team, fuenteNormalizada);
    const personal = [...team.personas]
      .sort((a, b) => b.pnAct - a.pnAct)
      .map(person => ({ nombre: person.nombre, value: person.pnAct }));
    const organization = team.personas
      .map(person => ({ nombre: person.nombre, value: calcularPBOrganizacion(person) }))
      .sort((a, b) => b.value - a.value);

    const api = window.__APPI_HISTORICO__;
    const response = {
      periodo: '2026-10', errores: [],
      linea: { filas: rows, ...fuenteNormalizada },
      garantiasOrg: { filas: [
        ['Nombre', 'DIP', 'Presentadas', 'Vencidas', '% Vencidas', 'Pendientes'],
        ['RAIZ MIL', '02-1000001', '1', '0', '0', '0'],
        ['HIJO DOS MIL', '02-1000002', '1', '0', '0', '0'],
        ['RAIZ NOVECIENTOS', '02-1000003', '1', '0', '0', '0']
      ] },
      ingresos: {
        filas: [['Período Consultado Octubre - 2026'], ['Total de 0 ingresos']],
        resumen: 'Período Consultado Octubre - 2026 · Total de 0 ingresos'
      }
    };
    await api.importPSAResponse(response, { period: '2026-10', deferCloud: true });
    const period = api.state.periods.find(item => item.id === '2026-10');
    // Simula un cierre v898 con exactamente los mismos archivos. La versión
    // del lector debe obligar a reconstruirlo aunque los hashes no cambien.
    period.pbDataVersion = 0;
    period.people[0].pnAct = 1.234;
    period.people[0].totalPB = 3.579;
    const migrated = await api.importPSAResponse(response, { period: '2026-10', deferCloud: true });
    const corrected = api.state.periods.find(item => item.id === '2026-10');
    return {
      parsedFormats, numericDecimal, integrity,
      titularPB: team.titular.pbPersonal,
      personal, organization,
      historical: {
        migrationStatus: migrated.status,
        pbDataVersion: corrected.pbDataVersion,
        summaryPB: corrected.summary.pbPersonal,
        people: corrected.people.map(person => ({ nombre: person.nombre, pnAct: person.pnAct, totalPB: person.totalPB }))
      }
    };
  }, { rows, fuenteNormalizada });

  expect(result.parsedFormats).toEqual({
    '950': 950,
    '1.234': 1234,
    '1.234,50': 1234.5,
    '1234.50': 1234.5,
    '1 234,50': 1234.5,
    '1.234.567': 1234567
  });
  expect(result.numericDecimal).toBe(1.234);
  expect(result.integrity).toMatchObject({ ok: true, count: 4, total: 6029 });
  expect(result.titularPB).toBe(1500);
  expect(result.personal).toEqual([
    { nombre: 'HIJO DOS MIL', value: 2345 },
    { nombre: 'RAIZ MIL', value: 1234 },
    { nombre: 'RAIZ NOVECIENTOS', value: 950 }
  ]);
  expect(result.organization).toEqual([
    { nombre: 'RAIZ MIL', value: 3579 },
    { nombre: 'HIJO DOS MIL', value: 2345 },
    { nombre: 'RAIZ NOVECIENTOS', value: 950 }
  ]);
  expect(result.historical.migrationStatus).toBe('updated');
  expect(result.historical.pbDataVersion).toBe(2);
  expect(result.historical.summaryPB).toBe(4529);
  expect(result.historical.people).toEqual([
    { nombre: 'RAIZ MIL', pnAct: 1234, totalPB: 3579 },
    { nombre: 'HIJO DOS MIL', pnAct: 2345, totalPB: 2345 },
    { nombre: 'RAIZ NOVECIENTOS', pnAct: 950, totalPB: 950 }
  ]);
});

test('no guarda una Línea Descendente con un DIP repetido', async ({ page }) => {
  await abrirApp(page);
  const rows = lineaConMiles();
  rows.splice(6, 0, ['', '', '1', '[02-1000001] RAIZ REPETIDA [AR-B]', 'D', '', 'C', '10', '0', '0', '0', '', '', '']);
  const message = await page.evaluate(rows => {
    try {
      validarIntegridadPBEquipo(procesarExcel(rows));
      return '';
    } catch (error) {
      return String(error && error.message || error);
    }
  }, rows);
  expect(message).toContain('repite el DIP');
  expect(message).toContain('02-1000001');
  expect(message).toContain('evitar sumar puntos dos veces');
});

test('marca para recuperación automática los cierres PSA guardados con el lector anterior', async ({ page }) => {
  await abrirApp(page);
  const result = await page.evaluate(() => {
    const api = window.__APPI_HISTORICO__;
    const expected = api.expectedHistoricalPeriodIds();
    const stale = expected[Math.max(0, expected.length - 3)];
    api.state.uploads = {};
    api.state.periods = expected.map(id => ({
      id,
      year: Number(id.slice(0, 4)),
      month: Number(id.slice(5)) - 1,
      source: 'psa-auto',
      pbDataVersion: id === stale ? 0 : 2,
      people: [], incomes: [], summary: {}
    }));
    const before = api.missingHistoricalPeriodIds();
    api.state.periods.find(period => period.id === stale).pbDataVersion = 2;
    const after = api.missingHistoricalPeriodIds();
    return { stale, before, after };
  });
  expect(result.before).toEqual([result.stale]);
  expect(result.after).toEqual([]);
});

// El titular (nivel 0 del reporte) no forma parte del árbol de personas: su PB
// personal vive en period.titular.pbPersonal, el mismo "Volumen personal" que
// muestra el reporte de bonos. Antes quedaba afuera de los rankings.
function respuestaPSA(rows, periodo = '2026-10') {
  return {
    periodo, errores: [],
    linea: { filas: rows, par: [{ n: 'TITULAR PRUEBA', pb: 1500 }], pb: 6029 },
    garantiasOrg: { filas: [
      ['Nombre', 'DIP', 'Presentadas', 'Vencidas', '% Vencidas', 'Pendientes'],
      ['RAIZ MIL', '02-1000001', '1', '0', '0', '0'],
      ['HIJO DOS MIL', '02-1000002', '1', '0', '0', '0'],
      ['RAIZ NOVECIENTOS', '02-1000003', '1', '0', '0', '0']
    ] },
    ingresos: {
      filas: [['Período Consultado Octubre - 2026'], ['Total de 0 ingresos']],
      resumen: 'Período Consultado Octubre - 2026 · Total de 0 ingresos'
    }
  };
}

test('el titular figura en el ranking de PB personales con su volumen personal', async ({ page }) => {
  await abrirApp(page);
  const rows = lineaConMiles();
  const result = await page.evaluate(async rows => {
    const api = window.__APPI_HISTORICO__;
    await api.importPSAResponse({
      periodo: '2026-10', errores: [],
      linea: { filas: rows, par: [
        { n: 'TITULAR PRUEBA', pb: 1500 }, { n: 'RAIZ MIL', pb: 1234 },
        { n: 'HIJO DOS MIL', pb: 2345 }, { n: 'RAIZ NOVECIENTOS', pb: 950 }
      ], pb: 6029 },
      garantiasOrg: { filas: [
        ['Nombre', 'DIP', 'Presentadas', 'Vencidas', '% Vencidas', 'Pendientes'],
        ['RAIZ MIL', '02-1000001', '1', '0', '0', '0'],
        ['HIJO DOS MIL', '02-1000002', '1', '0', '0', '0'],
        ['RAIZ NOVECIENTOS', '02-1000003', '1', '0', '0', '0']
      ] },
      ingresos: { filas: [['Período Consultado Octubre - 2026'], ['Total de 0 ingresos']], resumen: '' }
    }, { period: '2026-10', deferCloud: true });
    const period = api.state.periods.find(item => item.id === '2026-10');
    const aplanar = list => list.map(item => ({ nombre: item.person.nombre, pb: item.value, key: item.person.key }));
    return {
      volumenDelReporte: period.titular.pbPersonal,
      enElArbol: period.people.some(person => /TITULAR PRUEBA/i.test(person.nombre)),
      personal: aplanar(api.simpleRankingList(period, 'personal')),
      organizacion: aplanar(api.simpleRankingList(period, 'organizacion')),
      pbPersonalVista: api.simpleScopeStats(period, 'personal').pb
    };
  }, rows);

  // Su fila no está en el árbol: por eso había que sumarlo aparte.
  expect(result.enElArbol).toBe(false);
  expect(result.volumenDelReporte).toBe(1500);
  // El ranking personal lo incluye con su volumen personal, en el puesto que le toca.
  expect(result.personal).toEqual([
    { nombre: 'HIJO DOS MIL', pb: 2345, key: 'c:02-1000002' },
    { nombre: 'TITULAR PRUEBA', pb: 1500, key: 'titular' },
    { nombre: 'RAIZ MIL', pb: 1234, key: 'c:02-1000001' },
    { nombre: 'RAIZ NOVECIENTOS', pb: 950, key: 'c:02-1000003' }
  ]);
  // En organización aparece con su red completa (1500 propios + 4529 del equipo).
  expect(result.organizacion[0]).toEqual({ nombre: 'TITULAR PRUEBA', pb: 6029, key: 'titular' });
  // Y el "PB personal" del resumen ya no queda vacío.
  expect(result.pbPersonalVista).toBe(1500);
});

test('el titular no se duplica si su fila viene dentro de las personas', async ({ page }) => {
  await abrirApp(page);
  // Mismo reporte, pero con la fila del titular dentro del árbol (nivel 1).
  const rows = lineaConMiles().map(row => row[2] === '0' ? Object.assign([], row, {2: '1'}) : row);
  const result = await page.evaluate(async rows => {
    const api = window.__APPI_HISTORICO__;
    await api.importPSAResponse({
      periodo: '2026-10', errores: [],
      linea: { filas: rows, par: [
        { n: 'TITULAR PRUEBA', pb: 1500 }, { n: 'RAIZ MIL', pb: 1234 },
        { n: 'HIJO DOS MIL', pb: 2345 }, { n: 'RAIZ NOVECIENTOS', pb: 950 }
      ], pb: 6029 },
      garantiasOrg: { filas: [
        ['Nombre', 'DIP', 'Presentadas', 'Vencidas', '% Vencidas', 'Pendientes'],
        ['RAIZ MIL', '02-1000001', '1', '0', '0', '0']
      ] },
      ingresos: { filas: [['Período Consultado Octubre - 2026'], ['Total de 0 ingresos']], resumen: '' }
    }, { period: '2026-10', deferCloud: true });
    const period = api.state.periods.find(item => item.id === '2026-10');
    const personal = api.simpleRankingList(period, 'personal').map(item => item.person.nombre);
    return { personal, titulares: personal.filter(nombre => /TITULAR PRUEBA/i.test(nombre)).length };
  }, rows);
  expect(result.titulares).toBe(1);
});

// Caso real reportado: el "Volumen Personal" del Reporte de Bonos (47,65) no
// llegaba al ranking porque la Línea Descendente no trae el PB del titular.
function lineaSinTitular() {
  return [
    ['DIP Nro : 2-98020174  Nombre y Apellido : SILVIA DEL VALLE TOLEDO  Socio : DIAZ,GERMAN EZEQUIEL  Sucursal : 2  Categoría : L  País : Argentina'],
    ['Período Consultado: Octubre - 2026'],
    ['', '', '', 'Nombre', 'Cat.', 'Teléfono', 'Estado', 'PB Mes Actual', '1°Mes Ant.', '2°Mes Ant.', '3°Mes Ant.', 'Alta', 'Cumpleaños', 'Correo'],
    ['', '', '1', '[2-1100001] LODEIRO, ENRIQUE MARIANO [AR-B]', 'D', '', 'C', '24,80', '0', '0', '0', '', '', ''],
    ['', '', '1', '[2-1100002] MARTTOCCIA, VERONICA ISABEL [AR-B]', 'D', '', 'C', '22,35', '0', '0', '0', '', '', ''],
    ['', '', '2', '[2-1100003] CONTRERAS, YULIANA EDITH [AR-B]', 'D', '', 'C', '12,80', '0', '0', '0', '', '', '']
  ];
}
const PAR_SIN_TITULAR = [
  { n: 'LODEIRO, ENRIQUE MARIANO', pb: 24.8 },
  { n: 'MARTTOCCIA, VERONICA ISABEL', pb: 22.35 },
  { n: 'CONTRERAS, YULIANA EDITH', pb: 12.8 }
];

async function importarConBonos(page, { periodoBonos, volumen }) {
  return page.evaluate(async ({ rows, par, periodoBonos, volumen }) => {
    if (volumen == null) localStorage.removeItem('appi_bonos_v1');
    else localStorage.setItem('appi_bonos_v1', JSON.stringify({ ts: Date.now(), bonos: {
      dip: '2-98020174', nombre: 'SILVIA DEL VALLE TOLEDO', periodo: periodoBonos,
      acumulacion: [
        { c: '1', r: 'Volumen Personal', pb: String(volumen), pi: '0.00' },
        { c: '8', r: 'Lider', pb: '321.75', pi: '0.00' }
      ]
    } }));
    const api = window.__APPI_HISTORICO__;
    await api.importPSAResponse({
      periodo: '2026-10', errores: [],
      linea: { filas: rows, par, pb: par.reduce((sum, item) => sum + item.pb, 0) },
      garantiasOrg: { filas: [
        ['Nombre', 'DIP', 'Presentadas', 'Vencidas', '% Vencidas', 'Pendientes'],
        ['LODEIRO, ENRIQUE MARIANO', '2-1100001', '1', '0', '0', '0']
      ] },
      ingresos: { filas: [['Período Consultado Octubre - 2026'], ['Total de 0 ingresos']], resumen: '' }
    }, { period: '2026-10', deferCloud: true });
    const period = api.state.periods.find(item => item.id === '2026-10');
    return {
      volumenDelCierre: period.titular.pbPersonal,
      personal: api.simpleRankingList(period, 'personal').map(item => ({ nombre: item.person.nombre, pb: item.value })),
      pbPersonalVista: api.simpleScopeStats(period, 'personal').pb,
      fuente: api.fuenteVolumenPersonalTitular(period)
    };
  }, { rows: lineaSinTitular(), par: PAR_SIN_TITULAR, periodoBonos, volumen });
}

test('el titular aparece en el ranking aunque su PB venga sólo del Reporte de Bonos', async ({ page }) => {
  await abrirApp(page);
  const r = await importarConBonos(page, { periodoBonos: 'Octubre-2026', volumen: '47.65' });
  // La Línea Descendente no trae su PB...
  expect(r.volumenDelCierre == null || Number(r.volumenDelCierre) === 0).toBe(true);
  // ...pero el volumen personal del reporte de bonos sí, y encabeza el ranking.
  expect(r.personal[0]).toEqual({ nombre: 'SILVIA DEL VALLE TOLEDO', pb: 47.65 });
  expect(r.personal.map(item => item.nombre)).toContain('LODEIRO, ENRIQUE MARIANO');
  expect(r.pbPersonalVista).toBe(47.65);
});

test('v934: el volumen de bonos de otro mes no contamina el cierre', async ({ page }) => {
  await abrirApp(page);
  const r = await importarConBonos(page, { periodoBonos: 'Noviembre-2026', volumen: '47.65' });
  expect(r.personal.map(item=>item.nombre)).not.toContain('SILVIA DEL VALLE TOLEDO');
  expect(r.pbPersonalVista).toBeNull();
  expect(r.fuente).toBeNull();
});

test('si el cierre ya trae el PB del titular, el reporte de bonos no lo pisa', async ({ page }) => {
  await abrirApp(page);
  const r = await page.evaluate(async () => {
    localStorage.setItem('appi_bonos_v1', JSON.stringify({ ts: Date.now(), bonos: {
      dip: '2-98020174', nombre: 'SILVIA DEL VALLE TOLEDO', periodo: 'Noviembre-2026',
      acumulacion: [{ c: '1', r: 'Volumen Personal', pb: '99.90', pi: '0.00' }]
    } }));
    const api = window.__APPI_HISTORICO__;
    const rows = [
      ['DIP Nro : 2-98020174  Nombre y Apellido : SILVIA DEL VALLE TOLEDO  Socio : DIAZ,GERMAN EZEQUIEL  Sucursal : 2  Categoría : L  País : Argentina'],
      ['Período Consultado: Octubre - 2026'],
      ['', '', '', 'Nombre', 'Cat.', 'Teléfono', 'Estado', 'PB Mes Actual', '1°Mes Ant.', '2°Mes Ant.', '3°Mes Ant.', 'Alta', 'Cumpleaños', 'Correo'],
      ['', '', '0', '[2-98020174] SILVIA DEL VALLE TOLEDO [AR-B]', 'L', '', 'C', '30,00', '0', '0', '0', '', '', ''],
      ['', '', '1', '[2-1100001] LODEIRO, ENRIQUE MARIANO [AR-B]', 'D', '', 'C', '24,80', '0', '0', '0', '', '', '']
    ];
    const par = [{ n: 'SILVIA DEL VALLE TOLEDO', pb: 30 }, { n: 'LODEIRO, ENRIQUE MARIANO', pb: 24.8 }];
    await api.importPSAResponse({
      periodo: '2026-10', errores: [],
      linea: { filas: rows, par, pb: 54.8 },
      garantiasOrg: { filas: [
        ['Nombre', 'DIP', 'Presentadas', 'Vencidas', '% Vencidas', 'Pendientes'],
        ['LODEIRO, ENRIQUE MARIANO', '2-1100001', '1', '0', '0', '0']
      ] },
      ingresos: { filas: [['Período Consultado Octubre - 2026'], ['Total de 0 ingresos']], resumen: '' }
    }, { period: '2026-10', deferCloud: true });
    const period = api.state.periods.find(item => item.id === '2026-10');
    return {
      personal: api.simpleRankingList(period, 'personal').map(item => ({ nombre: item.person.nombre, pb: item.value })),
      fuente: api.fuenteVolumenPersonalTitular(period)
    };
  });
  // Vale lo del cierre (30), no los 99,90 de un reporte de otro mes.
  expect(r.personal[0]).toEqual({ nombre: 'SILVIA DEL VALLE TOLEDO', pb: 30 });
  expect(r.fuente.origen).toBe('cierre');
});

test('aunque el cierre no tenga bloque de titular, aparece con los datos de Bonos', async ({ page }) => {
  await abrirApp(page);
  const r = await importarConBonos(page, { periodoBonos: 'Octubre-2026', volumen: '47.65' });
  const sinTitular = await page.evaluate(async () => {
    const api = window.__APPI_HISTORICO__;
    const period = api.state.periods.find(item => item.id === '2026-10');
    period.titular = {};                     // cierre viejo, guardado sin titular
    const lista = api.simpleRankingList(period, 'personal');
    return lista.map(item => ({ nombre: item.person.nombre, pb: item.value }));
  });
  expect(r.personal[0].nombre).toBe('SILVIA DEL VALLE TOLEDO');
  expect(sinTitular[0]).toEqual({ nombre: 'SILVIA DEL VALLE TOLEDO', pb: 47.65 });
});

test('v929: titular de nivel cero puede quedar fuera del segundo conteo sin descartar personas', async ({ page }) => {
  await abrirApp(page);
  const out=await page.evaluate(() => {
    const rows=[
      ['DIP Nro : 02-9999999 Nombre y Apellido : TITULAR PRUEBA Categoría : L País : Argentina'],
      ['', '', '', 'Nombre', 'Cat.', 'Teléfono', 'Estado', 'PB Mes Actual', '1°Mes Ant.', '2°Mes Ant.', '3°Mes Ant.', 'Alta', 'Cumpleaños', 'Correo electrónico'],
      ['', '', '0', 'TITULAR PRUEBA', 'L', '', 'C', '50', '0', '0', '0', '', '', ''],
      ...Array.from({length:19},(_,i)=>['','('+(i+1)+')','1','[02-'+String(1000000+i)+'] PERSONA '+i+' [AR-B]',i===0?'DJ':'D','','C',String(i),'0','0','0','','',''])
    ];
    const equipo=procesarExcel(rows);
    const par=Array.from({length:19},(_,i)=>({n:'PERSONA '+i,pb:i}));
    const res=validarIntegridadPBEquipo(equipo,{par,pb:171});
    let error='';
    try{ validarIntegridadPBEquipo(equipo,{par:par.slice(0,-1),pb:153}); }catch(e){error=e.message}
    let pbError='';
    try{ validarIntegridadPBEquipo(equipo,{par:par.map((x,i)=>({...x,pb:i===0?99:x.pb})),pb:270}); }catch(e){pbError=e.message}
    return {res,total:equipo.personas.length,cat:equipo.personas[0].cat,error,pbError};
  });
  expect(out.res).toMatchObject({ok:true,count:19,total:171,titularSeparado:true});
  expect(out.total).toBe(19); expect(out.cat).toBe('DJ');
  expect(out.error).toContain('no coinciden'); expect(out.pbError).toContain('puntos');
});

test('v929: no se omite otra persona ni se confunde con el titular', async ({ page }) => {
  await abrirApp(page);
  const out=await page.evaluate(() => {
    const make=(persona)=>({titular:{nombre:'TITULAR PRUEBA',dip:'02-9999999'},personas:[persona],pbOrigen:{filas:[{nivel:0,codigo:'',nombre:'OTRA PERSONA',pb:0},{nivel:1,codigo:'02-1000001',nombre:'PERSONA 1',pb:2}]}});
    try{validarIntegridadPBEquipo(make({}),{par:[{n:'PERSONA 1',pb:2}],pb:2});return ''}catch(e){return e.message}
  });
  expect(out).toContain('no coinciden');
});

test('v930: titular en distinto orden se coteja sin ocultar diferencias de DIP', async ({page}) => {
  await abrirApp(page);
  const r=await page.evaluate(() => {
    const crear=(codigo)=>({titular:{nombre:'ANA MARIA EJEMPLO',dip:'8-24000068'},personas:[{nombre:'OTRA PERSONA'}],pbOrigen:{filas:[{nivel:0,codigo,nombre:'EJEMPLO, ANA MARIA',pb:5},{nivel:1,codigo:'8-24000069',nombre:'OTRA PERSONA',pb:2}]}});
    const dataset={par:[{n:'OTRA PERSONA',pb:2}],pb:2};
    const correcto=validarIntegridadPBEquipo(crear('08-24000068'),dataset);
    let otroDip='';try{validarIntegridadPBEquipo(crear('8-24000099'),dataset)}catch(e){otroDip=e.message}
    let presenteFuente='';try{validarIntegridadPBEquipo(crear('8-24000068'),{par:[{n:'EJEMPLO ANA MARIA',pb:5}],pb:5})}catch(e){presenteFuente=e.message}
    return {correcto,otroDip,presenteFuente};
  });
  expect(r.correcto).toMatchObject({ok:true,titularSeparado:true,count:1});
  expect(r.otroDip).toContain('no coinciden');
  expect(r.presenteFuente).toContain('no coinciden');
});

test('v933: refresco de PB actualiza la planilla y ambos rankings, no solo el diario', async ({page})=>{
 await abrirApp(page);
 const r=await page.evaluate(async()=>{
  window.APPI_AUTH={url:'https://mock.supabase.co',anonKey:'test'};
  APPIAuth.isEnabled=()=>true;APPIAuth.isLocallyAuthorized=()=>true;APPIAuth.userId=()=> 'ranking-prueba';APPIAuth.currentProfile=()=>({dip:'02-9999999',rol:'usuario'});APPIConexionPSA.set({center:'02',number:'9999999',password:'dummy',remember:true});
  localStorage.setItem('appsi_psa_files',JSON.stringify({linea:true,garantias:false,garantiasOrg:false}));
  localStorage.setItem('equipoData',JSON.stringify({titular:{nombre:'TITULAR'},personas:[{id:1,nombre:'ANTIGUO',codigo:'02-123',nivel:1,cat:'D',pnAct:99,hijos:[]}],raices:[],fechaCarga:1}));loadEquipoFromStorage();
  const filas=[['DIP Nro : 02-9999999 Nombre y Apellido : TITULAR PRUEBA Categoría : L País : Argentina'],['','Nivel','Nombre','Cat.','Teléfono','Estado','PB Mes Actual','Alta','Cumpleaños'],['','1','[02-1000001] RAIZ PRUEBA','DJ','','C','2.5','',''],['','2','[02-1000002] HIJA PRUEBA','D','','C','3.4','','']];
  let calls=0; window.psaConsultaEdge=async(body)=>{calls++;return {ok:true,periodo:window.appiPeriodoBA(),idx:{},errores:[],linea:{filas,par:[]}}};
  const resultado=await window.actualizarLineaPB({force:true});
  return {resultado,calls,equipo:JSON.parse(localStorage.getItem('equipoData')).personas.map(p=>p.nombre),personal:rankingEquipoTop('personal').map(p=>[p.nombre,p.pnAct]),org:rankingEquipoTop('organizacion').map(p=>[p.nombre,p.pbOrg])};
 });
 expect(r.resultado.ok).toBe(true);expect(r.calls).toBe(1);expect(r.equipo).toEqual(['RAIZ PRUEBA','HIJA PRUEBA']);expect(r.personal).toContainEqual(['HIJA PRUEBA',3.4]);expect(r.org).toContainEqual(['RAIZ PRUEBA',5.9]);
});

test('v933: PB decimal numerico del titular no se multiplica por diez', async({page})=>{
 await abrirApp(page);
 const values=await page.evaluate(()=>{equipoData={titular:{nombre:'TITULAR',pbPersonal:5.9},personas:[],raices:[]};return [volumenPersonalTitularAppi(),rankingEquipoTop('personal')[0].pnAct]});
 expect(values).toEqual([5.9,5.9]);
});

test('v933: fallo de refresco no marca actualizado ni borra copia',async({page})=>{
 await abrirApp(page);
 const r=await page.evaluate(async()=>{window.APPI_AUTH={url:'https://mock.supabase.co',anonKey:'test'};APPIAuth.isEnabled=()=>true;APPIAuth.isLocallyAuthorized=()=>true;APPIAuth.userId=()=> 'ranking-prueba';APPIAuth.currentProfile=()=>({dip:'02-9999999',rol:'usuario'});APPIConexionPSA.set({center:'02',number:'9999999',password:'dummy',remember:true});localStorage.setItem('appsi_psa_files',JSON.stringify({linea:true,garantias:false,garantiasOrg:false}));localStorage.setItem('equipoData',JSON.stringify({titular:{nombre:'T'},personas:[{id:1,nombre:'PERSONA',pnAct:4,cat:'D',nivel:1,hijos:[]}],raices:[]}));loadEquipoFromStorage();window.psaConsultaEdge=async()=>{throw Error('fallo')};const a=await window.actualizarLineaPB({force:true});return {a,n:JSON.parse(localStorage.getItem('equipoData')).personas.length,estado:localStorage.getItem('appi_linea_estado')};});
 expect(r.a.ok).toBe(false);expect(r.n).toBe(1);expect(r.estado).toContain('No se pudo actualizar');
});

test('v933: dos actualizaciones reemplazan valores de ranking en el mismo día',async({page})=>{
 await abrirApp(page);
 const r=await page.evaluate(async()=>{
  window.APPI_AUTH={url:'https://mock.supabase.co',anonKey:'test'};APPIAuth.isEnabled=()=>true;APPIAuth.isLocallyAuthorized=()=>true;APPIAuth.userId=()=> 'ranking-prueba';APPIAuth.currentProfile=()=>({dip:'02-9999999',rol:'usuario'});APPIConexionPSA.set({center:'02',number:'9999999',password:'dummy',remember:true});localStorage.setItem('appsi_psa_files',JSON.stringify({linea:true,garantias:false,garantiasOrg:false}));
  let pb=2;window.psaConsultaEdge=async()=>({ok:true,periodo:window.appiPeriodoBA(),errores:[],idx:{},linea:{filas:[['DIP Nro : 02-9999999 Nombre y Apellido : TITULAR PRUEBA Categoría : L País : Argentina'],['','Nivel','Nombre','Cat.','Teléfono','Estado','PB Mes Actual','Alta'],['','1','[02-1000001] PERSONA PRUEBA','DJ','','C',pb,'']],par:[]}});
  await actualizarLineaPB({force:true});const primero=rankingEquipoTop('personal')[0].pnAct;pb=17;await actualizarLineaPB({force:true});return {primero,segundo:rankingEquipoTop('personal')[0].pnAct};
 });expect(r).toEqual({primero:2,segundo:17});
});


test('v934: el periodo leído en la planilla no es el de hoy',async({page})=>{
 await abrirApp(page);
 const r=await page.evaluate(()=>{const rows=[['DIP Nro : 02-9999999 Nombre y Apellido : TITULAR Categoría : L País : Argentina'],['Período \n Consultado : Noviembre-2026'],['','Nivel','Nombre','Cat.','Teléfono','Estado','PB Mes Actual','Alta'],['','1','[02-1000001] PERSONA PRUEBA','D','','C','3','']];const t=procesarExcel(rows);return {periodo:t.periodoInforme,mes:t.mesReporte,anio:t.anioReporte};});
 expect(r).toEqual({periodo:'2026-11',mes:10,anio:2026});
});

test('v934: importación histórica rechaza Línea de otro mes',async({page})=>{
 await abrirApp(page);
 const r=await page.evaluate(async()=>{const api=__APPI_HISTORICO__,filas=[['DIP Nro : 02-9999999 Nombre y Apellido : TITULAR Categoría : L País : Argentina'],['Período Consultado: Noviembre-2026'],['','Nivel','Nombre','Cat.','Teléfono','Estado','PB Mes Actual','Alta'],['','1','[02-1000001] PERSONA PRUEBA','D','','C','3','']];try{await api.importPSAResponse({periodo:'2026-10',linea:{filas,par:[{n:'PERSONA PRUEBA',pb:3}]},garantiasOrg:{filas:[]},ingresos:{filas:[]}},{period:'2026-10',deferCloud:true});return ''}catch(e){return e.message}});
 expect(r).toContain('2026-11, no a 2026-10');
});

test('v934: Histórico actualiza el mes actual primero aunque falten otros meses',async({page})=>{
 await abrirApp(page);
 const r=await page.evaluate(async()=>{
   const api=__APPI_HISTORICO__,H=api.state;const id=window.appiPeriodoBA();
   H.periods=[{id,year:Number(id.slice(0,4)),month:Number(id.slice(5))-1,people:[],incomes:[],summary:{}}];
   localStorage.removeItem('hist_psa_auto_'+id);window.psaTieneCredenciales=()=>true;
   const calls=[];window.psaSincronizarHistorico=async id=>{calls.push(id);throw Error('prueba')};
   await api.syncMissingPSAPeriods({user:true,deferCloud:true});return {calls,id};
 });
 expect(r.calls[0]).toBe(r.id);
});

test('v935: al abrir el ranking de un cierre anterior guardado se consulta nuevamente',async({page})=>{
 await abrirApp(page);
 await page.evaluate(()=>{
  const api=__APPI_HISTORICO__,H=api.state;window.__histCalls=[];H.simpleView='rankings';H.simplePeriod='2026-11';H.autoSyncing=false;H.autoBackfilling=false;H.archiveBackfilling=false;
  localStorage.removeItem('hist_psa_auto_2026-11');localStorage.removeItem('hist_psa_auto_error_2026-11');window.psaTieneCredenciales=()=>true;
  window.psaSincronizarHistorico=async id=>{window.__histCalls.push(id);throw Error('fallo simulado')};
  api.programarActualizacionRanking({id:'2026-11'});
 });
 await expect.poll(()=>page.evaluate(()=>window.__histCalls),{timeout:10000}).toEqual(['2026-11']);
 await expect.poll(()=>page.evaluate(()=>Number(localStorage.getItem('hist_psa_auto_error_2026-11'))),{timeout:5000}).toBeGreaterThan(0);
});

test('v935: refresco de cierre anterior reemplaza el ranking con los nuevos PB de PSA', async({page})=>{
 await abrirApp(page);
 const inicial=await importarConBonos(page,{periodoBonos:'Octubre-2026',volumen:null});
 await page.evaluate(({rows})=>{
   const api=__APPI_HISTORICO__,H=api.state;H.simpleView='rankings';H.simplePeriod='2026-10';H.autoSyncing=false;H.autoBackfilling=false;H.archiveBackfilling=false;
   localStorage.removeItem('hist_psa_auto_2026-10');localStorage.removeItem('hist_psa_auto_error_2026-10');window.psaTieneCredenciales=()=>true;
   rows[3][7]='48.37';
   window.psaSincronizarHistorico=async()=>({motor:'historico-directo-v879',periodo:'2026-10',errores:[],linea:{filas:rows,par:[]},garantiasOrg:{filas:[['Nombre','DIP','Presentadas','Vencidas','% Vencidas','Pendientes'],['LODEIRO','2-1100001','1','0','0','0']]},ingresos:{filas:[['Período Consultado Octubre - 2026'],['Total de 0 ingresos']]}});
   api.programarActualizacionRanking({id:'2026-10'});
 },{rows:lineaSinTitular()});
 expect(inicial.personal[0].pb).toBe(24.8);
 await expect.poll(()=>page.evaluate(()=>{const api=__APPI_HISTORICO__,p=api.state.periods.find(x=>x.id==='2026-10');return api.simpleRankingList(p,'personal')[0].value}),{timeout:12000}).toBe(48.37);
});
