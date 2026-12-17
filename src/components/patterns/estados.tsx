import { Clock, Inbox, Lock, RefreshCw, SearchX, ServerCrash } from 'lucide-react'
import type { ReactNode } from 'react'

import { getErrorMessage, isNotFound } from '@/lib/api/errors'
import { useTranslation } from '@/lib/i18n'
import { cn } from '@/utils/cn'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/misc'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

import { SeccionFormulario } from './formulario'
import { CLASES_CELDA_POR_NIVEL, type NivelColumna } from './tabla-datos-columnas'

/**
 * Los cinco estados que toda pantalla debe mostrar (Principio II):
 * cargando, vacío, error, sin permiso y con datos. Estos son los cuatro sin datos, más dos avisos que no son
 * fallas: «Próximamente», para un módulo apagado por su bandera, y «No se encontró».
 */

interface EstadoBaseProps {
  titulo: ReactNode
  descripcion?: ReactNode
  accion?: ReactNode
  icono?: ReactNode
  className?: string
}

function EstadoBase({
  titulo,
  descripcion,
  accion,
  icono,
  tono = 'neutro',
  className,
}: EstadoBaseProps & { tono?: 'neutro' | 'info' }) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-borde px-6 py-14 text-center',
        className,
      )}
    >
      <span
        className={cn(
          'flex size-10 items-center justify-center rounded-full [&>svg]:size-5',
          tono === 'info' ? 'bg-info-suave text-info-texto' : 'bg-fondo text-texto-tenue',
        )}
      >
        {icono}
      </span>
      <div className="flex flex-col gap-1">
        <p className="font-medium">{titulo}</p>
        {descripcion ? <p className="max-w-md text-sm text-texto-suave">{descripcion}</p> : null}
      </div>
      {accion}
    </div>
  )
}

export function EstadoVacio(props: Omit<EstadoBaseProps, 'icono'>) {
  return <EstadoBase icono={<Inbox aria-hidden />} {...props} />
}

export function EstadoSinPermiso({ titulo, descripcion, ...resto }: Partial<EstadoBaseProps>) {
  const { t } = useTranslation('patrones')
  return (
    <EstadoBase
      icono={<Lock aria-hidden />}
      titulo={titulo ?? t('estados.sinPermiso.titulo')}
      descripcion={descripcion ?? t('estados.sinPermiso.descripcion')}
      {...resto}
    />
  )
}

/** Un módulo apagado por su bandera, con lo que hará. No ofrece reintentar: daría lo mismo. */
export function EstadoProximamente({
  descripcion,
  className,
}: {
  descripcion: ReactNode
  className?: string
}) {
  const { t } = useTranslation('patrones')
  return (
    <div role="status" className={className}>
      <EstadoBase
        tono="info"
        icono={<Clock aria-hidden />}
        titulo={t('estados.proximamente.etiqueta')}
        descripcion={descripcion}
      />
    </div>
  )
}

/** Un registro o una página que no existe: ícono de lupa, role="status", sin «Reintentar». */
export function EstadoNoEncontrado({
  titulo,
  descripcion,
  className,
}: {
  titulo?: ReactNode
  descripcion?: ReactNode
  className?: string
}) {
  const { t } = useTranslation('patrones')
  return (
    <div role="status" className={className}>
      <EstadoBase
        icono={<SearchX aria-hidden />}
        titulo={titulo ?? t('estados.noEncontrado.titulo')}
        descripcion={descripcion ?? t('estados.noEncontrado.descripcion')}
      />
    </div>
  )
}

/**
 * Solo una falla real parece falla. En una ficha, un registro que ya no existe se muestra como «No se
 * encontró»: sustituye a `titulo` y `descripcion`, y no ofrece reintentar.
 */
export function EstadoError({
  error,
  esFicha,
  titulo,
  descripcion,
  alReintentar,
  className,
}: {
  /** El error de la consulta, para elegir el estado y su texto. */
  error: unknown
  /** La consulta pide un solo registro por su id: un 404 `no-encontrado` es aviso. En un listado, un 404 es falla. */
  esFicha?: boolean
  titulo?: ReactNode
  descripcion?: ReactNode
  alReintentar?: () => void
  className?: string
}) {
  const { t } = useTranslation(['patrones', 'comun'])
  if (esFicha && isNotFound(error)) return <EstadoNoEncontrado className={className} />
  return (
    <div role="alert" className={className}>
      <EstadoBase
        icono={<ServerCrash aria-hidden />}
        titulo={titulo ?? t('estados.error.titulo')}
        descripcion={descripcion ?? describirFalla(error, t('estados.error.descripcion'))}
        accion={
          alReintentar ? (
            <Button variant="secondary" size="sm" onClick={alReintentar}>
              <RefreshCw aria-hidden /> {t('comun:acciones.reintentar')}
            </Button>
          ) : null
        }
      />
    </div>
  )
}

