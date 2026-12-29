import { Building2, Pencil, Plus, RotateCcw, UserMinus } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { usePaquetes, usePlanes } from '@/entities/catalogo/hooks/use-catalogo'
import type { PaqueteCatalogo, PlanCatalogo } from '@/entities/catalogo/types'
import { useFichaCliente } from '@/entities/cliente/hooks/use-clientes'
import type { Cliente, Contrato, EstadoCliente, FichaCliente } from '@/entities/cliente/types'
import type { Papel } from '@/entities/sesion/types'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { formatCurrency, formatDate, formatDateTime } from '@/utils/format'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { ChipEstado, type TonoEstado } from '@/components/patterns/chip-estado'
import { EstadoCargandoDetalle, EstadoError, EstadoSinPermiso } from '@/components/patterns/estados'

import {
  contratoEstaVigente,
  estadoDelContrato,
  type EstadoContrato,
} from '@/entities/cliente/utils/contratos'
import { DialogoAltaFraccionamiento } from './dialogo-alta-fraccionamiento'
import { DialogoBajaCliente } from './dialogo-baja-cliente'
import { DialogoContrato } from './dialogo-contrato'
import { DialogoEditarCliente } from './dialogo-nuevo-cliente'
import { DialogoReactivarCliente } from './dialogo-reactivar-cliente'

const TONO_ESTADO_CLIENTE: Record<EstadoCliente, TonoEstado> = {
  activo: 'exito',
  suspendido: 'peligro',
  dado_de_baja: 'neutro',
}

const TONO_ESTADO_CONTRATO: Record<EstadoContrato, TonoEstado> = {
  vigente: 'exito',
  por_iniciar: 'info',
  terminado: 'neutro',
  anulado: 'neutro',
}

interface DetalleClienteProps {
  clienteId: string | null
  papeles: readonly Papel[]
  alCerrar: () => void
}

/** Hoja lateral con la ficha del cliente, acciones según el papel y sus contratos. */
export function DetalleCliente({ clienteId, papeles, alCerrar }: DetalleClienteProps) {
  const { t } = useTranslation('clientes')
  const esDireccion = papeles.includes('direccion')
  const puedeGestionarClientes = esDireccion || papeles.includes('operacion')
  const puedeVerContratos = esDireccion || papeles.includes('operacion') || papeles.includes('cobranza')
  const puedeCambiarPlanYFechasEnVigente = esDireccion || papeles.includes('cobranza')

  const fichaConsulta = useFichaCliente(clienteId)
  const planesConsulta = usePlanes({ enabled: Boolean(clienteId) && puedeVerContratos })
  const paquetesConsulta = usePaquetes({ enabled: Boolean(clienteId) && puedeVerContratos })

  const [editandoCliente, setEditandoCliente] = useState<Cliente | null>(null)
  const [clienteBaja, setClienteBaja] = useState<Cliente | null>(null)
  const [clienteReactivar, setClienteReactivar] = useState<Cliente | null>(null)
  const [nuevoContratoAbierto, setNuevoContratoAbierto] = useState(false)
  const [contratoEditando, setContratoEditando] = useState<Contrato | null>(null)
  const [contratoFraccionamientoId, setContratoFraccionamientoId] = useState<string | null>(null)

  function cerrarHoja() {
    setEditandoCliente(null)
    setClienteBaja(null)
    setClienteReactivar(null)
    setNuevoContratoAbierto(false)
    setContratoEditando(null)
    setContratoFraccionamientoId(null)
    alCerrar()
  }

  function renderContenido(): ReactNode {
    if (fichaConsulta.isPending) return <EstadoCargandoDetalle />
    if (fichaConsulta.isError) {
      if (isPermissionDenied(fichaConsulta.error)) return <EstadoSinPermiso />
      return (
        <EstadoError error={fichaConsulta.error} esFicha alReintentar={() => void fichaConsulta.refetch()} />
      )
    }

    return (
      <ContenidoFicha
        ficha={fichaConsulta.data}
        planes={planesConsulta.data ?? []}
        paquetes={paquetesConsulta.data ?? []}
        esDireccion={esDireccion}
        puedeGestionarClientes={puedeGestionarClientes}
        puedeVerContratos={puedeVerContratos}
        alEditar={() => setEditandoCliente(fichaConsulta.data)}
        alDarDeBaja={() => setClienteBaja(fichaConsulta.data)}
        alReactivar={() => setClienteReactivar(fichaConsulta.data)}
        alNuevoContrato={() => setNuevoContratoAbierto(true)}
        alEditarContrato={setContratoEditando}
        alAgregarFraccionamiento={setContratoFraccionamientoId}
      />
    )
  }

  const planes = planesConsulta.data ?? []
  const paquetes = paquetesConsulta.data ?? []

  return (
    <>
      <Sheet open={clienteId !== null} onOpenChange={(abierto) => !abierto && cerrarHoja()}>
        <SheetContent className="max-w-lg">
          {fichaConsulta.data ? (
            <SheetHeader>
              <SheetTitle className="pr-8 leading-snug">{fichaConsulta.data.razonSocial}</SheetTitle>
              <SheetDescription>{t(`tipo.${fichaConsulta.data.tipo}`)}</SheetDescription>
            </SheetHeader>
          ) : (
            <SheetHeader>
              <SheetTitle className="pr-8 leading-snug">{t('detalle.clienteTitulo')}</SheetTitle>
            </SheetHeader>
          )}
          {renderContenido()}
        </SheetContent>
      </Sheet>

      <DialogoEditarCliente cliente={editandoCliente} alCerrar={() => setEditandoCliente(null)} />
      <DialogoBajaCliente cliente={clienteBaja} alCerrar={() => setClienteBaja(null)} />
      <DialogoReactivarCliente cliente={clienteReactivar} alCerrar={() => setClienteReactivar(null)} />

      {fichaConsulta.data ? (
        <>
          <DialogoContrato
            clienteId={fichaConsulta.data.id}
            clienteEstado={fichaConsulta.data.estado}
            abierto={nuevoContratoAbierto}
            planes={planes}
            paquetes={paquetes}
            puedeCambiarPlanYFechasEnVigente={puedeCambiarPlanYFechasEnVigente}
            alCerrar={() => setNuevoContratoAbierto(false)}
          />
          <DialogoContrato
            clienteId={fichaConsulta.data.id}
            clienteEstado={fichaConsulta.data.estado}
            contrato={contratoEditando}
            abierto={contratoEditando !== null}
            planes={planes}
            paquetes={paquetes}
            puedeCambiarPlanYFechasEnVigente={puedeCambiarPlanYFechasEnVigente}
            alCerrar={() => setContratoEditando(null)}
          />
          <DialogoAltaFraccionamiento
            clienteId={fichaConsulta.data.id}
            contratoId={contratoFraccionamientoId}
            contactoCliente={fichaConsulta.data.contacto}
            alCerrar={() => setContratoFraccionamientoId(null)}
          />
        </>
      ) : null}
    </>
  )
}

