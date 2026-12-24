import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'

import { useOpcionesFraccionamientos } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import { useListaRetirosGuardia } from '@/entities/guardia-empresa/hooks/use-guardia-empresa'
import { useSesion } from '@/entities/sesion/hooks/use-sesion'
import { puedeVerSeccion } from '@/entities/sesion/secciones'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { GUARDIAS, type EstadoGuardia, type GuardiaMaqueta } from '@/mocks/pantallas/guardias'
import { formatDateTime } from '@/utils/format'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCard,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ChipEstado, type TonoEstado } from '@/components/patterns/chip-estado'
import { IconoDatosDePrueba, MarcaDatosDePrueba } from '@/components/patterns/datos-de-prueba'
import { EncabezadoPagina } from '@/components/patterns/encabezado-pagina'
import {
  BarraProgreso,
  EstadoCargandoTabla,
  EstadoError,
  EstadoSinPermiso,
  EstadoVacio,
  type ColumnaEsqueleto,
} from '@/components/patterns/estados'
import { Lienzo, LienzoSeccion } from '@/components/patterns/lienzo'
import { CeldaDoble, ListadoMaqueta, type ColumnaMaqueta } from '@/components/patterns/listado-maqueta'
import { calcularTotalPaginas, Paginacion } from '@/components/patterns/paginacion'

import { DialogoFichaGuardia } from '../components/dialogo-ficha-guardia'
import { MenuGuardia } from '../components/menu-guardia'
import { SeccionCobertura } from '../components/seccion-cobertura'

const ruta = getRouteApi('/_privado/guardias')

const TONO_ESTADO: Record<EstadoGuardia, TonoEstado> = {
  asignado: 'exito',
  'sin-asignar': 'aviso',
  baja: 'neutro',
}

const COLUMNAS_ESQUELETO_RETIROS: ColumnaEsqueleto[] = [
  { forma: 'texto', nivel: 'principal' },
  { forma: 'texto', nivel: 'importante' },
  { forma: 'chip', nivel: 'importante' },
  { forma: 'texto', nivel: 'secundaria' },
  { forma: 'accion', nivel: 'accion' },
]

/** Guardias: retiros reales, cobertura semanal real por caseta y plantilla (datos de prueba). */
export function PaginaGuardias() {
  const { t } = useTranslation(['guardias', 'navegacion'])
  const { seccion: seccionUrl, fraccionamientoId, desde, pagina: paginaUrl } = ruta.useSearch()
  const seccion = seccionUrl ?? 'retiros'
  const pagina = paginaUrl ?? 1
  const navigate = useNavigate()
  const { data: sesion } = useSesion()
  const papeles = sesion?.papeles ?? []
  const puedeVer = puedeVerSeccion(papeles, 'guardias')

  function cambiarSeccion(valor: string) {
    if (valor === 'cobertura') {
      void navigate({ to: '/guardias', search: { seccion: 'cobertura' } })
      return
    }
    if (valor === 'plantilla') {
      void navigate({ to: '/guardias', search: { seccion: 'plantilla' } })
      return
    }
    void navigate({ to: '/guardias', search: {} })
  }

  function cambiarPaginaRetiros(nuevaPagina: number) {
    void navigate({
      to: '/guardias',
      search: nuevaPagina > 1 ? { pagina: nuevaPagina } : {},
    })
  }

  return (
    <div className="flex flex-col gap-8">
      <EncabezadoPagina
        titulo={t('navegacion:secciones.guardias')}
        acciones={
          puedeVer && seccion === 'plantilla' ? (
            <Button>
              <Plus aria-hidden />
              {t('nuevo')}
            </Button>
          ) : null
        }
      />

      {!puedeVer ? (
        <EstadoSinPermiso />
      ) : (
        <Tabs value={seccion} onValueChange={cambiarSeccion} className="flex flex-col gap-6">
          <TabsList>
            <TabsTrigger value="retiros">{t('pestanas.retiros')}</TabsTrigger>
            <TabsTrigger value="cobertura">{t('pestanas.cobertura')}</TabsTrigger>
            <TabsTrigger value="plantilla">
              {t('pestanas.plantilla')}
              <IconoDatosDePrueba />
            </TabsTrigger>
          </TabsList>

          <TabsContent value="retiros" className="mt-0">
            <SeccionRetiros
              pagina={pagina}
              activa={seccion === 'retiros'}
              alCambiarPagina={cambiarPaginaRetiros}
              alCorregirPagina={(ultima) =>
                void navigate({
                  to: '/guardias',
                  search: ultima > 1 ? { pagina: ultima } : {},
                  replace: true,
                })
              }
            />
          </TabsContent>

          <TabsContent value="cobertura" className="mt-0">
            <SeccionCobertura
              fraccionamientoId={fraccionamientoId}
              desde={desde}
              papeles={papeles}
              activa={seccion === 'cobertura'}
              alCambiarFiltros={(filtros) =>
                void navigate({
                  to: '/guardias',
                  search: {
                    seccion: 'cobertura',
                    ...(filtros.fraccionamientoId ? { fraccionamientoId: filtros.fraccionamientoId } : {}),
                    ...(filtros.desde ? { desde: filtros.desde } : {}),
                  },
                })
              }
            />
          </TabsContent>

          <TabsContent value="plantilla" className="mt-0">
            <SeccionPlantilla />
          </TabsContent>
        </Tabs>
      )}
    </div>
  )
}

