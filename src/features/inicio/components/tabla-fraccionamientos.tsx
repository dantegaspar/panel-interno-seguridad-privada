import { Link } from '@tanstack/react-router'
import { ListFilter } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import type { ClaveSeccion } from '@/entities/sesion/secciones'
import { useTranslation } from '@/lib/i18n'
import {
  ESTADO_FRACCIONAMIENTOS,
  type EstadoCaseta,
  type EstadoCobranza,
  type EstadoFraccionamiento,
  type EstadoTablet,
} from '@/mocks/pantallas/tablero'
import { cn } from '@/utils/cn'
import { formatDate } from '@/utils/format'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ChipEstado, type TonoEstado } from '@/components/patterns/chip-estado'
import { LienzoSeccion } from '@/components/patterns/lienzo'

import { usePuedeVer } from './tablero-comun'

const SECCION_FRACCIONAMIENTOS: ClaveSeccion = 'fraccionamientos'

type ClaveColumna = 'guardia' | 'hueco' | 'caseta' | 'tablet' | 'cobranza' | 'atenciones'

interface Columna {
  clave: ClaveColumna
  /** La sección que decide si la persona ve esta columna. */
  seccion: ClaveSeccion
  /** Cuánto pesa el problema de esta columna en el orden (0: sin problema). */
  peso: (fila: EstadoFraccionamiento) => number
  celda: (fila: EstadoFraccionamiento) => ReactNode
  alinear?: 'derecha'
}

const TONO_CASETA: Record<EstadoCaseta, TonoEstado> = {
  'en-linea': 'exito',
  'sin-latido': 'peligro',
  'por-instalar': 'neutro',
}
const TONO_TABLET: Record<EstadoTablet, TonoEstado> = {
  sincronizada: 'exito',
  'sin-sincronizar': 'aviso',
  'por-instalar': 'neutro',
}
const TONO_COBRANZA: Record<EstadoCobranza, TonoEstado> = {
  'al-corriente': 'exito',
  vencido: 'aviso',
  suspendido: 'peligro',
}
const PESO_COBRANZA: Record<EstadoCobranza, number> = { 'al-corriente': 0, vencido: 1, suspendido: 2 }

function useColumnas(): Columna[] {
  const { t } = useTranslation('inicio')
  return [
    {
      clave: 'guardia',
      seccion: 'guardias',
      peso: (fila) => (!fila.sinServicio && !fila.guardiaEnTurno ? 3 : 0),
      celda: (fila) => {
        if (fila.guardiaEnTurno) return fila.guardiaEnTurno
        if (fila.sinServicio)
          return <span className="text-texto-tenue">{t('fraccionamientos.sinServicio')}</span>
        return <ChipEstado tono="peligro">{t('fraccionamientos.sinGuardia')}</ChipEstado>
      },
    },
    {
      clave: 'hueco',
      seccion: 'guardias',
      peso: (fila) => (fila.proximoHueco ? 2 : 0),
      celda: (fila) => {
        if (fila.sinServicio)
          return <span className="text-texto-tenue">{t('fraccionamientos.noAplica')}</span>
        return fila.proximoHueco ? (
          <ChipEstado tono="aviso">
            {t('fraccionamientos.hueco', {
              fecha: formatDate(fila.proximoHueco.fecha),
              horario: fila.proximoHueco.horario,
            })}
          </ChipEstado>
        ) : (
          <span className="text-texto-tenue">{t('fraccionamientos.cubierto')}</span>
        )
      },
    },
    {
      clave: 'caseta',
      seccion: 'inventario',
      peso: (fila) => (fila.caseta === 'sin-latido' ? 3 : 0),
      celda: (fila) => (
        <ChipEstado tono={TONO_CASETA[fila.caseta]}>
          {t(`fraccionamientos.caseta.${fila.caseta}`, { minutos: fila.minutosSinLatido ?? 0 })}
        </ChipEstado>
      ),
    },
    {
      clave: 'tablet',
      seccion: 'inventario',
      peso: (fila) => (fila.tablet === 'sin-sincronizar' ? 1 : 0),
      celda: (fila) => (
        <ChipEstado tono={TONO_TABLET[fila.tablet]}>{t(`fraccionamientos.tablet.${fila.tablet}`)}</ChipEstado>
      ),
    },
    {
      clave: 'cobranza',
      seccion: 'cobranza',
      peso: (fila) => PESO_COBRANZA[fila.cobranza],
      celda: (fila) => (
        <ChipEstado tono={TONO_COBRANZA[fila.cobranza]}>
          {t(`fraccionamientos.cobranza.${fila.cobranza}`)}
        </ChipEstado>
      ),
    },
    {
      clave: 'atenciones',
      seccion: 'soporte',
      alinear: 'derecha',
      peso: (fila) => fila.atencionesAbiertas,
      celda: (fila) => (
        <span className={cn('cifras', fila.atencionesAbiertas === 0 ? 'text-texto-tenue' : 'font-semibold')}>
          {fila.atencionesAbiertas}
        </span>
      ),
    },
  ]
}