interface ContenidoFichaProps {
  ficha: FichaCliente
  planes: readonly PlanCatalogo[]
  paquetes: readonly PaqueteCatalogo[]
  esDireccion: boolean
  puedeGestionarClientes: boolean
  puedeVerContratos: boolean
  alEditar: () => void
  alDarDeBaja: () => void
  alReactivar: () => void
  alNuevoContrato: () => void
  alEditarContrato: (contrato: Contrato) => void
  alAgregarFraccionamiento: (contratoId: string) => void
}

function ContenidoFicha({
  ficha,
  planes,
  paquetes,
  esDireccion,
  puedeGestionarClientes,
  puedeVerContratos,
  alEditar,
  alDarDeBaja,
  alReactivar,
  alNuevoContrato,
  alEditarContrato,
  alAgregarFraccionamiento,
}: ContenidoFichaProps) {
  const { t } = useTranslation('clientes')

  return (
    <div className="flex flex-col gap-6">
      <dl className="divide-y divide-borde text-sm">
        <Dato etiqueta={t('detalle.estado')}>
          <ChipEstado tono={TONO_ESTADO_CLIENTE[ficha.estado]}>{t(`estado.${ficha.estado}`)}</ChipEstado>
        </Dato>
        <Dato etiqueta={t('detalle.rfc')}>{ficha.rfc}</Dato>
        <Dato etiqueta={t('detalle.domicilioFiscal')}>{ficha.domicilioFiscal}</Dato>
        <Dato etiqueta={t('detalle.contactoNombre')}>{ficha.contacto.nombre}</Dato>
        <Dato etiqueta={t('detalle.contactoCorreo')}>{ficha.contacto.correo}</Dato>
        <Dato etiqueta={t('detalle.contactoTelefono')}>{ficha.contacto.telefono}</Dato>
        <Dato etiqueta={t('detalle.totalFraccionamientos')}>{ficha.totalDeFraccionamientos}</Dato>
        <Dato etiqueta={t('detalle.fechaAlta')}>{formatDateTime(ficha.creadoEn)}</Dato>
      </dl>

      <AccionesCliente
        estado={ficha.estado}
        esDireccion={esDireccion}
        puedeGestionarClientes={puedeGestionarClientes}
        alEditar={alEditar}
        alDarDeBaja={alDarDeBaja}
        alReactivar={alReactivar}
      />

      {esDireccion && ficha.estado === 'suspendido' ? (
        <Alert tone="info">{t('detalle.avisoSuspendido')}</Alert>
      ) : null}

      {ficha.contratos !== undefined ? (
        <SeccionContratos
          contratos={ficha.contratos}
          fichaEstado={ficha.estado}
          planes={planes}
          paquetes={paquetes}
          puedeVerContratos={puedeVerContratos}
          puedeGestionarClientes={puedeGestionarClientes}
          alNuevoContrato={alNuevoContrato}
          alEditarContrato={alEditarContrato}
          alAgregarFraccionamiento={alAgregarFraccionamiento}
        />
      ) : null}
    </div>
  )
}

