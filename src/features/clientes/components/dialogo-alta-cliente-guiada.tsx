import { Check } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'

import { usePaquetes, usePlanes } from '@/entities/catalogo/hooks/use-catalogo'
import type { Cliente, Contrato } from '@/entities/cliente/types'
import { contratoEstaVigente } from '@/entities/cliente/utils/contratos'
import { useTranslation } from '@/lib/i18n'
import { cn } from '@/utils/cn'
import { formatDate } from '@/utils/format'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { EstadoCargandoLista, EstadoError } from '@/components/patterns/estados'

import { FormularioAltaFraccionamiento } from './dialogo-alta-fraccionamiento'
import { FormularioContrato } from './dialogo-contrato'
import { FormularioCliente } from './dialogo-nuevo-cliente'

type PasoAltaGuiada = 'cliente' | 'contrato' | 'fraccionamiento'

const ORDEN_PASOS: readonly PasoAltaGuiada[] = ['cliente', 'contrato', 'fraccionamiento']

interface DialogoAltaClienteGuiadaProps {
  abierto: boolean
  alCerrar: () => void
}

/** Alta guiada de cliente, contrato y fraccionamiento en un solo diálogo; cada paso se guarda por separado. */
export function DialogoAltaClienteGuiada({ abierto, alCerrar }: DialogoAltaClienteGuiadaProps) {
  const { t } = useTranslation('clientes')
  const clienteGuardadoRef = useRef<Cliente | null>(null)

  function completarYCerrar() {
    clienteGuardadoRef.current = null
    alCerrar()
  }

  function salirParaContinuarDespues() {
    const cliente = clienteGuardadoRef.current
    clienteGuardadoRef.current = null
    if (cliente) {
      toast.info(t('altaGuiada.toastContinuarDespues', { nombre: cliente.razonSocial }))
    }
    alCerrar()
  }

  return (
    <Dialog open={abierto} onOpenChange={(sigueAbierto) => !sigueAbierto && salirParaContinuarDespues()}>
      <DialogContent className="max-w-2xl">
        {abierto ? (
          <ContenidoAltaGuiada
            alRegistrarCliente={(cliente) => {
              clienteGuardadoRef.current = cliente
            }}
            alCompletar={completarYCerrar}
            alContinuarDespues={salirParaContinuarDespues}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function ContenidoAltaGuiada({
  alRegistrarCliente,
  alCompletar,
  alContinuarDespues,
}: {
  alRegistrarCliente: (cliente: Cliente) => void
  alCompletar: () => void
  alContinuarDespues: () => void
}) {
  const [paso, setPaso] = useState<PasoAltaGuiada>('cliente')
  const [clienteCreado, setClienteCreado] = useState<Cliente | null>(null)
  const [contratoCreado, setContratoCreado] = useState<Contrato | null>(null)

  function avanzarAContrato(cliente: Cliente) {
    alRegistrarCliente(cliente)
    setClienteCreado(cliente)
    setPaso('contrato')
  }

  function avanzarAFraccionamiento(contrato: Contrato) {
    setContratoCreado(contrato)
    setPaso('fraccionamiento')
  }

  return (
    <div className="flex flex-col gap-4">
      <IndicadorPasos pasoActual={paso} />

      {paso === 'cliente' ? (
        <FormularioCliente alCerrar={alContinuarDespues} alCrear={avanzarAContrato} />
      ) : null}

      {paso === 'contrato' && clienteCreado ? (
        <PasoContrato
          cliente={clienteCreado}
          alCrear={avanzarAFraccionamiento}
          alContinuarDespues={alContinuarDespues}
        />
      ) : null}

      {paso === 'fraccionamiento' && clienteCreado && contratoCreado ? (
        <PasoFraccionamiento
          cliente={clienteCreado}
          contrato={contratoCreado}
          alCompletar={alCompletar}
          alContinuarDespues={alContinuarDespues}
        />
      ) : null}
    </div>
  )
}

function IndicadorPasos({ pasoActual }: { pasoActual: PasoAltaGuiada }) {
  const { t } = useTranslation('clientes')
  const indiceActual = ORDEN_PASOS.indexOf(pasoActual)

  return (
    <nav aria-label={t('altaGuiada.etiquetaPasos')} className="border-b border-borde pr-8 pb-3">
      <p className="sr-only">
        {t('altaGuiada.pasoActual', { actual: indiceActual + 1, total: ORDEN_PASOS.length })}
      </p>
      <ol className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {ORDEN_PASOS.map((clavePaso, indice) => {
          const completado = indice < indiceActual
          const activo = indice === indiceActual
          return (
            <li
              key={clavePaso}
              aria-current={activo ? 'step' : undefined}
              className={cn(
                'flex items-center gap-2 text-sm',
                activo && 'font-semibold text-texto',
                completado && 'font-medium text-texto-suave',
                !activo && !completado && 'text-texto-tenue',
              )}
            >
              <span
                className={cn(
                  'inline-flex size-6 shrink-0 items-center justify-center rounded-full border text-xs',
                  activo && 'border-marca bg-marca font-semibold text-sobre-marca',
                  completado && 'border-marca bg-marca/10 text-marca-texto',
                  !activo && !completado && 'border-borde-fuerte text-texto-tenue',
                )}
              >
                {completado ? <Check className="size-3.5" aria-hidden /> : indice + 1}
              </span>
              <span>{t(`altaGuiada.pasos.${clavePaso}`)}</span>
              {completado ? <span className="sr-only">({t('altaGuiada.pasoCompletado')})</span> : null}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

function PasoContrato({
  cliente,
  alCrear,
  alContinuarDespues,
}: {
  cliente: Cliente
  alCrear: (contrato: Contrato) => void
  alContinuarDespues: () => void
}) {
  const { t } = useTranslation('clientes')
  const planesConsulta = usePlanes()
  const paquetesConsulta = usePaquetes()
  const descripcion = t('altaGuiada.descripcionContrato', { nombre: cliente.razonSocial })

  if (planesConsulta.isPending || paquetesConsulta.isPending) {
    return (
      <div className="flex flex-col gap-4">
        <DialogHeader>
          <DialogTitle className="pr-8 leading-snug">{t('contrato.tituloAlta')}</DialogTitle>
          <DialogDescription>{descripcion}</DialogDescription>
        </DialogHeader>
        <EstadoCargandoLista filas={3} derecha="cifra" />
        <DialogFooter>
          <Button type="button" variant="secondary" onClick={alContinuarDespues}>
            {t('altaGuiada.continuarDespues')}
          </Button>
        </DialogFooter>
      </div>
    )
  }

  if (planesConsulta.isError || paquetesConsulta.isError) {
    const error = planesConsulta.error ?? paquetesConsulta.error
    return (
      <div className="flex flex-col gap-4">
        <DialogHeader>
          <DialogTitle className="pr-8 leading-snug">{t('contrato.tituloAlta')}</DialogTitle>
          <DialogDescription>{descripcion}</DialogDescription>
        </DialogHeader>
        <EstadoError
          error={error}
          alReintentar={() => {
            if (planesConsulta.isError) void planesConsulta.refetch()
            if (paquetesConsulta.isError) void paquetesConsulta.refetch()
          }}
        />
        <DialogFooter>
          <Button type="button" variant="secondary" onClick={alContinuarDespues}>
            {t('altaGuiada.continuarDespues')}
          </Button>
        </DialogFooter>
      </div>
    )
  }

  return (
    <FormularioContrato
      clienteId={cliente.id}
      clienteEstado={cliente.estado}
      planes={planesConsulta.data}
      paquetes={paquetesConsulta.data}
      puedeCambiarPlanYFechasEnVigente
      descripcionPersonalizada={descripcion}
      etiquetaCancelar={t('altaGuiada.continuarDespues')}
      alCerrar={alContinuarDespues}
      alCrear={alCrear}
    />
  )
}

function PasoFraccionamiento({
  cliente,
  contrato,
  alCompletar,
  alContinuarDespues,
}: {
  cliente: Cliente
  contrato: Contrato
  alCompletar: () => void
  alContinuarDespues: () => void
}) {
  const { t } = useTranslation('clientes')

  if (!contratoEstaVigente(contrato)) {
    return (
      <div className="flex flex-col gap-4">
        <DialogHeader>
          <DialogTitle className="pr-8 leading-snug">{t('altaGuiada.contratoPorIniciarTitulo')}</DialogTitle>
        </DialogHeader>
        <Alert tone="info">
          {t('altaGuiada.contratoPorIniciarDescripcion', {
            nombre: cliente.razonSocial,
            fecha: formatDate(contrato.vigenteDesde),
          })}
        </Alert>
        <DialogFooter>
          <Button type="button" onClick={alCompletar}>
            {t('altaGuiada.cerrarSinFraccionamiento')}
          </Button>
        </DialogFooter>
      </div>
    )
  }

  return (
    <FormularioAltaFraccionamiento
      clienteId={cliente.id}
      contratoId={contrato.id}
      contactoCliente={cliente.contacto}
      descripcionPersonalizada={t('altaGuiada.descripcionFraccionamiento', { nombre: cliente.razonSocial })}
      etiquetaCancelar={t('altaGuiada.continuarDespues')}
      alCerrar={alContinuarDespues}
      alCompletar={alCompletar}
    />
  )
}
