import { AlarmClock, Download, MessageSquareWarning, UserX, Users } from 'lucide-react'
import { useState } from 'react'

import { useTranslation } from '@/lib/i18n'
import {
  ACLARACIONES,
  ASISTENCIA_HOY,
  JORNADA_MAXIMA_SEMANAL,
  type AclaracionMaqueta,
  type AsistenciaMaqueta,
  type ResultadoAsistencia,
} from '@/mocks/pantallas/jornada'
import { formatDate } from '@/utils/format'
import { Button } from '@/components/ui/button'
import { ChipEstado, type TonoEstado } from '@/components/patterns/chip-estado'
import { EncabezadoPagina } from '@/components/patterns/encabezado-pagina'
import { CeldaDoble, ListadoMaqueta, type ColumnaMaqueta } from '@/components/patterns/listado-maqueta'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Cifra, FilaCifras, Lienzo, LienzoSeccion } from '@/components/patterns/lienzo'

import { DialogoResolver } from '../components/dialogo-resolver'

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
  const [aclaracion, setAclaracion] = useState<AclaracionMaqueta | null>(null)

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
        <Tabs defaultValue="hoy">
          <LienzoSeccion>
            <TabsList aria-label={t('pestanas.etiqueta')}>
              <TabsTrigger value="hoy">{t('pestanas.hoy')}</TabsTrigger>
              <TabsTrigger value="aclaraciones">
                {t('pestanas.aclaraciones')}
                <span className="cifras rounded-full bg-marca-suave px-1.5 text-xs text-marca-texto">
                  {ACLARACIONES.length}
                </span>
              </TabsTrigger>
            </TabsList>
            <TabsContent value="hoy" className="mt-0">
              <ListadoMaqueta
                columnas={columnas}
                filas={ASISTENCIA_HOY}
                obtenerId={(registro) => registro.id}
                textoBusqueda={(registro) => `${registro.guardia} ${registro.caseta}`}
              />
            </TabsContent>
            <TabsContent value="aclaraciones" className="mt-0 flex flex-col gap-3">
              <p className="text-sm text-texto-suave">{t('aclaraciones.descripcion')}</p>
              {ACLARACIONES.length === 0 ? (
                <p className="py-6 text-center text-sm text-texto-suave">{t('aclaraciones.vacio')}</p>
              ) : (
                <ul className="flex flex-col divide-y divide-borde">
                  {ACLARACIONES.map((elemento) => (
                    <li
                      key={elemento.id}
                      className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-4"
                    >
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="text-sm font-medium">{elemento.guardia}</span>
                        <p className="text-sm text-texto-suave">{elemento.solicitud}</p>
                        <span className="text-xs text-texto-tenue">
                          {`${formatDate(elemento.fecha)} · ${t('aclaraciones.quedan', { dias: elemento.diasRestantes })}`}
                        </span>
                      </div>
                      <Button
                        size="sm"
                        variant="secondary"
                        className="self-start sm:self-center"
                        onClick={() => setAclaracion(elemento)}
                      >
                        {t('aclaraciones.resolver')}
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </TabsContent>
          </LienzoSeccion>
        </Tabs>
      </Lienzo>
      <DialogoResolver aclaracion={aclaracion} alCerrar={() => setAclaracion(null)} />
    </div>
  )
}
