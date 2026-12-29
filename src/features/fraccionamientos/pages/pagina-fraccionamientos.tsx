import { getRouteApi, Link, useNavigate } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'

import { useListaFraccionamientos } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import { useSesion } from '@/entities/sesion/hooks/use-sesion'
import { puedeVerSeccion } from '@/entities/sesion/secciones'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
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
import { ChipEstado } from '@/components/patterns/chip-estado'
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
import { CeldaDoble } from '@/components/patterns/listado-maqueta'
import { calcularTotalPaginas, Paginacion } from '@/components/patterns/paginacion'

import { DialogoAgregarFraccionamiento } from '../components/dialogo-agregar-fraccionamiento'

const ruta = getRouteApi('/_privado/fraccionamientos')

const COLUMNAS_ESQUELETO: ColumnaEsqueleto[] = [
  { forma: 'identidad', nivel: 'principal' },
  { forma: 'cifra', nivel: 'importante' },
  { forma: 'texto', nivel: 'secundaria' },
  { forma: 'chip', nivel: 'importante' },
]

/** Lista paginada de fraccionamientos de la empresa; cada fila enlaza con la página del fraccionamiento. */
export function PaginaFraccionamientos() {
  const { t } = useTranslation(['fraccionamientos', 'navegacion'])
  const { pagina: paginaUrl } = ruta.useSearch()
  const pagina = paginaUrl ?? 1
  const navigate = useNavigate()
  const { data: sesion } = useSesion()
  const papeles = sesion?.papeles ?? []
  const puedeVer = puedeVerSeccion(papeles, 'fraccionamientos')
  const puedeAgregar = papeles.includes('direccion') || papeles.includes('operacion')
  const [agregarAbierto, setAgregarAbierto] = useState(false)
  const consulta = useListaFraccionamientos(pagina, { enabled: puedeVer })
  const totalPaginas =
    consulta.data && !consulta.isError && consulta.data.total > 0
      ? calcularTotalPaginas(consulta.data.total, consulta.data.porPagina)
      : null
  const paginaFueraDeRango = totalPaginas !== null && !consulta.isPlaceholderData && pagina > totalPaginas

  // Si la URL apunta a una página que ya no existe, reemplaza el historial por la última disponible.
  useEffect(() => {
    if (!paginaFueraDeRango || totalPaginas === null) return
    void navigate({
      to: '/fraccionamientos',
      search: totalPaginas > 1 ? { pagina: totalPaginas } : {},
      replace: true,
    })
  }, [paginaFueraDeRango, totalPaginas, navigate])

  function cambiarPagina(nuevaPagina: number) {
    void navigate({
      to: '/fraccionamientos',
      search: nuevaPagina > 1 ? { pagina: nuevaPagina } : {},
    })
  }

  function renderContenido(): ReactNode {
    if (!puedeVer) return <EstadoSinPermiso />
    if (consulta.isPending) {
      return <EstadoCargandoTabla columnas={COLUMNAS_ESQUELETO} paginacion />
    }
    if (consulta.isError) {
      if (isPermissionDenied(consulta.error)) return <EstadoSinPermiso />
      return <EstadoError error={consulta.error} alReintentar={() => void consulta.refetch()} />
    }
    if (consulta.data.total === 0) {
      return <EstadoVacio titulo={t('lista.vaciaTitulo')} descripcion={t('lista.vaciaDescripcion')} />
    }
    if (paginaFueraDeRango || consulta.data.fraccionamientos.length === 0) {
      return <EstadoCargandoTabla columnas={COLUMNAS_ESQUELETO} paginacion />
    }

    const { fraccionamientos, porPagina, total } = consulta.data
    return (
      <div className="@container flex flex-col gap-4">
        <TableCard className="relative">
          {consulta.isFetching ? <BarraProgreso /> : null}
          <Table className="text-tabla">
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-48">{t('columnas.fraccionamiento')}</TableHead>
                <TableHead className="hidden text-right @[36rem]:table-cell">
                  {t('columnas.administradores')}
                </TableHead>
                <TableHead className="hidden @[52rem]:table-cell">{t('columnas.fechaAlta')}</TableHead>
                <TableHead>{t('columnas.estado')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {fraccionamientos.map((fraccionamiento) => {
                const cliente = fraccionamiento.cliente
                  ? fraccionamiento.cliente.razonSocial
                  : t('sinCliente')
                return (
                  <TableRow key={fraccionamiento.id} data-interactiva="" className="relative cursor-pointer">
                    <TableCell className="min-w-48">
                      <Link
                        to="/fraccionamientos/$fraccionamientoId"
                        params={{ fraccionamientoId: fraccionamiento.id }}
                        className="block w-full min-w-0 text-left outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-marca"
                      >
                        <CeldaDoble
                          principal={fraccionamiento.nombre}
                          secundario={`${cliente} · ${fraccionamiento.municipio}`}
                          completa
                        />
                      </Link>
                    </TableCell>
                    <TableCell className="cifras hidden text-right @[36rem]:table-cell">
                      {fraccionamiento.administradoresVigentes === 0 ? (
                        <ChipEstado tono="aviso">0</ChipEstado>
                      ) : (
                        fraccionamiento.administradoresVigentes
                      )}
                    </TableCell>
                    <TableCell className="hidden @[52rem]:table-cell">
                      {formatDateTime(fraccionamiento.creadoEn)}
                    </TableCell>
                    <TableCell>
                      <ChipEstado tono={fraccionamiento.estaActivo ? 'exito' : 'neutro'}>
                        {fraccionamiento.estaActivo ? t('estado.activo') : t('estado.baja')}
                      </ChipEstado>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </TableCard>
        <Paginacion
          datos={{ pagina: consulta.data.pagina, porPagina, total }}
          alCambiarPagina={cambiarPagina}
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-8">
      <EncabezadoPagina
        titulo={t('navegacion:secciones.fraccionamientos')}
        acciones={
          puedeAgregar ? (
            <Button onClick={() => setAgregarAbierto(true)}>
              <Plus aria-hidden />
              {t('agregar')}
            </Button>
          ) : null
        }
      />
      <Lienzo>
        <LienzoSeccion
          descripcion={consulta.data ? t('resumen.total', { count: consulta.data.total }) : undefined}
        >
          {renderContenido()}
        </LienzoSeccion>
      </Lienzo>
      <DialogoAgregarFraccionamiento abierto={agregarAbierto} alCerrar={() => setAgregarAbierto(false)} />
    </div>
  )
}
