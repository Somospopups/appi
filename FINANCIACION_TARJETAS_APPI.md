# Regla permanente de APPI · Financiación de tarjetas

Esta definición conserva como modelo aprobado la presentación estrenada en APPI v891.

## Cómo debe verse siempre

1. Las tarjetas se muestran como botones sólidos, del mismo tamaño, ordenados horizontalmente.
2. Cada botón conserva nombre centrado, sigla visible y color estable para reconocer la entidad.
3. La tarjeta seleccionada se distingue claramente con borde y fondo verde.
4. Debajo aparecen únicamente las cuotas que realmente ofrece la entidad elegida.
5. Nunca se completa una tarjeta con un plan genérico ni con cuotas supuestas.
6. Al seleccionar una tarjeta se muestra un recuadro legible con:
   - beneficio vigente;
   - cuotas exactas;
   - tarjetas admitidas;
   - canal necesario, por ejemplo MODO o Link de Pago;
   - fecha de inicio y vencimiento;
   - exclusiones o condiciones importantes.
7. Los descuentos y reintegros se informan, pero no se descuentan del total como si fueran una rebaja inmediata.
8. El presupuesto PDF debe repetir las cuotas, el beneficio, el canal, la vigencia y las condiciones de la tarjeta seleccionada.
9. La presentación debe conservar la adaptación a teléfono, computadora y modo oscuro.

## Cómo debe mantenerse actualizada

- Fuente principal: página oficial “Promociones vigentes” de Tienda PSA.
- Fuentes de control: PDF de legales y piezas oficiales de financiación publicadas por PSA.
- La programación propuesta revisa precios, catálogo y financiación cada tres horas; GitHub puede demorar o suspender ejecuciones y las fallas requieren seguimiento. No equivale a una garantía de disponibilidad.
- Los precios y la financiación se controlan por separado: un cambio de precio no implica necesariamente un cambio de cuotas.
- Cada edición oficial se identifica por su PDF y sus piezas de financiación.
- Una tabla nueva sólo puede publicarse cuando todas las entidades tengan cuotas, vigencia y condiciones comprobadas.
- Si PSA publica datos contradictorios, APPI no inventa cuotas: debe mostrar la diferencia de forma visible en la opción afectada y en el PDF, con fuentes, vigencia y pedido de confirmación antes de ofrecerla. Si no hay datos suficientes para saber qué se ofrece, no se deben completar con planes genéricos.
- La app compara `desde` y `hasta` contra la fecha argentina: antes del comienzo y después del vencimiento la entidad se oculta automáticamente, aunque el JSON aún conserve el registro para auditoría.
- Una selección guardada que ya venció debe volver a contado; nunca puede conservar cuotas de una entidad fuera de vigencia.
- Toda nueva publicación debe validar la pantalla de Presupuesto y la generación del PDF antes de llegar a los usuarios.

## Protección ante cambios de PSA

PSA suele publicar parte de la información dentro de imágenes y, en ocasiones, el PDF legal no repite todas las cuotas. Por ese motivo, una actualización completamente ciega podría ofrecer financiación incorrecta.

La política segura es:

1. detectar automáticamente cualquier cambio en el PDF o las imágenes;
2. intentar leer y validar la nueva edición;
3. no inventar datos faltantes y advertir explícitamente las discrepancias verificadas en pantalla y PDF;
4. dejar una alerta de revisión y solicitud de confirmación;
5. conservar el diseño aprobado y modificar solamente datos, fechas y condiciones;
6. publicar la nueva tabla después de superar las pruebas focalizadas.

## Referencia aprobada

- Diseño y comportamiento base: APPI v891.
- Datos vigentes: piezas oficiales PSA CyberWeek recibidas el 5 de noviembre de 2026.
- Credicoop/Cabal: 3, 6, 9, 12 y 18 cuotas del 5 al 11/11, sin reintegro.
- Vencimiento automático por entidad: APPI v914.
- La regla visual de esta página no debe eliminarse en futuras actualizaciones sin aprobación expresa del propietario de APPI.

## Fuentes confirmadas por el propietario · 2 de diciembre de 2026

El propietario confirmó que la página oficial «Promociones vigentes» y los
legales enlazados allí son las fuentes a utilizar para financiación. Las
piezas oficiales aportan cuotas y el PDF aporta condiciones; deben contrastarse.
La confirmación de las fuentes no resuelve automáticamente una contradicción:
no se deben inventar datos ni presentar una opción contradictoria como confirmada.

En la edición del 1 al 10 de diciembre de 2026, la pieza nacional de
Credicoop/Cabal muestra 3, 6, 9, 12, 15 y 18 cuotas, mientras que el PDF legal
menciona 3, 6, 9, 12 y 18. La cuota 15 debe mostrarse con una advertencia visible y requerir confirmación
oficial antes de ofrecerla, también en el PDF. Fuentes consultadas:
- https://tienda.psa.com.ar/promociones_vigentes
- https://tienda.psa.com.ar/media/wysiwyg/Resumidas-Nacionales-2_54.jpg
- https://contenidos.psa.com.ar/uploads/legales-financiacion-vigencia_1-12-2026-.pdf

## Imágenes oficiales para compartir · requisito pendiente

El propietario pidió descargar y ofrecer dentro de APPI las piezas oficiales
de promociones para compartir en redes, estados o con usuarios. Cada imagen
debe identificarse con su fuente y vigencia verificadas; no debe poder
compartirse como vigente si venció o si no se pudo verificar su vigencia.
Una falla de red o de actualización no debe renovar artificialmente su fecha.
Se debe ofrecer una alternativa de descarga cuando compartir archivos no esté
disponible, y contemplar dispositivos móviles y escritorio.

La página oficial consultada el 2 de diciembre de 2026 contiene imágenes
duplicadas y una pieza nacional del 24 al 30 de noviembre junto a las del 1 al
10 de diciembre; descargar todas sin auditar las fechas mostraría promociones
vencidas. La comprobación debe ser por pieza, no sólo por fecha de descarga.
