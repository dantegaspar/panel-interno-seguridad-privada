import { AlertOctagon, CheckCircle2, Plus, Tags, Warehouse, Wrench } from 'lucide-react'

import { useTranslation } from '@/lib/i18n'
import { EQUIPOS, type EquipoMaqueta, type EstadoEquipo } from '@/mocks/pantallas/inventario'
import { formatDate } from '@/utils/format'
import { Button } from '@/components/ui/button'
import { ChipEstado, type TonoEstado } from '@/components/patterns/chip-estado'
import { EncabezadoPagina } from '@/components/patterns/encabezado-pagina'
import { CeldaDoble, ListadoMaqueta, type ColumnaMaqueta } from '@/components/patterns/listado-maqueta'
import { TarjetaCifra } from '@/components/patterns/tarjeta-cifra'

const TONO_ESTADO: Record<EstadoEquipo, TonoEstado> = {
  almacen: 'neutro',
  asignado: 'info',
  instalado: 'exito',
  reparacion: 'aviso',
  vendido: 'marca',
  perdido: 'peligro',
}

function contar(estado: EstadoEquipo) {
  return EQUIPOS.filter((equipo) => equipo.estado === estado).length
}

/** Inventario del equipo: cada aparato con su estado, su modalidad y dónde está. */
export function PaginaInventario() {
  const { t } = useTranslation(['inventario', 'navegacion'])

  const columnas: ColumnaMaqueta<EquipoMaqueta>[] = [
    {
      clave: 'equipo',
      encabezado: t('columnas.equipo'),
      nivel: 'principal',
      celda: (equipo) => <CeldaDoble principal={t(`tipo.${equipo.tipo}`)} secundario={equipo.modelo} />,
    },
    {
      clave: 'serie',
      encabezado: t('columnas.serie'),
      celda: (equipo) => <span className="font-mono text-xs">{equipo.serie}</span>,
    },
    {
      clave: 'estado',
      encabezado: t('columnas.estado'),
      celda: (equipo) => (
        <ChipEstado tono={TONO_ESTADO[equipo.estado]}>{t(`estado.${equipo.estado}`)}</ChipEstado>
      ),
    },
    {
      clave: 'modalidad',
      encabezado: t('columnas.modalidad'),
      nivel: 'secundaria',
      celda: (equipo) => (equipo.modalidad ? t(`modalidad.${equipo.modalidad}`) : t('sinModalidad')),
    },
    {
      clave: 'ubicacion',
      encabezado: t('columnas.ubicacion'),
      celda: (equipo) => equipo.fraccionamiento ?? t('enAlmacen'),
    },
    {
      clave: 'desde',
      encabezado: t('columnas.desde'),
      nivel: 'opcional',
      celda: (equipo) => formatDate(equipo.desde),
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <EncabezadoPagina
        titulo={t('navegacion:secciones.inventario')}
        descripcion={t('descripcion')}
        acciones={
          <>
            <Button variant="secondary">
              <Tags aria-hidden />
              {t('lote')}
            </Button>
            <Button>
              <Plus aria-hidden />
              {t('registrar')}
            </Button>
          </>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <TarjetaCifra etiqueta={t('cifras.almacen')} valor={contar('almacen')} icono={Warehouse} />
        <TarjetaCifra
          etiqueta={t('cifras.instalado')}
          valor={contar('instalado')}
          icono={CheckCircle2}
          tono="exito"
        />
        <TarjetaCifra
          etiqueta={t('cifras.reparacion')}
          valor={contar('reparacion')}
          icono={Wrench}
          tono="aviso"
        />
        <TarjetaCifra
          etiqueta={t('cifras.perdido')}
          valor={contar('perdido')}
          icono={AlertOctagon}
          tono="peligro"
        />
      </div>
      <ListadoMaqueta
        titulo={t('lista')}
        columnas={columnas}
        filas={EQUIPOS}
        obtenerId={(equipo) => equipo.id}
        textoBusqueda={(equipo) =>
          `${t(`tipo.${equipo.tipo}`)} ${equipo.modelo} ${equipo.serie} ${equipo.fraccionamiento ?? ''}`
        }
      />
    </div>
  )
}