/** Una fila por fraccionamiento con el estado de cada frente; primero los que tienen más problemas. */
export function TablaFraccionamientos() {
  const { t } = useTranslation('inicio')
  const puedeVer = usePuedeVer()
  const [soloProblemas, setSoloProblemas] = useState(false)
  const columnas = useColumnas().filter((columna) => puedeVer(columna.seccion))
  if (columnas.length === 0) return null

  const peso = (fila: EstadoFraccionamiento) =>
    columnas.reduce((total, columna) => total + columna.peso(fila), 0)
  const filas = [...ESTADO_FRACCIONAMIENTOS]
    .filter((fila) => !soloProblemas || peso(fila) > 0)
    .sort((a, b) => peso(b) - peso(a))

  return (
    <LienzoSeccion
      titulo={t('fraccionamientos.titulo')}
      descripcion={t('fraccionamientos.descripcion')}
      acciones={
        <Button
          variant={soloProblemas ? 'primary' : 'secondary'}
          size="sm"
          aria-pressed={soloProblemas}
          onClick={() => setSoloProblemas((actual) => !actual)}
        >
          <ListFilter aria-hidden />
          {t('fraccionamientos.soloProblemas')}
        </Button>
      }
    >
      {filas.length === 0 ? (
        <p className="py-6 text-center text-sm text-texto-suave">{t('fraccionamientos.sinProblemas')}</p>
      ) : (
        <div className="-mx-5 overflow-x-auto sm:-mx-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-48 pl-5 sm:pl-6">
                  {t('fraccionamientos.columnas.fraccionamiento')}
                </TableHead>
                {columnas.map((columna) => (
                  <TableHead
                    key={columna.clave}
                    className={cn('last:pr-5 sm:last:pr-6', columna.alinear === 'derecha' && 'text-right')}
                  >
                    {t(`fraccionamientos.columnas.${columna.clave}`)}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filas.map((fila) => (
                <FilaFraccionamiento key={fila.id} fila={fila} columnas={columnas} />
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </LienzoSeccion>
  )
}

function FilaFraccionamiento({
  fila,
  columnas,
}: {
  fila: EstadoFraccionamiento
  columnas: readonly Columna[]
}) {
  const puedeVer = usePuedeVer()
  const conEnlace = puedeVer(SECCION_FRACCIONAMIENTOS)
  return (
    <TableRow>
      <TableCell className="pl-5 sm:pl-6">
        <span className="flex flex-col">
          {conEnlace ? (
            <Link to="/fraccionamientos" className="font-medium hover:text-marca-texto hover:underline">
              {fila.nombre}
            </Link>
          ) : (
            <span className="font-medium">{fila.nombre}</span>
          )}
          <span className="text-xs text-texto-suave">{fila.cliente}</span>
        </span>
      </TableCell>
      {columnas.map((columna) => (
        <TableCell
          key={columna.clave}
          className={cn('text-sm last:pr-5 sm:last:pr-6', columna.alinear === 'derecha' && 'text-right')}
        >
          {columna.celda(fila)}
        </TableCell>
      ))}
    </TableRow>
  )
}
