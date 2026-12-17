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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ChipEstado, type TonoEstado } from '@/components/patterns/chip-estado'
import { EncabezadoPagina } from '@/components/patterns/encabezado-pagina'
import { CeldaDoble, ListadoMaqueta, type ColumnaMaqueta } from '@/components/patterns/listado-maqueta'
import { TarjetaCifra } from '@/components/patterns/tarjeta-cifra'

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
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <TarjetaCifra etiqueta={t('cifras.enTurno')} valor={contar('en-turno')} icono={Users} tono="info" />
        <TarjetaCifra
          etiqueta={t('cifras.retardos')}
          valor={contar('retardo')}
          icono={AlarmClock}
          tono="aviso"
        />
        <TarjetaCifra etiqueta={t('cifras.faltas')} valor={contar('falta')} icono={UserX} tono="peligro" />
        <TarjetaCifra
          etiqueta={t('cifras.aclaraciones')}
          valor={ACLARACIONES.length}
          icono={MessageSquareWarning}
          tono="marca"
        />
      </div>
      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <ListadoMaqueta
          titulo={t('lista')}
          columnas={columnas}
          filas={ASISTENCIA_HOY}
          obtenerId={(registro) => registro.id}
          textoBusqueda={(registro) => `${registro.guardia} ${registro.caseta}`}
        />
        <Card className="self-start">
          <CardHeader>
            <CardTitle>{t('aclaraciones.titulo')}</CardTitle>
            <CardDescription>{t('aclaraciones.descripcion')}</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-3">
              {ACLARACIONES.map((aclaracion) => (
                <li key={aclaracion.id} className="flex flex-col gap-2 rounded-lg border border-borde p-3">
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
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
