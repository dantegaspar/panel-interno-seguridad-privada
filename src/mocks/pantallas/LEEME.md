# Datos de las pantallas maquetadas

Las pantallas del sistema interno se maquetaron antes de que el API publique sus rutas bajo `/empresa`. Mientras
tanto leen estos datos directamente y su sección lleva el matraz en el menú y en el título.

Cuando Pablo cierre las rutas de una sección:

1. Se agregan al contrato (`contracts/openapi.yaml` o el del API) y se regeneran los tipos.
2. La página pasa a pedirlos con `proposedApiClient` o `apiClient` en su `features/<sección>/api`.
3. Se quita `maqueta: true` de su entrada en `src/app/shell/navegacion.ts` y se borra su archivo de aquí.

Hoy siguen aquí casi todo Inicio, la plantilla de guardias, los cargos de cobranza y las aclaraciones de jornada. Cuando solo una
pestaña lee estos datos, el matraz va en la pestaña y en su título, no en el menú.

Todos los nombres, RFC y cifras son inventados.

## El tablero de Inicio (`tablero.ts`)

El tablero de operación de Inicio es una **propuesta nueva**: no está en los requisitos v0.6. Junta en una sola
pantalla lo que hoy está repartido en varias secciones, y por eso necesitaría rutas que todavía no existen en el API:

- El estado de cada fraccionamiento ahora: guardia en turno, controlador de pluma, tablet de caseta, cobranza y
  atenciones abiertas, en una sola consulta (por ejemplo `GET /empresa/tablero/fraccionamientos`).
- La cola de atención: los pendientes de todas las secciones con su severidad, su sección y desde cuándo.
- Los próximos 7 días: huecos de cobertura, cargos que vencen, certificados de equipo y plazos de aclaraciones.

De las cuatro cifras de arriba, **Equipo desconectado** ya sale del API (`GET /empresa/estado-equipo`, todas sus
páginas; solo para Dirección, Soporte y Técnico, que son quienes la pueden consultar). Las otras tres se calculan con
los datos de las otras secciones (`guardias.ts`, `jornada.ts`, `cobranza.ts`, `clientes.ts`) y del estado de los
fraccionamientos, y llevan el matraz en su etiqueta. Lo que haría falta en el API para cada una:

- **Casetas sin guardia** (y los turnos sin cobertura en 24 h): la asistencia y la cobertura existen, pero solo por
  fraccionamiento (`GET /empresa/asistencia` pide `fraccionamientoId` o `guardiaEmpresaId`, y la cobertura es
  `GET /empresa/fraccionamientos/{id}/cobertura`). Pedirlas una por fraccionamiento en cada carga del tablero gasta
  el límite de 120 consultas por minuto de la sesión. Haría falta una consulta de toda la empresa: las casetas activas
  cuyo turno programado de ahora no tiene turno real (tablas de turnos programados, turnos reales y casetas) y los
  huecos de cobertura de las próximas 24 h.
- **Guardias en turno** (con retardos y faltas de hoy): lo mismo, la asistencia de hoy de toda la empresa sin pedirla
  por fraccionamiento, o sus conteos (turnos reales abiertos, filas con retardo, faltas).
- **Cobranza vencida** (y clientes suspendidos): los cargos y pagos de la historia 15 de la spec 015 todavía no tienen
  ruta. Haría falta la suma de los cargos vencidos y el número de clientes suspendidos. Los suspendidos podrían salir de
  `GET /empresa/clientes`, pero la cifra no mezcla un dato real con uno de prueba.
