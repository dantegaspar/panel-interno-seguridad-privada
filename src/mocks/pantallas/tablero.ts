/**
 * Datos de prueba del tablero de operación (inicio). Es una foto del 17 de diciembre de 2026 a las 16:10, coherente
 * con el resto de `src/mocks/pantallas`. Los textos se arman en `src/lib/i18n/es-MX/inicio.ts`.
 */
import type { ClaveSeccion } from '@/entities/sesion/secciones'

/** El momento de la foto: lo de hoy se dice con hora; lo anterior, con fecha. */
export const CORTE = '2026-12-17T16:10:00-06:00'

export type EstadoCaseta = 'en-linea' | 'sin-latido' | 'por-instalar'
export type EstadoTablet = 'sincronizada' | 'sin-sincronizar' | 'por-instalar'
export type EstadoCobranza = 'al-corriente' | 'vencido' | 'suspendido'

/** Una fila del tablero: cómo está un fraccionamiento ahora mismo. */
export interface EstadoFraccionamiento {
  id: string
  nombre: string
  cliente: string
  /** Quién está en la caseta ahora; `null` si debería haber alguien y no hay. */
  guardiaEnTurno: string | null
  /** Sin contrato de guardias todavía (se está instalando): no cuenta como caseta sin guardia. */
  sinServicio: boolean
  proximoHueco: { fecha: string; horario: string } | null
  caseta: EstadoCaseta
  /** Minutos desde el último latido del controlador, cuando no llega. */
  minutosSinLatido?: number
  tablet: EstadoTablet
  cobranza: EstadoCobranza
  atencionesAbiertas: number
}

export const ESTADO_FRACCIONAMIENTOS: readonly EstadoFraccionamiento[] = [
  {
    id: 'fra-01',
    nombre: 'Bosques del Valle I',
    cliente: 'Administradora Bosques del Valle',
    guardiaEnTurno: 'José Luis Hernández',
    sinServicio: false,
    proximoHueco: null,
    caseta: 'en-linea',
    tablet: 'sincronizada',
    cobranza: 'al-corriente',
    atencionesAbiertas: 0,
  },
  {
    id: 'fra-02',
    nombre: 'Bosques del Valle II',
    cliente: 'Administradora Bosques del Valle',
    guardiaEnTurno: 'Marco Antonio Ruiz',
    sinServicio: false,
    proximoHueco: { fecha: '2026-12-18', horario: '19:00 – 07:00' },
    caseta: 'sin-latido',
    minutosSinLatido: 25,
    tablet: 'sin-sincronizar',
    cobranza: 'al-corriente',
    atencionesAbiertas: 0,
  },
  {
    id: 'fra-03',
    nombre: 'Lomas de San Ángel',
    cliente: 'Junta Vecinal Lomas de San Ángel',
    guardiaEnTurno: null,
    sinServicio: false,
    proximoHueco: null,
    caseta: 'en-linea',
    tablet: 'sincronizada',
    cobranza: 'al-corriente',
    atencionesAbiertas: 1,
  },
  {
    id: 'fra-04',
    nombre: 'Altavista Residencial',
    cliente: 'Gestión Residencial Altavista',
    guardiaEnTurno: 'Óscar Treviño',
    sinServicio: false,
    proximoHueco: { fecha: '2026-12-18', horario: '07:00 – 19:00' },
    caseta: 'en-linea',
    tablet: 'sincronizada',
    cobranza: 'suspendido',
    atencionesAbiertas: 0,
  },
  {
    id: 'fra-05',
    nombre: 'Hacienda Los Olivos',
    cliente: 'Comunidad Hacienda Los Olivos',
    guardiaEnTurno: null,
    sinServicio: true,
    proximoHueco: null,
    caseta: 'por-instalar',
    tablet: 'por-instalar',
    cobranza: 'al-corriente',
    atencionesAbiertas: 0,
  },
  {
    id: 'fra-06',
    nombre: 'Cumbres Elite',
    cliente: 'Grupo Administrador Cumbres',
    guardiaEnTurno: 'Claudia Benavides',
    sinServicio: false,
    proximoHueco: null,
    caseta: 'en-linea',
    tablet: 'sincronizada',
    cobranza: 'al-corriente',
    atencionesAbiertas: 2,
  },
]

export type Severidad = 'alta' | 'media' | 'baja'
export type TipoAtencion =
  'sinGuardia' | 'sinLatido' | 'hueco' | 'vencido' | 'retiro' | 'aclaracion' | 'atencion'

