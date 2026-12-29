import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'

import { useListaClientes } from '@/entities/cliente/hooks/use-clientes'
import type { EstadoCliente } from '@/entities/cliente/types'
import { useSesion } from '@/entities/sesion/hooks/use-sesion'
import { puedeVerSeccion } from '@/entities/sesion/secciones'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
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
import { ChipEstado, type TonoEstado } from '@/components/patterns/chip-estado'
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

import { DetalleCliente } from '../components/detalle-cliente'
import { DialogoAltaClienteGuiada } from '../components/dialogo-alta-cliente-guiada'

const ruta = getRouteApi('/_privado/clientes')

const TONO_ESTADO: Record<EstadoCliente, TonoEstado> = {
  activo: 'exito',
  suspendido: 'peligro',
  dado_de_baja: 'neutro',
}

const COLUMNAS_ESQUELETO: ColumnaEsqueleto[] = [
  { forma: 'identidad', nivel: 'principal' },
  { forma: 'texto', nivel: 'secundaria' },
  { forma: 'identidad', nivel: 'opcional' },
  { forma: 'chip', nivel: 'importante' },
]

/** Lista paginada de clientes de la empresa, con ficha lateral para editar datos, estado y contratos. */
export function PaginaClientes() {
  const { t } = useTranslation(['clientes', 'navegacion'])
  const { pagina: paginaUrl } = ruta.useSearch()
  const pagina = paginaUrl ?? 1
  const navigate = useNavigate()
  const { data: sesion } = useSesion()
  const papeles = sesion?.papeles ?? []
  const puedeVer = puedeVerSeccion(papeles, 'clientes')
  const puedeCrear = papeles.includes('direccion') || papeles.includes('operacion')
  const [nuevoAbierto, setNuevoAbierto] = useState(false)
  const [seleccionadoId, setSeleccionadoId] = useState<string | null>(null)
  const consulta = useListaClientes(pagina, { enabled: puedeVer })

  const totalPaginas =
    consulta.data && !consulta.isError && consulta.data.total > 0
      ? calcularTotalPaginas(consulta.data.total, consulta.data.porPagina)
      : null
  const paginaFueraDeRango = totalPaginas !== null && !consulta.isPlaceholderData && pagina > totalPaginas

  // Si la URL apunta a una página que ya no existe, reemplaza el historial por la última disponible.
  useEffect(() => {
    if (!paginaFueraDeRango || totalPaginas === null) return
    void navigate({
      to: '/clientes',
      search: totalPaginas > 1 ? { pagina: totalPaginas } : {},
      replace: true,
    })
  }, [paginaFueraDeRango, totalPaginas, navigate])

  function cambiarPagina(nuevaPagina: number) {
    void navigate({
      to: '/clientes',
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
    if (paginaFueraDeRango || consulta.data.clientes.length === 0) {
      return <EstadoCargandoTabla columnas={COLUMNAS_ESQUELETO} paginacion />
    }

    const { clientes, porPagina, total } = consulta.data
    return (
      <div className="@container flex flex-col gap-4">
        <TableCard className="relative">
          {consulta.isFetching ? <BarraProgreso /> : null}
          <Table className="text-tabla">
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-48">{t('columnas.cliente')}</TableHead>
                <TableHead className="hidden @[42rem]:table-cell">{t('columnas.tipo')}</TableHead>
                <TableHead className="hidden @[52rem]:table-cell">{t('columnas.contacto')}</TableHead>
                <TableHead>{t('columnas.estado')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clientes.map((cliente) => (
                <TableRow key={cliente.id} data-interactiva="" className="relative cursor-pointer">
                  <TableCell className="min-w-48">
                    <button
                      type="button"
                      onClick={() => setSeleccionadoId(cliente.id)}
                      className="block w-full min-w-0 text-left outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-marca"
                    >
                      <CeldaDoble principal={cliente.razonSocial} secundario={cliente.rfc} />
                    </button>
                  </TableCell>
                  <TableCell className="hidden @[42rem]:table-cell">{t(`tipo.${cliente.tipo}`)}</TableCell>
                  <TableCell className="hidden @[52rem]:table-cell">
                    <CeldaDoble principal={cliente.contacto.nombre} secundario={cliente.contacto.correo} />
                  </TableCell>
                  <TableCell>
                    <ChipEstado tono={TONO_ESTADO[cliente.estado]}>
                      {t(`estado.${cliente.estado}`)}
                    </ChipEstado>
                  </TableCell>
                </TableRow>
              ))}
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
        titulo={t('navegacion:secciones.clientes')}
        acciones={
          puedeCrear ? (
            <Button onClick={() => setNuevoAbierto(true)}>
              <Plus aria-hidden />
              {t('nuevo')}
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
      <DialogoAltaClienteGuiada abierto={nuevoAbierto} alCerrar={() => setNuevoAbierto(false)} />
      <DetalleCliente clienteId={seleccionadoId} papeles={papeles} alCerrar={() => setSeleccionadoId(null)} />
    </div>
  )
}