function AccionesCliente({
  estado,
  esDireccion,
  puedeGestionarClientes,
  alEditar,
  alDarDeBaja,
  alReactivar,
}: {
  estado: EstadoCliente
  esDireccion: boolean
  puedeGestionarClientes: boolean
  alEditar: () => void
  alDarDeBaja: () => void
  alReactivar: () => void
}) {
  const { t } = useTranslation('clientes')
  if (!puedeGestionarClientes && !esDireccion) return null
  return (
    <div className="flex flex-wrap gap-2">
      {puedeGestionarClientes ? (
        <Button variant="secondary" size="sm" onClick={alEditar}>
          <Pencil aria-hidden />
          {t('detalle.editarDatos')}
        </Button>
      ) : null}
      {esDireccion && estado !== 'dado_de_baja' ? (
        <Button variant="dangerSoft" size="sm" onClick={alDarDeBaja}>
          <UserMinus aria-hidden />
          {t('detalle.darDeBaja')}
        </Button>
      ) : null}
      {esDireccion && estado === 'dado_de_baja' ? (
        <Button variant="secondary" size="sm" onClick={alReactivar}>
          <RotateCcw aria-hidden />
          {t('detalle.reactivar')}
        </Button>
      ) : null}
    </div>
  )
}

function SeccionContratos({
  contratos,
  fichaEstado,
  planes,
  paquetes,
  puedeVerContratos,
  puedeGestionarClientes,
  alNuevoContrato,
  alEditarContrato,
  alAgregarFraccionamiento,
}: {
  contratos: readonly Contrato[]
  fichaEstado: EstadoCliente
  planes: readonly PlanCatalogo[]
  paquetes: readonly PaqueteCatalogo[]
  puedeVerContratos: boolean
  puedeGestionarClientes: boolean
  alNuevoContrato: () => void
  alEditarContrato: (contrato: Contrato) => void
  alAgregarFraccionamiento: (contratoId: string) => void
}) {
  const { t } = useTranslation('clientes')
  const planesPorId = new Map(planes.map((plan) => [plan.id, plan]))
  const paquetesPorId = new Map(paquetes.map((paquete) => [paquete.id, paquete]))

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{t('detalle.contratos')}</h3>
        {puedeVerContratos && fichaEstado === 'activo' ? (
          <Button size="sm" onClick={alNuevoContrato}>
            <Plus aria-hidden />
            {t('detalle.nuevoContrato')}
          </Button>
        ) : null}
      </div>

      {contratos.length === 0 ? (
        <p className="text-sm text-texto-suave">{t('detalle.sinContratos')}</p>
      ) : (
        <ul className="divide-y divide-borde rounded-xl border border-borde">
          {contratos.map((contrato) => (
            <ElementoContrato
              key={contrato.id}
              contrato={contrato}
              fichaEstado={fichaEstado}
              planesPorId={planesPorId}
              paquetesPorId={paquetesPorId}
              puedeVerContratos={puedeVerContratos}
              puedeGestionarClientes={puedeGestionarClientes}
              alEditarContrato={alEditarContrato}
              alAgregarFraccionamiento={alAgregarFraccionamiento}
            />
          ))}
        </ul>
      )}
    </section>
  )
}

function formatearVigencia(
  contrato: Contrato,
  t: ReturnType<typeof useTranslation<'clientes'>>['t'],
): string {
  if (contrato.vigenteHasta) {
    return t('detalle.vigenciaRango', {
      desde: formatDate(contrato.vigenteDesde),
      hasta: formatDate(contrato.vigenteHasta),
    })
  }
  return `${t('detalle.vigenciaDesdeTexto', { desde: formatDate(contrato.vigenteDesde) })} · ${t('detalle.vigenciaSinFin')}`
}

