import { strict as assert } from 'node:assert';
import { extraerPerfilCuenta as parse } from '../supabase/functions/consulta-serial/perfil-parser.mjs';
let p=parse('<div><label>Categoría Comercial</label><strong>DISTRIBUIDOR JUNIOR</strong></div><div><label>Categoría Tributaria</label><span>MONOTRIBUTISTA</span></div><b>Sucursal</b>');
assert.equal(p.categoria,'DISTRIBUIDOR JUNIOR');assert.equal(p.tributaria,'MONOTRIBUTISTA');
p=parse('<p>Categor&#237;a Tributaria: Responsable Inscripta</p><p>Categor&iacute;a Comercial: LÍDER DE EQUIPO</p>');assert.equal(p.tributaria,'Responsable Inscripta');assert.equal(p.categoria,'LÍDER DE EQUIPO');
p=parse('<script>Categoría Comercial Distribuidor Junior Categoría Tributaria Monotributo</script><p>Categoría Comercial <b>Desconocida</b></p>');assert.equal(p.categoria,'');assert.equal(p.tributaria,'');
p=parse('<b>Categoría Comercial</b><span>Distribuidor Calificado</span><b>Categoría Tributaria</b><span>No Categorizado</span>');assert.equal(p.categoria,'Distribuidor Calificado');assert.equal(p.tributaria,'No Categorizado');
console.log('Parser de perfil: pruebas OK');