/**
 * Fuera de una ficha (un listado, una configuración, una ruta), «puede que alguien lo haya dado de baja» no
 * explica un 404: se dice el texto del recuadro.
 */
function describirFalla(error: unknown, generico: string) {
  return isNotFound(error) ? generico : getErrorMessage(error, generico)
}

/** Paso entre filas o tarjetas consecutivas para que el brillo las recorra como una onda. */
const PASO_ONDA_MS = 70

/** Anchos distintos por fila para que el esqueleto parezca texto y no barras uniformes. */
const ANCHOS = ['w-3/4', 'w-1/2', 'w-2/3', 'w-5/6', 'w-3/5']
const ancho = (indice: number) => ANCHOS[indice % ANCHOS.length]

/** Lo que va en cada columna, para que el esqueleto tenga la silueta de la celda real. */
export type FormaCelda = 'identidad' | 'texto' | 'chip' | 'cifra' | 'accion'

export interface ColumnaEsqueleto {
  forma: FormaCelda
  /** Mismo nivel que la columna real: se pliega en los mismos anchos de contenedor. */
  nivel: NivelColumna
}

const COLUMNAS_POR_OMISION: ColumnaEsqueleto[] = [
  { forma: 'identidad', nivel: 'principal' },
  { forma: 'texto', nivel: 'importante' },
  { forma: 'texto', nivel: 'secundaria' },
  { forma: 'cifra', nivel: 'opcional' },
  { forma: 'chip', nivel: 'importante' },
]

interface EstadoCargandoTablaProps {
  filas?: number
  /** Número de columnas (formas por omisión) o la descripción de cada una, tomada de las columnas reales. */
  columnas?: number | ColumnaEsqueleto[]
  /** Dibuja la fila de paginación que acompaña al listado. */
  paginacion?: boolean
}

/**
 * Esqueletos compuestos con los mismos componentes que el contenido real (`Table`, `Card`,
 * `SeccionFormulario`): comparten bordes, paddings y rejilla, así nada se mueve cuando llegan los datos.
 */