/** Algo que alguien tiene que resolver: qué, dónde, desde cuándo y quién. */
export interface ElementoCola {
  id: string
  tipo: TipoAtencion
  severidad: Severidad
  /** Dónde pasa: fraccionamiento o cliente. */
  donde: string
  /** Hora en que empezó (ISO, hora de Monterrey). */
  desde: string
  /** Lo que el texto de i18n necesita: guardia, horario, monto, cuántos… */
  datos: Readonly<Record<string, string | number>>
}

export const COLA_ATENCION: readonly ElementoCola[] = [
  {
    id: 'col-01',
    tipo: 'sinGuardia',
    severidad: 'alta',
    donde: 'Lomas de San Ángel',
    desde: '2026-12-17T15:00:00-06:00',
    datos: { horario: '15:00 – 23:00' },
  },
  {
    id: 'col-02',
    tipo: 'sinLatido',
    severidad: 'alta',
    donde: 'Bosques del Valle II',
    desde: '2026-12-17T15:45:00-06:00',
    datos: { minutos: 25 },
  },
  {
    id: 'col-03',
    tipo: 'hueco',
    severidad: 'media',
    donde: 'Altavista Residencial · Caseta norte',
    desde: '2026-12-17T09:30:00-06:00',
    datos: { fecha: '2026-12-18', horario: '07:00 – 19:00' },
  },
  {
    id: 'col-04',
    tipo: 'hueco',
    severidad: 'media',
    donde: 'Bosques del Valle II · Caseta principal',
    desde: '2026-12-17T11:10:00-06:00',
    datos: { fecha: '2026-12-18', horario: '19:00 – 07:00' },
  },
  {
    id: 'col-05',
    tipo: 'vencido',
    severidad: 'media',
    donde: 'Gestión Residencial Altavista',
    desde: '2026-10-10T00:00:00-06:00',
    datos: { cargos: 3, monto: 31_200 },
  },
  {
    id: 'col-06',
    tipo: 'retiro',
    severidad: 'media',
    donde: 'Altavista Residencial',
    desde: '2026-12-16T18:20:00-06:00',
    datos: { guardia: 'Héctor Montemayor', motivo: 'ausencias' },
  },
  {
    id: 'col-07',
    tipo: 'aclaracion',
    severidad: 'baja',
    donde: 'Bosques del Valle II',
    desde: '2026-12-16T08:05:00-06:00',
    datos: { guardia: 'Marco Antonio Ruiz', fecha: '2026-12-15' },
  },
  {
    id: 'col-08',
    tipo: 'atencion',
    severidad: 'baja',
    donde: 'Cumbres Elite',
    desde: '2026-12-17T10:40:00-06:00',
    datos: { count: 2 },
  },
]

export type TipoProximo = 'hueco' | 'cargo' | 'certificado' | 'aclaracion'

/** Lo que vence o hace falta en los próximos 7 días. */
export interface ElementoProximo {
  id: string
  tipo: TipoProximo
  fecha: string
  donde: string
  datos: Readonly<Record<string, string | number>>
}

export const PROXIMOS_7_DIAS: readonly ElementoProximo[] = [
  {
    id: 'pro-01',
    tipo: 'hueco',
    fecha: '2026-12-18',
    donde: 'Altavista Residencial · Caseta norte',
    datos: { horario: '07:00 – 19:00' },
  },
  {
    id: 'pro-02',
    tipo: 'hueco',
    fecha: '2026-12-18',
    donde: 'Bosques del Valle II · Caseta principal',
    datos: { horario: '19:00 – 07:00' },
  },
  {
    id: 'pro-03',
    tipo: 'aclaracion',
    fecha: '2026-12-19',
    donde: 'Cumbres Elite',
    datos: { guardia: 'Daniela Cázares' },
  },
  {
    id: 'pro-04',
    tipo: 'cargo',
    fecha: '2026-12-20',
    donde: 'Grupo Administrador Cumbres',
    datos: { monto: 12_400 },
  },
  {
    id: 'pro-05',
    tipo: 'cargo',
    fecha: '2026-12-20',
    donde: 'Junta Vecinal Lomas de San Ángel',
    datos: { monto: 4_850 },
  },
  {
    id: 'pro-06',
    tipo: 'certificado',
    fecha: '2026-12-22',
    donde: 'Cumbres Elite',
    datos: { equipo: 'controlador IG-Pluma C2' },
  },
]

/** La sección donde se resuelve cada cosa: decide quién la ve y a dónde lleva su botón. */
export const SECCION_POR_TIPO: Record<TipoAtencion | TipoProximo, ClaveSeccion> = {
  sinGuardia: 'guardias',
  sinLatido: 'inventario',
  hueco: 'guardias',
  vencido: 'cobranza',
  retiro: 'guardias',
  aclaracion: 'jornada',
  atencion: 'soporte',
  cargo: 'cobranza',
  certificado: 'inventario',
}
