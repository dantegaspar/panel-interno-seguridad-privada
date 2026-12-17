import { CalendarX2, Plus, UserCheck, UserMinus } from 'lucide-react'
import { useState } from 'react'

import { useTranslation } from '@/lib/i18n'
import {
  GUARDIAS,
  HUECOS_COBERTURA,
  type EstadoGuardia,
  type GuardiaMaqueta,
  type HuecoCobertura,
} from '@/mocks/pantallas/guardias'
import { formatDate } from '@/utils/format'
import { Button } from '@/components/ui/button'
import { ChipEstado, type TonoEstado } from '@/components/patterns/chip-estado'
import { EncabezadoPagina } from '@/components/patterns/encabezado-pagina'
import { CeldaDoble, ListadoMaqueta, type ColumnaMaqueta } from '@/components/patterns/listado-maqueta'
import { Cifra, FilaCifras, Lienzo, LienzoColumnas, LienzoSeccion } from '@/components/patterns/lienzo'

import { DialogoAsignar } from '../components/dialogo-asignar'
import { MenuGuardia } from '../components/menu-guardia'

const TONO_ESTADO: Record<EstadoGuardia, TonoEstado> = {
  asignado: 'exito',
  'sin-asignar': 'aviso',
  baja: 'neutro',
}

/** Plantilla de guardias de la empresa, su turno de hoy y los huecos de cobertura que hay que llenar. */
export function PaginaGuardias() {
  const { t } = useTranslation(['guardias', 'navegacion'])
  const asignados = GUARDIAS.filter((guardia) => guardia.estado === 'asignado').length
  const sinAsignar = GUARDIAS.filter((guardia) => guardia.estado === 'sin-asignar').length
  const [huecoElegido, setHuecoElegido] = useState<HuecoCobertura | null>(null)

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
    <div className="flex flex-col gap-6">
      <EncabezadoPagina
        titulo={t('navegacion:secciones.guardias')}
        descripcion={t('descripcion')}
        acciones={
          <Button>
            <Plus aria-hidden />
            {t('nuevo')}
          </Button>
        }
      />
      <Lienzo>
        <FilaCifras columnas={3}>
          <Cifra etiqueta={t('cifras.asignados')} valor={asignados} icono={UserCheck} tono="exito" />
          <Cifra
            etiqueta={t('cifras.sinAsignar')}
            valor={sinAsignar}
            icono={UserMinus}
            tono={sinAsignar > 0 ? 'aviso' : 'neutro'}
          />
          <Cifra
            etiqueta={t('cifras.huecos')}
            valor={HUECOS_COBERTURA.length}
            icono={CalendarX2}
            tono={HUECOS_COBERTURA.length > 0 ? 'peligro' : 'exito'}
          />
        </FilaCifras>
        <LienzoColumnas>
          <LienzoSeccion titulo={t('lista')}>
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
          <LienzoSeccion titulo={t('cobertura.titulo')} descripcion={t('cobertura.descripcion')}>
            <ul className="flex flex-col divide-y divide-borde">
              {HUECOS_COBERTURA.map((hueco) => (
                <li key={hueco.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-medium">{hueco.caseta}</span>
                    <span className="text-xs text-texto-tenue">
                      {`${formatDate(hueco.fecha)} · ${hueco.horario}`}
                    </span>
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => setHuecoElegido(hueco)}>
                    {t('cobertura.asignar')}
                  </Button>
                </li>
              ))}
            </ul>
          </LienzoSeccion>
        </LienzoColumnas>
      </Lienzo>
      <DialogoAsignar hueco={huecoElegido} alCerrar={() => setHuecoElegido(null)} />
    </div>
  )
}