export function EstadoCargandoTabla({
  filas = 8,
  columnas = 5,
  paginacion = false,
}: EstadoCargandoTablaProps) {
  const { t } = useTranslation('patrones')
  const definicion =
    typeof columnas === 'number'
      ? Array.from(
          { length: columnas },
          (_, i) => COLUMNAS_POR_OMISION[Math.min(i, COLUMNAS_POR_OMISION.length - 1)]!,
        )
      : columnas
  const hayAccion = definicion.some((columna) => columna.forma === 'accion')
  return (
    <div
      className="@container flex flex-col gap-3"
      aria-busy="true"
      aria-live="polite"
      aria-label={t('estados.cargando')}
    >
      <div className="hidden overflow-hidden rounded-xl border border-borde bg-superficie shadow-sutil @[42rem]:block">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {definicion.map((columna, indice) => (
                <TableHead key={indice} className={CLASES_CELDA_POR_NIVEL[columna.nivel]}>
                  {columna.forma === 'accion' ? null : (
                    <Skeleton className={cn('h-3', columna.forma === 'identidad' ? 'w-24' : 'w-16')} />
                  )}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: filas }).map((_, fila) => (
              <TableRow key={fila}>
                {definicion.map((columna, indice) => (
                  <TableCell
                    key={indice}
                    className={cn(
                      CLASES_CELDA_POR_NIVEL[columna.nivel],
                      columna.forma === 'identidad' && 'w-[26%]',
                    )}
                  >
                    <CeldaEsqueleto forma={columna.forma} fila={fila} columna={indice} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="flex flex-col gap-2 @[42rem]:hidden">
        {Array.from({ length: Math.min(filas, 4) }).map((_, indice) => (
          <TarjetaFilaEsqueleto key={indice} retraso={indice * PASO_ONDA_MS} conAccion={hayAccion} />
        ))}
      </div>
      {paginacion ? (
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-24" />
          <div className="flex items-center gap-1">
            <Skeleton className="size-8 max-sm:size-10" />
            <Skeleton className="mx-2 h-4 w-10" />
            <Skeleton className="size-8 max-sm:size-10" />
          </div>
        </div>
      ) : null}
    </div>
  )
}

/** Silueta de cada celda: identidad en dos líneas, chip redondeado, cifra corta, botón o texto. */
function CeldaEsqueleto({ forma, fila, columna }: { forma: FormaCelda; fila: number; columna: number }) {
  const retraso = fila * PASO_ONDA_MS
  if (forma === 'identidad') {
    return (
      <div className="flex flex-col gap-2">
        <Skeleton delay={retraso} className={cn('h-4', ancho(fila))} />
        <Skeleton delay={retraso} className="h-3 w-2/5" />
      </div>
    )
  }
  if (forma === 'chip') return <Skeleton delay={retraso} className="h-6 w-24 rounded-full" />
  if (forma === 'cifra') return <Skeleton delay={retraso} className="h-4 w-12" />
  if (forma === 'accion') return <Skeleton delay={retraso} className="ml-auto h-8 w-24" />
  return <Skeleton delay={retraso} className={cn('h-4', ancho(fila + columna))} />
}

/** Misma anatomía que `TarjetaFila`: identidad y chip, dos datos, y la fila de "Ver detalles". */
function TarjetaFilaEsqueleto({ retraso, conAccion }: { retraso: number; conAccion: boolean }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-borde bg-superficie p-3 shadow-sutil">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <Skeleton delay={retraso} className="h-4 w-3/5" />
          <Skeleton delay={retraso} className="h-3 w-2/5" />
        </div>
        <Skeleton delay={retraso} className="h-6 w-20 shrink-0 rounded-full" />
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-2">
        {[0, 1].map((dato) => (
          <div key={dato} className="flex flex-col gap-1.5">
            <Skeleton delay={retraso} className="h-3 w-1/2" />
            <Skeleton delay={retraso} className="h-4 w-4/5" />
          </div>
        ))}
      </div>
      {conAccion ? (
        <div className="flex justify-end gap-2">
          <Skeleton delay={retraso} className="h-10 w-24" />
          <Skeleton delay={retraso} className="h-10 w-24" />
        </div>
      ) : null}
      <div className="border-t border-borde pt-2">
        <Skeleton delay={retraso} className="my-3 h-4 w-24" />
      </div>
    </div>
  )
}

/** Lista corta (resumen, paneles): título, línea secundaria y, a la derecha, un chip o una cifra. */
export function EstadoCargandoLista({
  filas = 3,
  derecha = 'chip',
}: {
  filas?: number
  derecha?: 'chip' | 'cifra'
}) {
  const { t } = useTranslation('patrones')
  return (
    <ul className="divide-y divide-borde" aria-busy="true" aria-label={t('estados.cargando')}>
      {Array.from({ length: filas }).map((_, indice) => (
        <li key={indice} className="flex items-center justify-between gap-3 py-3">
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton delay={indice * PASO_ONDA_MS} className={cn('h-4', ancho(indice))} />
            <Skeleton delay={indice * PASO_ONDA_MS} className="h-3 w-2/5" />
          </div>
          {derecha === 'chip' ? (
            <Skeleton delay={indice * PASO_ONDA_MS} className="h-6 w-16 rounded-full" />
          ) : (
            <div className="flex items-center gap-3">
              <Skeleton delay={indice * PASO_ONDA_MS} className="h-4 w-10" />
              <Skeleton delay={indice * PASO_ONDA_MS} className="size-4" />
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}

/** Pares término–valor como `ListaDefiniciones` (rejilla de dos columnas). */
export function EstadoCargandoDefiniciones({
  elementos = 4,
  retraso = 0,
}: {
  elementos?: number
  retraso?: number
}) {
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      {Array.from({ length: elementos }).map((_, indice) => (
        <div key={indice} className="flex flex-col gap-1.5">
          <Skeleton delay={retraso} className="h-3 w-20" />
          <Skeleton delay={retraso} className={cn('h-4', ancho(indice))} />
        </div>
      ))}
    </dl>
  )
}

/**
 * Panel de detalle (residente, guardia): chip de estado, avatar con título y descripción, definiciones,
 * una lista de elementos con ícono y acción, y el botón de acción al final.
 */
export function EstadoCargandoDetalle() {
  const { t } = useTranslation('patrones')
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label={t('estados.cargando')}>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-6 w-20 rounded-full" />
        <div className="mt-1 flex items-center gap-3">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-5 w-56" />
            <Skeleton className="h-4 w-44" />
          </div>
        </div>
      </div>
      <EstadoCargandoDefiniciones elementos={6} retraso={PASO_ONDA_MS} />
      <div className="flex flex-col gap-3">
        <Skeleton delay={PASO_ONDA_MS * 2} className="h-4 w-32" />
        <ul className="divide-y divide-borde rounded-xl border border-borde">
          {[0, 1, 2].map((indice) => (
            <li key={indice} className="flex items-center gap-3 p-3">
              <Skeleton delay={PASO_ONDA_MS * 2 + indice * 40} className="size-10 shrink-0 rounded-lg" />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Skeleton delay={PASO_ONDA_MS * 2 + indice * 40} className={cn('h-4', ancho(indice))} />
                <Skeleton delay={PASO_ONDA_MS * 2 + indice * 40} className="h-3 w-5/6" />
              </div>
              <Skeleton delay={PASO_ONDA_MS * 2 + indice * 40} className="size-8 shrink-0" />
            </li>
          ))}
        </ul>
      </div>
      <Skeleton delay={PASO_ONDA_MS * 3} className="h-9 w-36" />
    </div>
  )
}

/** Formulario largo: las mismas secciones de `SeccionFormulario`; `campos` dice cuántos controles lleva cada una. */
export function EstadoCargandoFormulario({ campos = [2, 2, 2] }: { campos?: number[] }) {
  const { t } = useTranslation('patrones')
  return (
    <div
      className="rounded-xl border border-borde bg-superficie p-6 shadow-sutil"
      aria-busy="true"
      aria-label={t('estados.cargando')}
    >
      {campos.map((cantidad, indice) => (
        <SeccionFormulario
          key={indice}
          titulo={<Skeleton delay={indice * PASO_ONDA_MS} className="h-4 w-32" />}
          descripcion={
            <span className="flex flex-col gap-1.5">
              <Skeleton delay={indice * PASO_ONDA_MS} className="h-3 w-full" />
              <Skeleton delay={indice * PASO_ONDA_MS} className="h-3 w-3/4" />
            </span>
          }
        >
          {Array.from({ length: cantidad }).map((_, campo) => (
            <div key={campo} className="flex flex-col gap-1.5">
              <Skeleton delay={indice * PASO_ONDA_MS} className="h-3.5 w-28" />
              <Skeleton delay={indice * PASO_ONDA_MS} className="h-9 w-full" />
              <Skeleton delay={indice * PASO_ONDA_MS} className="h-3 w-24" />
            </div>
          ))}
        </SeccionFormulario>
      ))}
    </div>
  )
}

/**
 * Barra fina de progreso indeterminado en el borde superior de un contenido ya visible que se está
 * actualizando (cambiar un filtro, pasar de página): indica que hay trabajo en curso sin ocultar lo que hay.
 */
export function BarraProgreso({ className }: { className?: string }) {
  const { t } = useTranslation('patrones')
  return (
    <div
      role="progressbar"
      aria-label={t('estados.cargando')}
      className={cn(
        'animate-capa-entra pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden',
        className,
      )}
    >
      <span className="barra-progreso block h-full w-1/4 rounded-full bg-marca" />
    </div>
  )
}

interface EstadoCargandoTarjetasProps {
  cantidad?: number
  /** Rejilla del listado real (por ejemplo `md:grid-cols-2 xl:grid-cols-3`). */
  className?: string
  /** `definiciones`: pares término–valor, insignias y botón. `tabla`: una tabla corta dentro de la tarjeta. */
  contenido?: 'definiciones' | 'tabla'
}

/** Tarjetas con `Card` real: título y subtítulo, chip a la derecha y el cuerpo que corresponda. */
export function EstadoCargandoTarjetas({
  cantidad = 3,
  className,
  contenido = 'definiciones',
}: EstadoCargandoTarjetasProps) {
  const { t } = useTranslation('patrones')
  return (
    <div
      className={cn('grid gap-4', className ?? 'md:grid-cols-2 xl:grid-cols-3')}
      aria-busy="true"
      aria-label={t('estados.cargando')}
    >
      {Array.from({ length: cantidad }).map((_, indice) => {
        const retraso = indice * PASO_ONDA_MS
        return (
          <Card key={indice}>
            <CardHeader className="flex-row items-start justify-between gap-2 space-y-0">
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Skeleton delay={retraso} className="h-4 w-36" />
                <Skeleton delay={retraso} className="h-3.5 w-28" />
              </div>
              <Skeleton delay={retraso} className="h-6 w-20 shrink-0 rounded-full" />
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {contenido === 'definiciones' ? (
                <>
                  <EstadoCargandoDefiniciones elementos={4} retraso={retraso} />
                  <div className="flex flex-wrap gap-1.5">
                    {[0, 1, 2].map((insignia) => (
                      <Skeleton key={insignia} delay={retraso} className="h-6 w-24 rounded-full" />
                    ))}
                  </div>
                </>
              ) : (
                <div className="overflow-hidden rounded-lg border border-borde">
                  <div className="flex gap-6 border-b border-borde bg-fondo/60 px-4 py-3">
                    <Skeleton delay={retraso} className="h-3 w-20" />
                    <Skeleton delay={retraso} className="h-3 w-16" />
                    <Skeleton delay={retraso} className="h-3 w-14" />
                  </div>
                  {[0, 1].map((fila) => (
                    <div
                      key={fila}
                      className="flex items-center gap-6 border-b border-borde px-4 py-3.5 last:border-0"
                    >
                      <Skeleton delay={retraso} className="h-4 w-32" />
                      <Skeleton delay={retraso} className="h-4 w-16" />
                      <Skeleton delay={retraso} className="h-6 w-20 rounded-full" />
                    </div>
                  ))}
                </div>
              )}
              <Skeleton delay={retraso} className="h-8 w-40" />
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
