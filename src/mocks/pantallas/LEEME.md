# Datos de las pantallas maquetadas

Las pantallas del sistema interno se maquetaron antes de que el API publique sus rutas bajo `/empresa`. Mientras
tanto leen estos datos directamente y su sección lleva el matraz en el menú y en el título.

Cuando Pablo cierre las rutas de una sección:

1. Se agregan al contrato (`contracts/openapi.yaml` o el del API) y se regeneran los tipos.
2. La página pasa a pedirlos con `proposedApiClient` o `apiClient` en su `features/<sección>/api`.
3. Se quita `maqueta: true` de su entrada en `src/app/shell/navegacion.ts` y se borra su archivo de aquí.

Hoy siguen aquí Inicio, la plantilla de guardias, los cargos de cobranza y las aclaraciones de jornada. Cuando solo una
pestaña lee estos datos, el matraz va en la pestaña y en su título, no en el menú.

Todos los nombres, RFC y cifras son inventados.

## El tablero de Inicio (`tablero.ts`)

El tablero de operación de Inicio es una **propuesta nueva**: no está en los requisitos v0.6. Junta en una sola
pantalla lo que hoy está repartido en varias secciones, y por eso necesitaría rutas que todavía no existen en el API:

- El estado de cada fraccionamiento ahora: guardia en turno, controlador de pluma, tablet de caseta, cobranza y
  atenciones abiertas, en una sola consulta (por ejemplo `GET /empresa/tablero/fraccionamientos`).
- La cola de atención: los pendientes de todas las secciones con su severidad, su sección y desde cuándo.
- Los próximos 7 días: huecos de cobertura, cargos que vencen, certificados de equipo y plazos de aclaraciones.

Las cuatro cifras de arriba se calculan con los datos de las otras secciones (`guardias.ts`, `jornada.ts`,
`cobranza.ts`, `clientes.ts`) y del estado de los fraccionamientos.
