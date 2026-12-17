import { Building2, Plus, ShieldAlert, Wifi, Wrench } from 'lucide-react'

import { useTranslation } from '@/lib/i18n'
import {
  FRACCIONAMIENTOS,
  type EstadoEquipoCaseta,
  type FraccionamientoMaqueta,
} from '@/mocks/pantallas/fraccionamientos'
import { Button } from '@/components/ui/button'
import { ChipEstado, type TonoEstado } from '@/components/patterns/chip-estado'
import { EncabezadoPagina } from '@/components/patterns/encabezado-pagina'
import { CeldaDoble, ListadoMaqueta, type ColumnaMaqueta } from '@/components/patterns/listado-maqueta'
import { Cifra, FilaCifras, Lienzo, LienzoSeccion } from '@/components/patterns/lienzo'

const TONO_EQUIPO: Record<EstadoEquipoCaseta, TonoEstado> = {
  'en-linea': 'exito',
  'sin-latido': 'peligro',
  'sin-instalar': 'neutro',
}

/** Todos los fraccionamientos, con el estado de su caseta y de sus guardias de hoy. */
export function PaginaFraccionamientos() {
  const { t } = useTranslation(['fraccionamientos', 'navegacion'])
  const sinLatido = FRACCIONAMIENTOS.filter(
    (fraccionamiento) => fraccionamiento.equipo === 'sin-latido',
  ).length
  const porInstalar = FRACCIONAMIENTOS.filter(
    (fraccionamiento) => fraccionamiento.equipo === 'sin-instalar',
  ).length
  const incompletas = FRACCIONAMIENTOS.filter(
    (fraccionamiento) => fraccionamiento.guardiasHoy < fraccionamiento.guardiasProgramados,
  ).length

  const columnas: ColumnaMaqueta<FraccionamientoMaqueta>[] = [
    {
      clave: 'fraccionamiento',
      encabezado: t('columnas.fraccionamiento'),
      nivel: 'principal',
      celda: (fraccionamiento) => (
        <CeldaDoble
          principal={fraccionamiento.nombre}
          secundario={`${fraccionamiento.cliente} · ${fraccionamiento.municipio}`}
        />
      ),
    },
    {
      clave: 'administradores',
      encabezado: t('columnas.administradores'),
      nivel: 'secundaria',
      alinear: 'derecha',
      celda: (fraccionamiento) => fraccionamiento.administradores,
    },
    {
      clave: 'casetas',
      encabezado: t('columnas.casetas'),
      nivel: 'opcional',
      alinear: 'derecha',
      celda: (fraccionamiento) => fraccionamiento.casetas,
    },
    {
      clave: 'equipo',
      encabezado: t('columnas.equipo'),
      celda: (fraccionamiento) => (
        <ChipEstado tono={TONO_EQUIPO[fraccionamiento.equipo]}>
          {t(`equipo.${fraccionamiento.equipo}`)}
        </ChipEstado>
      ),
    },
    {
      clave: 'guardias',
      encabezado: t('columnas.guardias'),
      alinear: 'derecha',
      celda: (fraccionamiento) => (
        <span
          className={
            fraccionamiento.guardiasHoy < fraccionamiento.guardiasProgramados
              ? 'font-medium text-danger-texto'
              : ''
          }
        >
          {t('guardiasHoy', {
            presentes: fraccionamiento.guardiasHoy,
            programados: fraccionamiento.guardiasProgramados,
          })}
        </span>
      ),
    },
    {
      clave: 'estado',
      encabezado: t('columnas.estado'),
      celda: (fraccionamiento) =>
        fraccionamiento.suspendido ? (
          <ChipEstado tono="aviso">{t('estado.suspendido')}</ChipEstado>
        ) : (
          <ChipEstado tono="exito">{t('estado.activo')}</ChipEstado>
        ),
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <EncabezadoPagina
        titulo={t('navegacion:secciones.fraccionamientos')}
        descripcion={t('descripcion')}
        acciones={
          <Button>
            <Plus aria-hidden />
            {t('nuevo')}
          </Button>
        }
      />
      <Lienzo>
        <FilaCifras>
          <Cifra
            etiqueta={t('cifras.total')}
            valor={FRACCIONAMIENTOS.length}
            icono={Building2}
            tono="marca"
          />
          <Cifra
            etiqueta={t('cifras.sinLatido')}
            valor={sinLatido}
            icono={Wifi}
            tono={sinLatido > 0 ? 'peligro' : 'exito'}
          />
          <Cifra
            etiqueta={t('cifras.sinGuardia')}
            valor={incompletas}
            icono={ShieldAlert}
            tono={incompletas > 0 ? 'aviso' : 'exito'}
          />
          <Cifra etiqueta={t('cifras.porInstalar')} valor={porInstalar} icono={Wrench} tono="info" />
        </FilaCifras>
        <LienzoSeccion titulo={t('lista')}>
          <ListadoMaqueta
            columnas={columnas}
            filas={FRACCIONAMIENTOS}
            obtenerId={(fraccionamiento) => fraccionamiento.id}
            textoBusqueda={(fraccionamiento) =>
              `${fraccionamiento.nombre} ${fraccionamiento.cliente} ${fraccionamiento.municipio}`
            }
          />
        </LienzoSeccion>
      </Lienzo>
    </div>
  )
}
