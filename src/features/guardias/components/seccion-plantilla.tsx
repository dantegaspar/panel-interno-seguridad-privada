import { Search, X } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'

import { useOpcionesFraccionamientos } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import { useListaGuardiasEmpresa } from '@/entities/guardia-empresa/hooks/use-guardia-empresa'
import {
  ESTADOS_GUARDIA_EMPRESA,
  type EstadoGuardiaEmpresa,
  type FichaGuardiaEmpresa,
} from '@/entities/guardia-empresa/types'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  VALOR_SELECT_VACIO,
  valorDesdeSelect,
  valorParaSelect,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCard,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ChipEstado } from '@/components/patterns/chip-estado'
import {
  BarraProgreso,
  EstadoCargandoTabla,
  EstadoError,
  EstadoSinPermiso,
  EstadoVacio,
  type ColumnaEsqueleto,
} from '@/components/patterns/estados'
import { Lienzo, LienzoSeccion } from '@/components/patterns/lienzo'
import { calcularTotalPaginas, Paginacion } from '@/components/patterns/paginacion'

import { TONO_ESTADO_GUARDIA_EMPRESA } from '../utils/presentacion'
import { DetalleGuardiaPlantilla } from './detalle-guardia-plantilla'
import { DialogoAltaGuardia } from './dialogo-alta-guardia'
import { DialogoAsignarGuardia, type GuardiaParaAsignar } from './dialogo-asignar-guardia'

export interface FiltrosUrlPlantilla {
  estado?: EstadoGuardiaEmpresa
  fraccionamientoId?: string
  numeroEmpleado?: string
}

const COLUMNAS_ESQUELETO: ColumnaEsqueleto[] = [
  { forma: 'texto', nivel: 'principal' },
  { forma: 'texto', nivel: 'importante' },
  { forma: 'chip', nivel: 'importante' },
  { forma: 'texto', nivel: 'secundaria' },
  { forma: 'accion', nivel: 'accion' },
]

interface SeccionPlantillaProps {
  pagina: number
  filtros: FiltrosUrlPlantilla
  activa: boolean
  altaAbierta: boolean
  alCerrarAlta: () => void
  alCambiarFiltros: (cambios: Partial<FiltrosUrlPlantilla>) => void
  alLimpiarFiltros: () => void
  alCambiarPagina: (pagina: number) => void
  alCorregirPagina: (pagina: number) => void
}

