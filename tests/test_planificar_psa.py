import importlib.util,unittest
from datetime import datetime
from zoneinfo import ZoneInfo
spec=importlib.util.spec_from_file_location('plan','scripts/planificar-verificacion-psa.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
def instante(d):return datetime.fromisoformat(d).replace(tzinfo=ZoneInfo('UTC'))
class Planificar(unittest.TestCase):
 def test_fecha_lejana_no_activa_reintento_innecesario(self):
  p={'bancos':[{'desde':'2026-12-01','hasta':'2026-12-19'}]};self.assertEqual(m.decidir(p,instante('2026-12-12T13:22:00')),(False,False))
 def test_horario_regular_cada_tres_horas(self):
  p={'bancos':[{'desde':'2026-12-01','hasta':'2026-12-19'}]};self.assertEqual(m.decidir(p,instante('2026-12-12T12:07:00')),(True,False))
 def test_en_vencimiento_o_dia_anterior_reintenta_cada_15(self):
  p={'bancos':[{'desde':'2026-12-01','hasta':'2026-12-19'}]};self.assertEqual(m.decidir(p,instante('2026-12-18T13:22:00')),(True,True))
 def test_fecha_argentina_rige(self):
  p={'bancos':[{'desde':'2026-12-01','hasta':'2026-12-19'}]};self.assertEqual(m.decidir(p,instante('2026-12-18T01:22:00')),(False,False))
 def test_sin_vigentes_o_datos_invalidos_reintenta(self):
  for p in ({},{'bancos':[{'desde':'2026-12-01','hasta':'2026-12-10'}]},{'bancos':[{'desde':'x','hasta':'x'}]}):self.assertEqual(m.decidir(p,instante('2026-12-12T13:22:00')),(True,True))
 def test_si_un_banco_vencio_y_no_tiene_reemplazo_seguir_intentando(self):
  p={'bancos':[{'id':'banco-a','desde':'2026-12-01','hasta':'2026-12-10'},{'id':'banco-b','desde':'2026-12-01','hasta':'2026-12-19'}]};self.assertEqual(m.decidir(p,instante('2026-12-12T13:22:00')),(True,True))
 def test_una_entidad_mas_cercana_dispara_la_revision(self):
  p={'bancos':[{'desde':'2026-12-01','hasta':'2026-12-19'},{'desde':'2026-12-01','hasta':'2026-12-13'}]};self.assertEqual(m.decidir(p,instante('2026-12-12T13:22:00')),(True,True))
if __name__=='__main__':unittest.main()
