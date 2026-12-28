import { Fragment, type ReactNode } from 'react'

import { useTodoElEstadoEquipo } from '@/entities/equipo/hooks/use-equipo'
import type { ClaveSeccion } from '@/entities/sesion/secciones'
import type { Papel } from '@/entities/sesion/types'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { CARGOS } from '@/mocks/pantallas/cobranza'
import { CLIENTES } from '@/mocks/pantallas/clientes'
import { HUECOS_COBERTURA } from '@/mocks/pantallas/guardias'
import { ASISTENCIA_HOY } from '@/mocks/pantallas/jornada'
import { ESTADO_FRACCIONAMIENTOS } from '@/mocks/pantallas/tablero'
import { formatCurrency, formatNumber } from '@/utils/format'
import { Cifra, FilaCifras } from '@/components/patterns/lienzo'

import { ConDatosDePrueba } from './con-datos-de-prueba'
import { usePapeles, usePuedeVer } from './tablero-comun'

/** Quién puede consultar `GET /empresa/estado-equipo` en el API: Soporte y Técnico, y Dirección, que ve todo. */
const PAPELES_ESTADO_EQUIPO: readonly Papel[] = ['direccion', 'soporte', 'tecnico']

/**
 * Equipo desconectado, del API: los controladores sin latido y las tablets sin sincronizar de todos los
 * fraccionamientos. Sin permiso para consultarlo, la cifra no aparece.
 */
function CifraEquipo() {
  const { t } = useTranslation('inicio')
  const consulta = useTodoElEstadoEquipo()
  if (consulta.isError) {
    if (isPermissionDenied(consulta.error)) return null
    return <Cifra etiqueta={t('ahora.equipo')} valor="—" detalle={t('ahora.equipoError')} />
  }
  if (consulta.isPending) {
    return <Cifra etiqueta={t('ahora.equipo')} valor="—" detalle={t('ahora.cargando')} />
  }
  let controladores = 0
  let tablets = 0
  for (const fraccionamiento of consulta.data) {
    controladores += fraccionamiento.controladoresSinLatido.length
    tablets += fraccionamiento.tabletsSinSincronizar.length
  }
  return (
    <Cifra
      etiqueta={t('ahora.equipo')}
      valor={formatNumber(controladores + tablets)}
      detalle={t('ahora.equipoDetalle', { controladores, tablets })}
      tono={controladores > 0 ? 'peligro' : 'exito'}
    />
  )
}

function contar<T>(lista: readonly T[], condicion: (elemento: T) => boolean) {
  return lista.filter(condicion).length
}

/**
 * Cuatro números que piden acción ahora, cada uno con el contexto que ayuda a decidir. El del equipo ya viene del
 * API; los otros tres siguen con datos de prueba y llevan el matraz en su etiqueta, sin mezclar en una misma cifra
 * datos reales y simulados.
 */
export function EstadoAhora() {
  const { t } = useTranslation('inicio')
  const puedeVer = usePuedeVer()
  const papeles = usePapeles()
  const consultaEquipo = papeles.some((papel) => PAPELES_ESTADO_EQUIPO.includes(papel))

  const sinGuardia = contar(ESTADO_FRACCIONAMIENTOS, (fila) => !fila.sinServicio && !fila.guardiaEnTurno)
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
          etiqueta={<ConDatosDePrueba>{t('ahora.sinGuardia')}</ConDatosDePrueba>}
          valor={sinGuardia}
          detalle={t('ahora.sinGuardiaDetalle', { count: HUECOS_COBERTURA.length })}
          tono={sinGuardia > 0 ? 'peligro' : 'exito'}
        />
      ),
    },
    ...(consultaEquipo ? [{ seccion: 'inventario' as const, nodo: <CifraEquipo /> }] : []),
    {
      // Los guardias en turno no son un problema: el número va neutro y las faltas se cuentan en el detalle.
      seccion: 'jornada',
      nodo: (
        <Cifra
          etiqueta={<ConDatosDePrueba>{t('ahora.asistencia')}</ConDatosDePrueba>}
          valor={enTurno}
          detalle={t('ahora.asistenciaDetalle', { retardos, faltas })}
        />
      ),
    },
    {
      seccion: 'cobranza',
      nodo: (
        <Cifra
          etiqueta={<ConDatosDePrueba>{t('ahora.vencido')}</ConDatosDePrueba>}
          valor={formatCurrency(vencido)}
          detalle={t('ahora.vencidoDetalle', { count: suspendidos })}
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
