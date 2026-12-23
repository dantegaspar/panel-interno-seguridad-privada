import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { ShieldCog, UserMinus, UserPlus } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'

import { useListaPersonal } from '@/entities/personal/hooks/use-personal'
import type { PersonaPersonal } from '@/entities/personal/types'
import { useSesion } from '@/entities/sesion/hooks/use-sesion'
import { puedeVerSeccion } from '@/entities/sesion/secciones'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { formatDateTime } from '@/utils/format'
import { Button } from '@/components/ui/button'
import { DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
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
import { MenuFila } from '@/components/patterns/interacciones-maqueta'
import { Lienzo, LienzoSeccion } from '@/components/patterns/lienzo'
import { CeldaDoble } from '@/components/patterns/listado-maqueta'
import { calcularTotalPaginas, Paginacion } from '@/components/patterns/paginacion'

import { DialogoAltaPersonal } from '../components/dialogo-alta-personal'
import { DialogoBajaPersonal } from '../components/dialogo-baja-personal'
import { DialogoCambiarPapeles } from '../components/dialogo-cambiar-papeles'

const ruta = getRouteApi('/_privado/personal')

const COLUMNAS_ESQUELETO: ColumnaEsqueleto[] = [
  { forma: 'identidad', nivel: 'principal' },
  { forma: 'chip', nivel: 'importante' },
  { forma: 'texto', nivel: 'secundaria' },
  { forma: 'accion', nivel: 'accion' },
]

/** Gestión del personal del sistema interno (solo Dirección): alta, cambio de papeles y baja. */
export function PaginaPersonal() {
  const { t } = useTranslation(['personal', 'navegacion', 'shell', 'patrones'])
  const { pagina: paginaUrl } = ruta.useSearch()
  const pagina = paginaUrl ?? 1
  const navigate = useNavigate()
  const { data: sesion } = useSesion()
  const papeles = sesion?.papeles ?? []
  const puedeVer = puedeVerSeccion(papeles, 'personal')
  const [altaAbierta, setAltaAbierta] = useState(false)
  const [personaPapeles, setPersonaPapeles] = useState<PersonaPersonal | null>(null)
  const [personaBaja, setPersonaBaja] = useState<PersonaPersonal | null>(null)
  const consulta = useListaPersonal(pagina, { enabled: puedeVer })
  const totalPaginas =
    consulta.data && !consulta.isError && consulta.data.total > 0
      ? calcularTotalPaginas(consulta.data.total, consulta.data.porPagina)
      : null
  const paginaFueraDeRango = totalPaginas !== null && !consulta.isPlaceholderData && pagina > totalPaginas

  // Si la URL apunta a una página que ya no existe, reemplaza el historial por la última disponible.
  useEffect(() => {
    if (!paginaFueraDeRango || totalPaginas === null) return
    void navigate({
      to: '/personal',
      search: totalPaginas > 1 ? { pagina: totalPaginas } : {},
      replace: true,
    })
  }, [paginaFueraDeRango, totalPaginas, navigate])

  function cambiarPagina(nuevaPagina: number) {
    void navigate({
      to: '/personal',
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
    if (paginaFueraDeRango || consulta.data.personal.length === 0) {
      return <EstadoCargandoTabla columnas={COLUMNAS_ESQUELETO} paginacion />
    }

    const { personal, porPagina, total } = consulta.data
    return (
      <div className="@container flex flex-col gap-4">
        <TableCard className="relative">
          {consulta.isFetching ? <BarraProgreso /> : null}
          <Table className="text-tabla">
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-48">{t('columnas.persona')}</TableHead>
                <TableHead>{t('columnas.papeles')}</TableHead>
                <TableHead className="hidden @[52rem]:table-cell">{t('columnas.fechaAlta')}</TableHead>
                <TableHead className="w-12">
                  <span className="sr-only">{t('patrones:listado.acciones')}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {personal.map((persona) => {
                const esUnoMismo = sesion?.id === persona.id
                const nombreVisible = persona.nombre ?? t('sinNombre')
                return (
                  <TableRow key={persona.id}>
                    <TableCell className="min-w-48">
                      <CeldaDoble
                        principal={
                          <span className="inline-flex flex-wrap items-center gap-1.5">
                            <span>{nombreVisible}</span>
                            {esUnoMismo ? <ChipEstado tono="marca">{t('usted')}</ChipEstado> : null}
                          </span>
                        }
                        secundario={persona.correo ?? t('sinCorreo')}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1.5">
                        {persona.papeles.map((papel) => (
                          <ChipEstado key={papel} tono="neutro">
                            {t(`shell:usuario.papeles.${papel}`)}
                          </ChipEstado>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="hidden @[52rem]:table-cell">
                      {formatDateTime(persona.altaEn)}
                    </TableCell>
                    <TableCell className="w-12 text-right">
                      <MenuFila nombre={nombreVisible}>
                        <DropdownMenuItem onSelect={() => setPersonaPapeles(persona)}>
                          <ShieldCog aria-hidden />
                          {t('menu.cambiarPapeles')}
                        </DropdownMenuItem>
                        {esUnoMismo ? null : (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-danger-texto focus:bg-danger-suave focus:text-danger-texto"
                              onSelect={() => setPersonaBaja(persona)}
                            >
                              <UserMinus aria-hidden />
                              {t('menu.darDeBaja')}
                            </DropdownMenuItem>
                          </>
                        )}
                      </MenuFila>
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
        titulo={t('navegacion:secciones.personal')}
        acciones={
          puedeVer ? (
            <Button onClick={() => setAltaAbierta(true)}>
              <UserPlus aria-hidden />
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
      <DialogoAltaPersonal abierto={altaAbierta} alCerrar={() => setAltaAbierta(false)} />
      <DialogoCambiarPapeles
        persona={personaPapeles}
        sesionActualId={sesion?.id}
        alCerrar={() => setPersonaPapeles(null)}
      />
      <DialogoBajaPersonal persona={personaBaja} alCerrar={() => setPersonaBaja(null)} />
    </div>
  )
}
