# Textos del panel (i18next)

Todo texto que ve el usuario vive aquí, en `es-MX/<área>.ts`, y se consume con i18next (Principio V de la constitución).
Una regla de lint (`i18next/no-literal-string`) rechaza texto fijo en JSX y atributos de texto (`title`, `placeholder`,
`aria-label`, `etiqueta`, `titulo`, `descripcion`...).

## Cómo se usa

- **Componentes:** `const { t } = useTranslation(['viviendas', 'comun'])`; `t('pagina.titulo')` y `t('comun:acciones.cancelar')`.
  Las claves están tipadas: una clave inexistente no compila.
- **Fuera de un componente** (mapas de etiquetas, mensajes de Zod, avisos): `import { i18n } from '@/lib/i18n'` y
  `i18n.t('viviendas:validacion.calle')`, siempre **al usarse** y nunca al importar el módulo (i18next se inicia después).
- **Mapas de etiquetas del dominio** (`entities/*/labels.ts`): `createLabelMap` y `withLabel` de `@/lib/i18n/labels`.
  `labels.test.ts` verifica que cada clave exista.
- **Plurales:** `clave_one` / `clave_other` con `count`. **Interpolación:** `{{nombre}}`. Una frase, una clave:
  no se arman oraciones concatenando fragmentos traducidos.
- Fechas y números salen de `utils/dates` y `utils/format`, no de los recursos.
- Los límites `min` y `max` de largo y de número sin texto propio en el esquema salen de `comun:validacion`
  (`zod-limits.ts`); los estrictos y los de listas necesitan texto propio.
- De `comun:validacion` salen también, si el esquema no trae texto propio, los de un campo de número que llega
  vacío (`NaN`) o no es número, y los de uno con decimales donde va un entero. Un campo que convierte el vacío en
  `null` no pasa por ahí.

## Estilo de redacción

Español de México, registro formal (de **usted**): "Escriba", "Elija", "Revise", "su sesión". Profesional y claro, sin
coloquialismos ni giros de España (celular, no móvil; contraseña; correo electrónico).

- **Títulos:** el sustantivo del dominio, corto ("Excepciones", "Accesos", "Aperturas de pluma"). Sin metáforas
  ("bandeja", "tablero").
- **Descripciones:** qué se decide o se hace en esa pantalla.
- **Botones:** verbo + objeto ("Nueva vivienda", "Aprobar acceso", "Marcar como atendida").
- **Errores:** qué pasó y qué hacer; sin "¡Ups!" ni signos de exclamación.
- **Vocabulario:** vivienda, residente, guardia, caseta, carril, acceso, excepción, controlador, tablet, pluma
  (los mismos del documento de requerimientos).

## Regla de textos para el público

1. Sin palabras técnicas: servidor, API, publicar, red como internet, mocks, endpoint ni códigos de estado
   («Red», como el tipo de red de una caseta, sí).
2. Siempre de **usted**.
3. Un aviso no parece falla.
4. Lo que el panel todavía no conecta muestra datos de prueba con el matraz de laboratorio; un módulo de fase 2 apagado por su bandera dice «Próximamente»; nunca «no disponible».
5. Un estado vacío invita a empezar, con su botón si la persona puede actuar, y sin invitación si no puede.
6. «No se pudo cargar la información» solo para errores reales, con el texto de lo que pasó.

| Caso          | Cómo se ve                                                                                                                                                      |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Próximamente  | Módulo apagado por su bandera: `EstadoProximamente` (reloj, `role="status"`); datos de prueba: `MarcaDatosDePrueba` (matraz)                                    |
| Vacío         | `EstadoVacio` neutro                                                                                                                                            |
| No encontrado | Neutro, con `SearchX` y `role="status"`, sin «Reintentar»: `EstadoNoEncontrado`; en una ficha, `EstadoError` con `esFicha`; en un listado, un 404 es error real |
| Error real    | `EstadoError`: ícono de falla, `role="alert"` y «Reintentar» si se puede repetir la consulta                                                                    |

Un aviso nunca usa el tono `danger` ni `alert`, el ícono de falla, `role="alert"` ni «Reintentar».

`copy-rules.test.ts` busca en todos los textos de `es-MX` las palabras técnicas, «no disponible» y el tuteo. Una
excepción se anota en su lista `PERMITIDOS`, con el motivo. La prueba **no** ve el tono ni si un aviso parece falla:
eso se revisa a mano. Tampoco pasan por ella **los textos que llegan del API** (el `detail` o el `title` de un error,
los motivos de los catálogos): los revisa el API, que habla de «usted» desde su #73. Aun así, al mostrar uno nuevo
en el panel se lee a mano.
