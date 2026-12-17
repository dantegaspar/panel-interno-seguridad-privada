import { metaHelper, tableFeatures, type Cell } from '@tanstack/react-table'

/**
 * Prioridad de una columna (Principio VIII, divulgación progresiva).
 *
 * - `principal`: identidad de la entidad; nunca se oculta.
 * - `importante`: estado o dato que hace falta para decidir; nunca se oculta en tabla.
 * - `secundaria`: metadato útil; se pliega en anchos medios.
 * - `opcional`: contexto que ayuda pero no es inmediato; se pliega primero.
 * - `accion`: acciones directas de la fila; siempre alcanzables.
 */
export type NivelColumna = 'principal' | 'importante' | 'secundaria' | 'opcional' | 'accion'

export interface MetaColumna {
  /** Si no se indica: la primera columna es `principal`, `acciones` es `accion` y el resto `importante`. */
  nivel?: NivelColumna
  /** Marca la columna de estado: en la tarjeta móvil va junto a la identidad. Por defecto, la columna `estado`. */
  estado?: boolean
  /** Rótulo en tarjeta y detalle cuando el encabezado no es un texto simple. */
  etiqueta?: string
}

/** Solo el modelo base: el orden, los filtros y la paginación los resuelve el servidor. */
export const caracteristicasTabla = tableFeatures({ columnMeta: metaHelper<MetaColumna>() })

/*
 * Anchos del contenedor (no de la ventana: el menú lateral abierto le quita 17 rem al contenido):
 *   por debajo de 42 rem la lista se presenta como tarjetas;
 *   las columnas secundarias aparecen desde 52 rem y las opcionales desde 72 rem.
 * Los umbrales están escritos como clases `@[52rem]:` más abajo y en `listado-responsivo.tsx`.
 */

/** Clases completas a propósito: Tailwind solo genera lo que lee escrito tal cual. */
export const CLASES_CELDA_POR_NIVEL: Record<NivelColumna, string> = {
  principal: 'min-w-48',
  importante: '',
  secundaria: 'hidden @[52rem]:table-cell',
  opcional: 'hidden @[72rem]:table-cell',
  accion: 'text-right',
}

/** Un elemento del detalle se muestra solo cuando su columna está plegada en la tabla. */
export const CLASES_DETALLE_POR_NIVEL: Record<'secundaria' | 'opcional', string> = {
  secundaria: '@[52rem]:hidden',
  opcional: '@[72rem]:hidden',
}

export type CeldaTabla = Cell<any, any, any> // eslint-disable-line @typescript-eslint/no-explicit-any

function metaDeCelda(celda: CeldaTabla): MetaColumna {
  return (celda.column.columnDef.meta as MetaColumna | undefined) ?? {}
}

function nivelDeCelda(celda: CeldaTabla, indice: number, hayPrincipal: boolean): NivelColumna {
  const { nivel } = metaDeCelda(celda)
  if (nivel) return nivel
  if (celda.column.id === 'acciones') return 'accion'
  if (!hayPrincipal && indice === 0) return 'principal'
  return 'importante'
}

function esColumnaDeEstado(celda: CeldaTabla): boolean {
  const { estado } = metaDeCelda(celda)
  return estado ?? celda.column.id === 'estado'
}

export function etiquetaDeCelda(celda: CeldaTabla): string {
  const { etiqueta } = metaDeCelda(celda)
  if (etiqueta) return etiqueta
  const encabezado = celda.column.columnDef.header
  return typeof encabezado === 'string' ? encabezado : ''
}

/** Celdas de una fila agrupadas por lo que cada una aporta a la tarjeta y al detalle. */
export interface CeldasClasificadas {
  principal?: CeldaTabla
  estados: CeldaTabla[]
  importantes: CeldaTabla[]
  secundarias: CeldaTabla[]
  opcionales: CeldaTabla[]
  acciones: CeldaTabla[]
}

export function clasificarCeldas(celdas: CeldaTabla[]): CeldasClasificadas {
  const hayPrincipal = celdas.some((celda) => metaDeCelda(celda).nivel === 'principal')
  const resultado: CeldasClasificadas = {
    estados: [],
    importantes: [],
    secundarias: [],
    opcionales: [],
    acciones: [],
  }
  celdas.forEach((celda, indice) => {
    const nivel = nivelDeCelda(celda, indice, hayPrincipal)
    if (nivel === 'principal') resultado.principal ??= celda
    else if (nivel === 'accion') resultado.acciones.push(celda)
    else if (nivel === 'secundaria') resultado.secundarias.push(celda)
    else if (nivel === 'opcional') resultado.opcionales.push(celda)
    else if (esColumnaDeEstado(celda)) resultado.estados.push(celda)
    else resultado.importantes.push(celda)
  })
  return resultado
}

/** Nivel de cada columna hoja, en orden; aplica las mismas reglas por omisión que `nivelDeCelda`. */
export function calcularNiveles(columnas: { id: string; columnDef: { meta?: unknown } }[]): NivelColumna[] {
  const metaDe = (indice: number) => columnas[indice]?.columnDef.meta as MetaColumna | undefined
  const hayPrincipal = columnas.some((_, indice) => metaDe(indice)?.nivel === 'principal')
  return columnas.map((columna, indice) => {
    const nivel = metaDe(indice)?.nivel
    if (nivel) return nivel
    if (columna.id === 'acciones') return 'accion'
    return !hayPrincipal && indice === 0 ? 'principal' : 'importante'
  })
}
