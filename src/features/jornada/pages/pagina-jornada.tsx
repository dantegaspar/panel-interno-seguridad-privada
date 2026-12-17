import { AlarmClock, Download, MessageSquareWarning, UserX, Users } from 'lucide-react'

import { useTranslation } from '@/lib/i18n'
import {
  ACLARACIONES,
  ASISTENCIA_HOY,
  JORNADA_MAXIMA_SEMANAL,
  type AsistenciaMaqueta,
  type ResultadoAsistencia,
} from '@/mocks/pantallas/jornada'
import { formatDate } from '@/utils/format'
import { Button } from '@/components/ui/button'
import { ChipEstado, type TonoEstado } from '@/components/patterns/chip-estado'
import { EncabezadoPagina } from '@/components/patterns/encabezado-pagina'
import { CeldaDoble, ListadoMaqueta, type ColumnaMaqueta } from '@/components/patterns/listado-maqueta'
import { Cifra, FilaCifras, Lienzo, LienzoColumnas, LienzoSeccion } from '@/components/patterns/lienzo'

const TONO_RESULTADO: Record<ResultadoAsistencia, TonoEstado> = {
  'a-tiempo': 'exito',
  retardo: 'aviso',
  falta: 'peligro',
  'en-turno': 'info',
}

function contar(resultado: ResultadoAsistencia) {
  return ASISTENCIA_HOY.filter((registro) => registro.resultado === resultado).length
}

/** Registro de jornada: asistencia de hoy contra el turno programado y aclaraciones que piden los guardias. */
export function PaginaJornada() {
  const { t } = useTranslation(['jornada', 'navegacion'])

  const columnas: ColumnaMaqueta<AsistenciaMaqueta>[] = [
    {
      clave: 'guardia',
      encabezado: t('columnas.guardia'),
      nivel: 'principal',
      celda: (registro) => <CeldaDoble principal={registro.guardia} secundario={registro.caseta} />,
    },
    { clave: 'programado', encabezado: t('columnas.programado'), celda: (registro) => registro.programado },
    {
      clave: 'entrada',
      encabezado: t('columnas.entrada'),
      alinear: 'derecha',
      celda: (registro) => registro.entrada ?? t('sinMarca'),
    },
    {
      clave: 'salida',
      encabezado: t('columnas.salida'),
      nivel: 'secundaria',
      alinear: 'derecha',
      celda: (registro) => registro.salida ?? t('sinMarca'),
    },
    {
      clave: 'horas',
      encabezado: t('columnas.horas'),
      nivel: 'opcional',
      alinear: 'derecha',
      celda: (registro) => (registro.horas === null ? t('sinMarca') : t('horas', { horas: registro.horas })),
    },
    {
      clave: 'resultado',
      encabezado: t('columnas.resultado'),
      celda: (registro) => (
        <ChipEstado tono={TONO_RESULTADO[registro.resultado]}>
          {t(`resultado.${registro.resultado}`, { minutos: registro.retardo })}
        </ChipEstado>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <EncabezadoPagina
        titulo={t('navegacion:secciones.jornada')}
        descripcion={t('descripcion')}
        extra={<ChipEstado tono="info">{t('limite', { horas: JORNADA_MAXIMA_SEMANAL })}</ChipEstado>}
        acciones={
          <Button variant="secondary">
            <Download aria-hidden />
            {t('exportar')}
          </Button>
        }
      />
      <Lienzo>
        <FilaCifras>
          <Cifra etiqueta={t('cifras.enTurno')} valor={contar('en-turno')} icono={Users} tono="info" />
          <Cifra etiqueta={t('cifras.retardos')} valor={contar('retardo')} icono={AlarmClock} tono="aviso" />
          <Cifra etiqueta={t('cifras.faltas')} valor={contar('falta')} icono={UserX} tono="peligro" />
          <Cifra
            etiqueta={t('cifras.aclaraciones')}
            valor={ACLARACIONES.length}
            icono={MessageSquareWarning}
            tono="marca"
          />
        </FilaCifras>
        <LienzoColumnas>
          <LienzoSeccion titulo={t('lista')}>
            <ListadoMaqueta
              columnas={columnas}
              filas={ASISTENCIA_HOY}
              obtenerId={(registro) => registro.id}
              textoBusqueda={(registro) => `${registro.guardia} ${registro.caseta}`}
            />
          </LienzoSeccion>
          <LienzoSeccion titulo={t('aclaraciones.titulo')} descripcion={t('aclaraciones.descripcion')}>
            <ul className="flex flex-col divide-y divide-borde">
              {ACLARACIONES.map((aclaracion) => (
                <li key={aclaracion.id} className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-medium">{aclaracion.guardia}</span>
                    <span className="text-xs text-texto-tenue">{formatDate(aclaracion.fecha)}</span>
                  </div>
                  <p className="text-sm text-texto-suave">{aclaracion.solicitud}</p>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-texto-tenue">
                      {t('aclaraciones.quedan', { dias: aclaracion.diasRestantes })}
                    </span>
                    <Button size="sm" variant="secondary">
                      {t('aclaraciones.resolver')}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </LienzoSeccion>
        </LienzoColumnas>
      </Lienzo>
    </div>
  )
}
