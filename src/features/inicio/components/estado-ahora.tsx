import { RadioTower, ShieldAlert, UserCheck, Wallet } from 'lucide-react'
import { Fragment, type ReactNode } from 'react'

import type { ClaveSeccion } from '@/entities/sesion/secciones'
import { useTranslation } from '@/lib/i18n'
import { CARGOS } from '@/mocks/pantallas/cobranza'
import { CLIENTES } from '@/mocks/pantallas/clientes'
import { HUECOS_COBERTURA } from '@/mocks/pantallas/guardias'
import { ASISTENCIA_HOY } from '@/mocks/pantallas/jornada'
import { ESTADO_FRACCIONAMIENTOS } from '@/mocks/pantallas/tablero'
import { formatCurrency } from '@/utils/format'
import { Cifra, FilaCifras } from '@/components/patterns/lienzo'

import { usePuedeVer } from './tablero-comun'

function contar<T>(lista: readonly T[], condicion: (elemento: T) => boolean) {
  return lista.filter(condicion).length
}

/** Cuatro números que piden acción ahora, cada uno con el contexto que ayuda a decidir. */
export function EstadoAhora() {
  const { t } = useTranslation('inicio')
  const puedeVer = usePuedeVer()

  const sinGuardia = contar(ESTADO_FRACCIONAMIENTOS, (fila) => !fila.sinServicio && !fila.guardiaEnTurno)
  const controladores = contar(ESTADO_FRACCIONAMIENTOS, (fila) => fila.caseta === 'sin-latido')
  const tablets = contar(ESTADO_FRACCIONAMIENTOS, (fila) => fila.tablet === 'sin-sincronizar')
  const enTurno = contar(
    ASISTENCIA_HOY,
    (fila) => fila.resultado === 'en-turno' || fila.resultado === 'retardo',
  )
  const retardos = contar(ASISTENCIA_HOY, (fila) => fila.resultado === 'retardo')
  const faltas = contar(ASISTENCIA_HOY, (fila) => fila.resultado === 'falta')
  const vencido = CARGOS.filter((cargo) => cargo.estado === 'vencido').reduce(
    (total, cargo) => total + cargo.monto,
    0,
  )
  const suspendidos = contar(CLIENTES, (cliente) => cliente.estado === 'suspendido')

  const cifras: { seccion: ClaveSeccion; nodo: ReactNode }[] = [
    {
      seccion: 'guardias',
      nodo: (
        <Cifra
          etiqueta={t('ahora.sinGuardia')}
          valor={sinGuardia}
          detalle={t('ahora.sinGuardiaDetalle', { count: HUECOS_COBERTURA.length })}
          icono={ShieldAlert}
          tono={sinGuardia > 0 ? 'peligro' : 'exito'}
        />
      ),
    },
    {
      seccion: 'inventario',
      nodo: (
        <Cifra
          etiqueta={t('ahora.equipo')}
          valor={controladores + tablets}
          detalle={t('ahora.equipoDetalle', { controladores, tablets })}
          icono={RadioTower}
          tono={controladores > 0 ? 'peligro' : 'exito'}
        />
      ),
    },
    {
      seccion: 'jornada',
      nodo: (
        <Cifra
          etiqueta={t('ahora.asistencia')}
          valor={enTurno}
          detalle={t('ahora.asistenciaDetalle', { retardos, faltas })}
          icono={UserCheck}
          tono={faltas > 0 ? 'aviso' : 'exito'}
        />
      ),
    },
    {
      seccion: 'cobranza',
      nodo: (
        <Cifra
          etiqueta={t('ahora.vencido')}
          valor={formatCurrency(vencido)}
          detalle={t('ahora.vencidoDetalle', { count: suspendidos })}
          icono={Wallet}
          tono={vencido > 0 ? 'aviso' : 'exito'}
        />
      ),
    },
  ]
  const visibles = cifras.filter((cifra) => puedeVer(cifra.seccion))
  if (visibles.length === 0) return null
  const columnas = Math.min(4, Math.max(2, visibles.length)) as 2 | 3 | 4
  return (
    <section aria-label={t('ahora.titulo')}>
      <FilaCifras columnas={columnas}>
        {visibles.map(({ seccion, nodo }) => (
          <Fragment key={seccion}>{nodo}</Fragment>
        ))}
      </FilaCifras>
    </section>
  )
}