function SeccionRetiros({
  pagina,
  activa,
  alCambiarPagina,
  alCorregirPagina,
}: {
  pagina: number
  activa: boolean
  alCambiarPagina: (pagina: number) => void
  alCorregirPagina: (pagina: number) => void
}) {
  const { t } = useTranslation('guardias')
  const [guardiaFicha, setGuardiaFicha] = useState<{
    fraccionamientoId: string
    guardiaId: string
  } | null>(null)
  const consulta = useListaRetirosGuardia(pagina, { enabled: activa })
  const opcionesFraccionamientos = useOpcionesFraccionamientos({ enabled: activa })

  const nombresFraccionamientos = useMemo(() => {
    const mapa = new Map<string, string>()
    for (const item of opcionesFraccionamientos.data ?? []) {
      mapa.set(item.id, item.nombre)
    }
    return mapa
  }, [opcionesFraccionamientos.data])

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

  function renderContenido(): ReactNode {
    if (consulta.isPending) {
      return <EstadoCargandoTabla columnas={COLUMNAS_ESQUELETO_RETIROS} paginacion />
    }
    if (consulta.isError) {
      if (isPermissionDenied(consulta.error)) return <EstadoSinPermiso />
      return <EstadoError error={consulta.error} alReintentar={() => void consulta.refetch()} />
    }
    if (consulta.data.total === 0) {
      return <EstadoVacio titulo={t('retiros.vaciaTitulo')} descripcion={t('retiros.vaciaDescripcion')} />
    }
    if (paginaFueraDeRango || consulta.data.retiros.length === 0) {
      return <EstadoCargandoTabla columnas={COLUMNAS_ESQUELETO_RETIROS} paginacion />
    }

    const { retiros, porPagina, total } = consulta.data
    return (
      <div className="@container flex flex-col gap-4">
        <TableCard className="relative">
          {consulta.isFetching ? <BarraProgreso /> : null}
          <Table className="text-tabla">
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-36">{t('retiros.columnas.fecha')}</TableHead>
                <TableHead>{t('retiros.columnas.fraccionamiento')}</TableHead>
                <TableHead>{t('retiros.columnas.motivo')}</TableHead>
                <TableHead className="hidden @[52rem]:table-cell">{t('retiros.columnas.detalle')}</TableHead>
                <TableHead className="w-28 text-right">
                  <span className="sr-only">{t('retiros.columnas.acciones')}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {retiros.map((retiro) => {
                const fraccionamiento =
                  nombresFraccionamientos.get(retiro.fraccionamientoId) ??
                  t('retiros.fraccionamientoDesconocido')
                return (
                  <TableRow key={retiro.id}>
                    <TableCell className="min-w-36 whitespace-nowrap">
                      {formatDateTime(retiro.retiradoEn)}
                    </TableCell>
                    <TableCell className="font-medium">{fraccionamiento}</TableCell>
                    <TableCell>
                      <ChipEstado tono="neutro">{t(`retiros.motivos.${retiro.motivo}`)}</ChipEstado>
                    </TableCell>
                    <TableCell className="hidden max-w-xs text-pretty @[52rem]:table-cell">
                      {retiro.detalle}
                    </TableCell>
                    <TableCell className="w-28 text-right">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          setGuardiaFicha({
                            fraccionamientoId: retiro.fraccionamientoId,
                            guardiaId: retiro.guardiaId,
                          })
                        }
                      >
                        {t('retiros.verGuardia')}
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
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
      <LienzoSeccion
        descripcion={consulta.data ? t('retiros.resumen', { count: consulta.data.total }) : undefined}
      >
        {renderContenido()}
      </LienzoSeccion>
      <DialogoFichaGuardia guardia={guardiaFicha} alCerrar={() => setGuardiaFicha(null)} />
    </Lienzo>
  )
}

function SeccionPlantilla() {
  const { t } = useTranslation('guardias')
  const asignados = GUARDIAS.filter((guardia) => guardia.estado === 'asignado').length
  const sinAsignar = GUARDIAS.filter((guardia) => guardia.estado === 'sin-asignar').length

  const columnas: ColumnaMaqueta<GuardiaMaqueta>[] = [
    {
      clave: 'guardia',
      encabezado: t('columnas.guardia'),
      nivel: 'principal',
      celda: (guardia) => <CeldaDoble principal={guardia.nombre} secundario={guardia.numeroEmpleado} />,
    },
    {
      clave: 'fraccionamientos',
      encabezado: t('columnas.fraccionamientos'),
      celda: (guardia) =>
        guardia.retiro ? (
          <span className="text-alert-texto">
            {t('retiro', { fraccionamiento: guardia.retiro.fraccionamiento, motivo: guardia.retiro.motivo })}
          </span>
        ) : (
          guardia.fraccionamientos.join(', ') || t('sinFraccionamiento')
        ),
    },
    {
      clave: 'turno',
      encabezado: t('columnas.turnoHoy'),
      nivel: 'secundaria',
      celda: (guardia) => guardia.turnoHoy ?? t('sinTurno'),
    },
    {
      clave: 'estado',
      encabezado: t('columnas.estado'),
      celda: (guardia) => (
        <ChipEstado tono={TONO_ESTADO[guardia.estado]}>{t(`estado.${guardia.estado}`)}</ChipEstado>
      ),
    },
  ]

  return (
    <Lienzo>
      <LienzoSeccion
        titulo={
          <span className="inline-flex items-center gap-2">
            {t('lista')}
            <MarcaDatosDePrueba />
          </span>
        }
        descripcion={`${t('resumen.asignados', { count: asignados })} · ${t('resumen.sinAsignar', { count: sinAsignar })}`}
      >
        <ListadoMaqueta
          columnas={columnas}
          filas={GUARDIAS}
          obtenerId={(guardia) => guardia.id}
          textoBusqueda={(guardia) =>
            `${guardia.nombre} ${guardia.numeroEmpleado} ${guardia.fraccionamientos.join(' ')}`
          }
          accionesFila={(guardia) => <MenuGuardia guardia={guardia} />}
        />
      </LienzoSeccion>
    </Lienzo>
  )
}
