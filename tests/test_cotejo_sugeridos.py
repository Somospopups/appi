import importlib.util
from pathlib import Path
import unittest

ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('cotejo', ROOT/'scripts/comparar-lista-sugeridos.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)

class CotejoTest(unittest.TestCase):
    def test_mismo_sku_y_distinto_nombre_no_se_mezclan(self):
        cat=[{'sku':'123','nombre':'FIPOR N 3 X 2 UNID','precio':10}, {'sku':'123','nombre':'FIPOR N 3 X 4 UNID','precio':20}]
        sug={m.builder.tokens(cat[0]['nombre']):{'publico':10}, m.builder.tokens(cat[1]['nombre']):{'publico':20}}
        filas=m.comparar(cat,sug)
        self.assertEqual([f['estado'] for f in filas],['coincide','coincide'])
        self.assertEqual([f['pdf'] for f in filas],[10,20])
    def test_no_verifica_sin_coincidencia_o_nombre_duplicado(self):
        cat=[{'nombre':'PRODUCTO A','precio':10},{'nombre':'PRODUCTO A','precio':10},{'nombre':'PRODUCTO B','precio':20}]
        sug={m.builder.tokens('PRODUCTO A'):{'publico':10}}
        self.assertEqual([f['estado'] for f in m.comparar(cat,sug)], ['sin_verificar']*3)

    def test_aplica_precios_por_nombre_y_no_por_sku_repetido(self):
        cat = {'productos': [{'sku':'123','nombre':f'PRODUCTO VARIANTE {i}','precio':1,'grupo':'Purificadores'} for i in range(100)]}
        sug = {m.builder.tokens(p['nombre']): {'publico':i+10} for i,p in enumerate(cat['productos'])}
        resultado = m.aplicar(cat,sug,set(),'2026-12-02')
        self.assertEqual(resultado['productos'][0]['precio'],10)
        self.assertEqual(resultado['productos'][1]['precio'],11)
        self.assertEqual(resultado['cotejo_pdf']['verificados'],100)
    def test_rechaza_cobertura_incompleta(self):
        cat = {'productos':[{'nombre':f'PRODUCTO {i}','precio':100,'grupo':'Purificadores'} for i in range(100)]}
        with self.assertRaisesRegex(ValueError,'Cobertura insuficiente'): m.aplicar(cat,{},set(),'2026-12-02')

if __name__=='__main__':unittest.main()
