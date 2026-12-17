# Datos de las pantallas maquetadas

Las pantallas del sistema interno se maquetaron antes de que el API publique sus rutas bajo `/empresa`. Mientras
tanto leen estos datos directamente y su sección lleva el matraz en el menú y en el título.

Cuando Pablo cierre las rutas de una sección:

1. Se agregan al contrato (`contracts/openapi.yaml` o el del API) y se regeneran los tipos.
2. La página pasa a pedirlos con `proposedApiClient` o `apiClient` en su `features/<sección>/api`.
3. Se quita `maqueta: true` de su entrada en `src/app/shell/navegacion.ts` y se borra su archivo de aquí.

Todos los nombres, RFC y cifras son inventados.
