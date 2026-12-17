import { Link, type LinkProps } from '@tanstack/react-router'
import {
  AlertOctagon,
  Building2,
  CalendarX2,
  ChevronRight,
  Handshake,
  MessageSquareWarning,
  ShieldAlert,
  UserMinus,
  Wallet,
  WifiOff,
  type LucideIcon,
} from 'lucide-react'

import { useSesion } from '@/entities/sesion/hooks/use-sesion'
import { useTranslation } from '@/lib/i18n'
import { CARGOS } from '@/mocks/pantallas/cobranza'
import { CLIENTES } from '@/mocks/pantallas/clientes'
import { FRACCIONAMIENTOS } from '@/mocks/pantallas/fraccionamientos'
import { GUARDIAS, HUECOS_COBERTURA } from '@/mocks/pantallas/guardias'
import { EQUIPOS } from '@/mocks/pantallas/inventario'
import { ACLARACIONES } from '@/mocks/pantallas/jornada'
import { cn } from '@/utils/cn'
import { formatCurrency, formatDate } from '@/utils/format'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { TonoEstado } from '@/components/patterns/chip-estado'
import { EncabezadoPagina } from '@/components/patterns/encabezado-pagina'
import { TarjetaCifra } from '@/components/patterns/tarjeta-cifra'

interface Pendiente {
  id: string
  texto: string
  icono: LucideIcon
  tono: TonoEstado
  a: LinkProps['to']
}

const CLASES_TONO: Record<TonoEstado, string> = {
  neutro: 'bg-fondo text-texto-suave',
  exito: 'bg-success-suave text-success-texto',
  aviso: 'bg-alert-suave text-alert-texto',
  peligro: 'bg-danger-suave text-danger-texto',
  info: 'bg-info-suave text-info-texto',
  marca: 'bg-marca-suave text-marca-texto',
}

function usePendientes(): Pendiente[] {
  const { t } = useTranslation('inicio')
  const pendientes: Pendiente[] = []
  for (const fraccionamiento of FRACCIONAMIENTOS.filter((candidato) => candidato.equipo === 'sin-latido')) {
    pendientes.push({
      id: `senal-${fraccionamiento.id}`,
      texto: t('pendientes.sinSenal', { fraccionamiento: fraccionamiento.nombre }),
      icono: WifiOff,
      tono: 'peligro',
      a: '/fraccionamientos',
    })
  }
  for (const hueco of HUECOS_COBERTURA) {
    pendientes.push({
      id: hueco.id,
      texto: t('pendientes.hueco', {
        caseta: hueco.caseta,
        fecha: formatDate(hueco.fecha),
        horario: hueco.horario,
      }),
      icono: CalendarX2,
      tono: 'peligro',
      a: '/guardias',
    })
  }
  for (const guardia of GUARDIAS) {
    if (!guardia.retiro) continue
    pendientes.push({
      id: `retiro-${guardia.id}`,
      texto: t('pendientes.retiro', {
        guardia: guardia.nombre,
        fraccionamiento: guardia.retiro.fraccionamiento,
        motivo: guardia.retiro.motivo.toLowerCase(),
      }),
      icono: UserMinus,
      tono: 'aviso',
      a: '/guardias',
    })
  }
  for (const equipo of EQUIPOS.filter((candidato) => candidato.estado === 'perdido')) {
    pendientes.push({
      id: `perdido-${equipo.id}`,
      texto: t('pendientes.perdido', {
        equipo: equipo.modelo,
        fraccionamiento: equipo.fraccionamiento ?? '',
      }),
      icono: AlertOctagon,
      tono: 'aviso',
      a: '/inventario',
    })
  }
  for (const aclaracion of ACLARACIONES) {
    pendientes.push({
      id: aclaracion.id,
      texto: t('pendientes.aclaracion', { guardia: aclaracion.guardia, fecha: formatDate(aclaracion.fecha) }),
      icono: MessageSquareWarning,
      tono: 'marca',
      a: '/jornada',
    })
  }
  for (const cliente of CLIENTES.filter((candidato) => candidato.estado === 'suspendido')) {
    pendientes.push({
      id: `suspendido-${cliente.id}`,
      texto: t('pendientes.suspendido', { cliente: cliente.razonSocial }),
      icono: Wallet,
      tono: 'neutro',
      a: '/cobranza',
    })
  }
  return pendientes
}

/** El inicio: las cifras de la operación de hoy y los pendientes que piden atención, cada uno con su sección. */
export function PaginaInicio() {
  const { t } = useTranslation(['inicio', 'shell'])
  const { data: sesion } = useSesion()
  const pendientes = usePendientes()
  const papeles = (sesion?.personal.papeles ?? [])
    .map((papel) => t(`shell:usuario.papeles.${papel}`))
    .join(', ')
  const clientesActivos = CLIENTES.filter((cliente) => cliente.estado === 'activo').length
  const suspendidos = CLIENTES.filter((cliente) => cliente.estado === 'suspendido').length
  const sinSenal = FRACCIONAMIENTOS.filter(
    (fraccionamiento) => fraccionamiento.equipo === 'sin-latido',
  ).length
  const incompletas = FRACCIONAMIENTOS.filter(
    (fraccionamiento) => fraccionamiento.guardiasHoy < fraccionamiento.guardiasProgramados,
  ).length
  const vencidos = CARGOS.filter((cargo) => cargo.estado === 'vencido')
  const montoVencido = vencidos.reduce((total, cargo) => total + cargo.monto, 0)

  return (
    <div className="flex flex-col gap-6">
      <EncabezadoPagina
        titulo={t('titulo')}
        descripcion={`${t('saludo', { nombre: sesion?.personal.nombre ?? '' })} · ${t('papeles', { papeles })}`}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <TarjetaCifra
          etiqueta={t('cifras.clientes')}
          valor={clientesActivos}
          detalle={t('detalle.suspendidos', { count: suspendidos })}
          icono={Handshake}
          tono="marca"
        />
        <TarjetaCifra
          etiqueta={t('cifras.fraccionamientos')}
          valor={FRACCIONAMIENTOS.length}
          detalle={t('detalle.sinSenal', { count: sinSenal })}
          icono={Building2}
          tono="info"
        />
        <TarjetaCifra
          etiqueta={t('cifras.casetas')}
          valor={incompletas}
          detalle={t('detalle.huecos', { count: HUECOS_COBERTURA.length })}
          icono={ShieldAlert}
          tono={incompletas > 0 ? 'aviso' : 'exito'}
        />
        <TarjetaCifra
          etiqueta={t('cifras.vencido')}
          valor={formatCurrency(montoVencido)}
          detalle={t('detalle.cargos', { count: vencidos.length })}
          icono={Wallet}
          tono={vencidos.length > 0 ? 'peligro' : 'exito'}
        />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{t('pendientes.titulo')}</CardTitle>
          <CardDescription>{t('pendientes.descripcion')}</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="flex flex-col divide-y divide-borde">
            {pendientes.map(({ id, texto, icono: Icono, tono, a }) => (
              <li key={id}>
                <Link
                  to={a}
                  className="group -mx-2 flex items-center gap-3 rounded-lg px-2 py-3 hover:bg-fondo/70"
                  aria-label={`${texto} ${t('pendientes.ver')}`}
                >
                  <span
                    className={cn(
                      'flex size-8 shrink-0 items-center justify-center rounded-lg',
                      CLASES_TONO[tono],
                    )}
                  >
                    <Icono className="size-4" aria-hidden />
                  </span>
                  <span className="flex-1 text-sm">{texto}</span>
                  <ChevronRight
                    className="size-4 text-texto-tenue transition-transform group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </Link>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