/** Pestaña principal «Plantilla»: listado real con filtros, paginación, alta, ficha y asignaciones. */
export function SeccionPlantilla({
  pagina,
  filtros,
  activa,
  altaAbierta,
  alCerrarAlta,
  alCambiarFiltros,
  alLimpiarFiltros,
  alCambiarPagina,
  alCorregirPagina,
}: SeccionPlantillaProps) {
  const { t } = useTranslation('guardias')
  const [guardiaFichaId, setGuardiaFichaId] = useState<string | null>(null)
  const [guardiaPorAsignar, setGuardiaPorAsignar] = useState<GuardiaParaAsignar | null>(null)

  const consulta = useListaGuardiasEmpresa(
    {
      pagina,
      estado: filtros.estado,
      fraccionamientoId: filtros.fraccionamientoId,
      numeroEmpleado: filtros.numeroEmpleado,
    },
    { enabled: activa },
  )
  const opcionesFraccionamientos = useOpcionesFraccionamientos({ enabled: activa })

  const fraccionamientos = useMemo(() => opcionesFraccionamientos.data ?? [], [opcionesFraccionamientos.data])
  const nombresFraccionamientos = useMemo(() => {
    const mapa = new Map<string, string>()
    for (const fraccionamiento of fraccionamientos) {
      mapa.set(fraccionamiento.id, fraccionamiento.nombre)
    }
    return mapa
  }, [fraccionamientos])

  const hayFiltros = Boolean(filtros.estado || filtros.fraccionamientoId || filtros.numeroEmpleado)
  const totalPaginas =
    consulta.data && !consulta.isError && consulta.data.total > 0
      ? calcularTotalPaginas(consulta.data.total, consulta.data.porPagina)
      : null
  const paginaFueraDeRango =
    activa && totalPaginas !== null && !consulta.isPlaceholderData && pagina > totalPaginas

  useEffect(() => {
    if (!paginaFueraDeRango || totalPaginas === null) return
    alCorregirPagina(totalPaginas)
  }, [paginaFueraDeRango, totalPaginas, alCorregirPagina])

  function manejarAsignarDesdeAlta(guardia: FichaGuardiaEmpresa) {
    alCerrarAlta()
    setGuardiaPorAsignar({ id: guardia.id, nombre: guardia.nombre || t('plantilla.sinNombre') })
  }

  function renderContenido(): ReactNode {
    if (consulta.isPending) {
      return <EstadoCargandoTabla columnas={COLUMNAS_ESQUELETO} paginacion />
    }
    if (consulta.isError) {
      if (isPermissionDenied(consulta.error)) return <EstadoSinPermiso />
      return <EstadoError error={consulta.error} alReintentar={() => void consulta.refetch()} />
    }
    if (consulta.data.total === 0) {
      return (
        <EstadoVacio
          titulo={hayFiltros ? t('plantilla.vaciaFiltrosTitulo') : t('plantilla.vaciaTitulo')}
          descripcion={hayFiltros ? t('plantilla.vaciaFiltrosDescripcion') : t('plantilla.vaciaDescripcion')}
          accion={
            hayFiltros ? (
              <Button type="button" variant="secondary" onClick={alLimpiarFiltros}>
                {t('plantilla.filtros.limpiar')}
              </Button>
            ) : undefined
          }
        />
      )
    }
    if (paginaFueraDeRango || consulta.data.guardias.length === 0) {
      return <EstadoCargandoTabla columnas={COLUMNAS_ESQUELETO} paginacion />
    }

    const { guardias, porPagina, total } = consulta.data
    return (
      <div className="@container flex flex-col gap-4">
        <TableCard className="relative">
          {consulta.isFetching ? <BarraProgreso /> : null}
          <Table className="text-tabla">
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-36">{t('plantilla.columnas.numeroEmpleado')}</TableHead>
                <TableHead className="min-w-44">{t('plantilla.columnas.nombre')}</TableHead>
                <TableHead>{t('plantilla.columnas.estado')}</TableHead>
                <TableHead className="hidden @[48rem]:table-cell">
                  {t('plantilla.columnas.asignacionesVigentes')}
                </TableHead>
                <TableHead className="w-28 text-right">
                  <span className="sr-only">{t('plantilla.columnas.acciones')}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {guardias.map((guardia) => (
                <TableRow key={guardia.id}>
                  <TableCell className="cifras min-w-36 font-medium">{guardia.numeroEmpleado}</TableCell>
                  <TableCell className="min-w-44">{guardia.nombre || t('plantilla.sinNombre')}</TableCell>
                  <TableCell>
                    <ChipEstado tono={TONO_ESTADO_GUARDIA_EMPRESA[guardia.estado]}>
                      {t(`plantilla.estado.${guardia.estado}`)}
                    </ChipEstado>
                  </TableCell>
                  <TableCell className="cifras hidden @[48rem]:table-cell">
                    {guardia.asignacionesVigentes > 0
                      ? t('plantilla.asignacionesVigentes', { count: guardia.asignacionesVigentes })
                      : t('plantilla.sinAsignacionesVigentes')}
                  </TableCell>
                  <TableCell className="w-28 text-right">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      className="max-sm:min-h-12"
                      onClick={() => setGuardiaFichaId(guardia.id)}
                    >
                      {t('plantilla.verFicha')}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableCard>
        <Paginacion
          datos={{ pagina: consulta.data.pagina, porPagina, total }}
          alCambiarPagina={alCambiarPagina}
        />
      </div>
    )
  }

  return (
    <Lienzo>
      <Card className="p-4">
        <FiltrosPlantilla
          filtros={filtros}
          fraccionamientos={fraccionamientos}
          cargandoFraccionamientos={opcionesFraccionamientos.isPending}
          alCambiar={alCambiarFiltros}
          alLimpiar={alLimpiarFiltros}
        />
      </Card>

      <LienzoSeccion
        titulo={t('lista')}
        descripcion={consulta.data ? t('plantilla.resumen', { count: consulta.data.total }) : undefined}
      >
        {renderContenido()}
      </LienzoSeccion>

      <DialogoAltaGuardia
        abierto={altaAbierta}
        alCerrar={alCerrarAlta}
        alAsignarAhora={manejarAsignarDesdeAlta}
      />

      <DialogoAsignarGuardia
        guardia={guardiaPorAsignar}
        fraccionamientos={fraccionamientos}
        alCerrar={() => setGuardiaPorAsignar(null)}
      />

      <DetalleGuardiaPlantilla
        guardiaEmpresaId={guardiaFichaId}
        fraccionamientos={fraccionamientos}
        nombresFraccionamientos={nombresFraccionamientos}
        alCerrar={() => setGuardiaFichaId(null)}
      />
    </Lienzo>
  )
}

function FiltrosPlantilla({
  filtros,
  fraccionamientos,
  cargandoFraccionamientos,
  alCambiar,
  alLimpiar,
}: {
  filtros: FiltrosUrlPlantilla
  fraccionamientos: readonly { id: string; nombre: string }[]
  cargandoFraccionamientos: boolean
  alCambiar: (cambios: Partial<FiltrosUrlPlantilla>) => void
  alLimpiar: () => void
}) {
  const { t } = useTranslation('guardias')
  const [borrador, setBorrador] = useState<{ base: string | undefined; valor: string } | null>(null)
  const numeroInput =
    borrador && borrador.base === filtros.numeroEmpleado ? borrador.valor : (filtros.numeroEmpleado ?? '')

  useEffect(() => {
    const limpio = numeroInput.trim() || undefined
    if (limpio === filtros.numeroEmpleado) return
    const timer = window.setTimeout(() => {
      alCambiar({ numeroEmpleado: limpio })
    }, 300)
    return () => window.clearTimeout(timer)
  }, [numeroInput, filtros.numeroEmpleado, alCambiar])

  const hayFiltros = Boolean(filtros.estado || filtros.fraccionamientoId || filtros.numeroEmpleado)

  function enviarNumero(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    alCambiar({ numeroEmpleado: numeroInput.trim() || undefined })
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <form onSubmit={enviarNumero} className="flex flex-col gap-1.5">
          <Label htmlFor="filtro-guardia-numero">{t('plantilla.filtros.numeroEmpleado')}</Label>
          <div className="relative">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-texto-tenue"
            />
            <Input
              id="filtro-guardia-numero"
              type="search"
              maxLength={20}
              value={numeroInput}
              placeholder={t('plantilla.filtros.numeroEmpleadoPlaceholder')}
              onChange={(evento) => setBorrador({ base: filtros.numeroEmpleado, valor: evento.target.value })}
              className="pl-8"
            />
          </div>
        </form>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="filtro-guardia-estado">{t('plantilla.filtros.estado')}</Label>
          <Select
            value={valorParaSelect(filtros.estado ?? '')}
            onValueChange={(valor) =>
              alCambiar({
                estado: (valorDesdeSelect(valor) || undefined) as EstadoGuardiaEmpresa | undefined,
              })
            }
          >
            <SelectTrigger id="filtro-guardia-estado">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={VALOR_SELECT_VACIO}>{t('plantilla.filtros.todosLosEstados')}</SelectItem>
              {ESTADOS_GUARDIA_EMPRESA.map((estado) => (
                <SelectItem key={estado} value={estado}>
                  {t(`plantilla.estado.${estado}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="filtro-guardia-fraccionamiento">{t('plantilla.filtros.fraccionamiento')}</Label>
          <Select
            disabled={cargandoFraccionamientos}
            value={valorParaSelect(filtros.fraccionamientoId ?? '')}
            onValueChange={(valor) => alCambiar({ fraccionamientoId: valorDesdeSelect(valor) || undefined })}
          >
            <SelectTrigger id="filtro-guardia-fraccionamiento">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={VALOR_SELECT_VACIO}>
                {t('plantilla.filtros.todosLosFraccionamientos')}
              </SelectItem>
              {fraccionamientos.map((fraccionamiento) => (
                <SelectItem key={fraccionamiento.id} value={fraccionamiento.id}>
                  {fraccionamiento.nombre}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {hayFiltros ? (
        <div className="flex justify-end">
          <Button type="button" variant="ghost" size="sm" onClick={alLimpiar}>
            <X aria-hidden />
            {t('plantilla.filtros.limpiar')}
          </Button>
        </div>
      ) : null}
    </div>
  )
}