function ElementoContrato({
  contrato,
  fichaEstado,
  planesPorId,
  paquetesPorId,
  puedeVerContratos,
  puedeGestionarClientes,
  alEditarContrato,
  alAgregarFraccionamiento,
}: {
  contrato: Contrato
  fichaEstado: EstadoCliente
  planesPorId: Map<string, PlanCatalogo>
  paquetesPorId: Map<string, PaqueteCatalogo>
  puedeVerContratos: boolean
  puedeGestionarClientes: boolean
  alEditarContrato: (contrato: Contrato) => void
  alAgregarFraccionamiento: (contratoId: string) => void
}) {
  const { t } = useTranslation('clientes')
  const estado = estadoDelContrato(contrato)
  const nombrePlan = planesPorId.get(contrato.plan.planId)?.nombre ?? t('detalle.planDesconocido')

  const puedeEditar = puedeVerContratos && !contrato.estaAnulado && fichaEstado !== 'dado_de_baja'
  const puedeAgregarFracc =
    puedeGestionarClientes && fichaEstado === 'activo' && contratoEstaVigente(contrato)

  return (
    <li className="flex flex-col gap-2.5 p-3 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="font-semibold text-texto">{nombrePlan}</span>
          <span className="text-xs text-texto-suave">{formatearVigencia(contrato, t)}</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <ChipEstado tono={TONO_ESTADO_CONTRATO[estado]}>{t(`detalle.estadoContrato.${estado}`)}</ChipEstado>
          {contrato.estaBajoElMinimoDelPlan ? (
            <ChipEstado tono="aviso">{t('detalle.bajoMinimo')}</ChipEstado>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col gap-1 text-xs text-texto-suave">
        <span className="cifras">
          {t('detalle.precioPlan', {
            precio: formatCurrency(contrato.plan.precioPactadoEnCentavos / 100),
            periodo: contrato.plan.precioDesdeElPeriodo,
          })}
        </span>
        <span>
          {t('detalle.maximoVigenteDesde', { fecha: formatDate(contrato.plan.maximoVigenteDesde) })}
        </span>
        <span>
          {t('detalle.tablets', { modalidad: t(`modalidadTablets.${contrato.modalidadDeTablets}`) })}
        </span>
      </div>

      <PaquetesPactados paquetes={contrato.paquetes} paquetesPorId={paquetesPorId} />

      <AccionesContrato
        puedeEditar={puedeEditar}
        puedeAgregarFracc={puedeAgregarFracc}
        alEditar={() => alEditarContrato(contrato)}
        alAgregarFraccionamiento={() => alAgregarFraccionamiento(contrato.id)}
      />
    </li>
  )
}

function PaquetesPactados({
  paquetes,
  paquetesPorId,
}: {
  paquetes: Contrato['paquetes']
  paquetesPorId: Map<string, PaqueteCatalogo>
}) {
  const { t } = useTranslation('clientes')
  return (
    <div className="flex flex-col gap-1 text-xs">
      <span className="font-medium text-texto-suave">{t('detalle.paquetesTitulo')}</span>
      {paquetes.length === 0 ? (
        <span className="text-texto-tenue">{t('detalle.sinPaquetes')}</span>
      ) : (
        <ul className="flex flex-wrap gap-1.5">
          {paquetes.map((paquete) => {
            const nombrePaquete =
              paquetesPorId.get(paquete.paqueteId)?.nombre ?? t('detalle.paqueteDesconocido')
            return (
              <li
                key={paquete.paqueteId}
                className="cifras rounded-md bg-fondo px-2 py-0.5 text-texto-suave ring-1 ring-borde ring-inset"
              >
                {nombrePaquete} · {formatCurrency(paquete.precioPactadoEnCentavos / 100)}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function AccionesContrato({
  puedeEditar,
  puedeAgregarFracc,
  alEditar,
  alAgregarFraccionamiento,
}: {
  puedeEditar: boolean
  puedeAgregarFracc: boolean
  alEditar: () => void
  alAgregarFraccionamiento: () => void
}) {
  const { t } = useTranslation('clientes')
  if (!puedeEditar && !puedeAgregarFracc) return null
  return (
    <div className="flex flex-wrap gap-2 pt-1">
      {puedeEditar ? (
        <Button variant="secondary" size="sm" onClick={alEditar}>
          <Pencil aria-hidden />
          {t('detalle.editarContrato')}
        </Button>
      ) : null}
      {puedeAgregarFracc ? (
        <Button variant="secondary" size="sm" onClick={alAgregarFraccionamiento}>
          <Building2 aria-hidden />
          {t('detalle.agregarFraccionamiento')}
        </Button>
      ) : null}
    </div>
  )
}

function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <dt className="shrink-0 text-texto-suave">{etiqueta}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  )
}
