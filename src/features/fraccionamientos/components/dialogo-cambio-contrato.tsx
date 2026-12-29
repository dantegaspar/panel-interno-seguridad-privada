import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useMemo, useState, type ReactNode } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { usePlanes } from '@/entities/catalogo/hooks/use-catalogo'
import { clienteKeys } from '@/entities/cliente/hooks/cliente.keys'
import { useContratosCliente, useOpcionesClientes } from '@/entities/cliente/hooks/use-clientes'
import type { Contrato } from '@/entities/cliente/types'
import { contratoEstaVigente } from '@/entities/cliente/utils/contratos'
import { useCambiarContratoFraccionamiento } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import { esquemaCambioContrato, type DatosCambioContrato } from '@/entities/fraccionamiento-empresa/types'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { formatDate } from '@/utils/format'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Alert } from '@/components/ui/alert'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  VALOR_SELECT_VACIO,
  valorDesdeSelect,
  valorParaSelect,
} from '@/components/ui/select'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { EstadoCargandoLista, EstadoError, EstadoSinPermiso } from '@/components/patterns/estados'
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosCambioContrato> = {
  fields: ['contratoId', 'codigo'],
}

interface DialogoCambioContratoProps {
  fraccionamientoId: string
  nombreFraccionamiento: string
  tieneCliente: boolean
  abierto: boolean
  alCerrar: () => void
}

/** Diálogo para asignar el primer contrato o pasar un fraccionamiento a otro contrato vigente. */
export function DialogoCambioContrato({
  fraccionamientoId,
  nombreFraccionamiento,
  tieneCliente,
  abierto,
  alCerrar,
}: DialogoCambioContratoProps) {
  return (
    <Dialog open={abierto} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {abierto ? (
          <FormularioCambioContrato
            fraccionamientoId={fraccionamientoId}
            nombreFraccionamiento={nombreFraccionamiento}
            tieneCliente={tieneCliente}
            alCerrar={alCerrar}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioCambioContrato({
  fraccionamientoId,
  nombreFraccionamiento,
  tieneCliente,
  alCerrar,
}: Omit<DialogoCambioContratoProps, 'abierto'>) {
  const { t } = useTranslation('fraccionamientos')
  const queryClient = useQueryClient()
  const mutacion = useCambiarContratoFraccionamiento(fraccionamientoId)
  const clientesConsulta = useOpcionesClientes()
  const planesConsulta = usePlanes()
  const [clienteId, setClienteId] = useState('')
  const contratosConsulta = useContratosCliente(clienteId || null)

  const formulario = useForm<DatosCambioContrato>({
    resolver: zodResolver(esquemaCambioContrato),
    defaultValues: { contratoId: '', codigo: '' },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, mutacion, OPCIONES_ERRORES)

  const clientesActivos = useMemo(
    () => (clientesConsulta.data ?? []).filter((cliente) => cliente.estado === 'activo'),
    [clientesConsulta.data],
  )
  const contratosVigentes = useMemo(
    () => (contratosConsulta.data ?? []).filter((contrato) => contratoEstaVigente(contrato)),
    [contratosConsulta.data],
  )
  const nombresPlanes = useMemo(
    () => new Map((planesConsulta.data ?? []).map((plan) => [plan.id, plan.nombre])),
    [planesConsulta.data],
  )

  function cambiarCliente(nuevoClienteId: string) {
    setClienteId(nuevoClienteId)
    formulario.setValue('contratoId', '')
    formulario.clearErrors('contratoId')
  }

  function enviar(datos: DatosCambioContrato) {
    if (mutacion.isPending) return
    mutacion.mutate(datos, {
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: clienteKeys.all })
        toast.success(
          t(tieneCliente ? 'cambioContrato.toastCambiar' : 'cambioContrato.toastAsignar', {
            nombre: nombreFraccionamiento,
          }),
        )
        alCerrar()
      },
    })
  }

  return (
    <FormularioDialogo
      titulo={t(tieneCliente ? 'cambioContrato.tituloCambiar' : 'cambioContrato.tituloAsignar')}
      descripcion={t(
        tieneCliente ? 'cambioContrato.descripcionCambiar' : 'cambioContrato.descripcionAsignar',
      )}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t(tieneCliente ? 'cambioContrato.enviarCambiar' : 'cambioContrato.enviarAsignar')}
      cargando={mutacion.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <SelectorClienteActivo
        consulta={clientesConsulta}
        clientesActivos={clientesActivos}
        clienteId={clienteId}
        alCambiar={cambiarCliente}
      />

      {clienteId ? (
        <SelectorContratoVigente
          consulta={contratosConsulta}
          contratosVigentes={contratosVigentes}
          nombresPlanes={nombresPlanes}
          error={errors.contratoId?.message}
          control={formulario.control}
        />
      ) : null}

      <CampoCodigoAutenticador
        registro={formulario.register('codigo')}
        error={errors.codigo?.message}
        etiqueta={t('codigo.etiqueta')}
        ayuda={t('codigo.ayuda')}
      />
    </FormularioDialogo>
  )
}

function SelectorClienteActivo({
  consulta,
  clientesActivos,
  clienteId,
  alCambiar,
}: {
  consulta: ReturnType<typeof useOpcionesClientes>
  clientesActivos: { id: string; razonSocial: string }[]
  clienteId: string
  alCambiar: (clienteId: string) => void
}): ReactNode {
  const { t } = useTranslation('fraccionamientos')

  if (consulta.isPending) return <EstadoCargandoLista filas={2} derecha="cifra" />
  if (consulta.isError) {
    if (isPermissionDenied(consulta.error)) return <EstadoSinPermiso />
    return <EstadoError error={consulta.error} alReintentar={() => void consulta.refetch()} />
  }
  if (clientesActivos.length === 0) {
    return <Alert tone="info">{t('cambioContrato.sinClientesActivos')}</Alert>
  }

  return (
    <Campo id="cambio-contrato-cliente" etiqueta={t('cambioContrato.cliente')} requerido>
      <Select
        value={valorParaSelect(clienteId)}
        onValueChange={(valor) => alCambiar(valorDesdeSelect(valor))}
      >
        <SelectTrigger id="cambio-contrato-cliente">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={VALOR_SELECT_VACIO}>{t('cambioContrato.clientePlaceholder')}</SelectItem>
          {clientesActivos.map((cliente) => (
            <SelectItem key={cliente.id} value={cliente.id}>
              {cliente.razonSocial}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Campo>
  )
}

function formatearVigenciaContrato(
  contrato: Contrato,
  t: ReturnType<typeof useTranslation<'fraccionamientos'>>['t'],
): string {
  if (contrato.vigenteHasta) {
    return t('cambioContrato.vigenciaRango', {
      desde: formatDate(contrato.vigenteDesde),
      hasta: formatDate(contrato.vigenteHasta),
    })
  }
  return t('cambioContrato.vigenciaDesde', { desde: formatDate(contrato.vigenteDesde) })
}

function SelectorContratoVigente({
  consulta,
  contratosVigentes,
  nombresPlanes,
  error,
  control,
}: {
  consulta: ReturnType<typeof useContratosCliente>
  contratosVigentes: Contrato[]
  nombresPlanes: ReadonlyMap<string, string>
  error?: string
  control: ReturnType<typeof useForm<DatosCambioContrato>>['control']
}): ReactNode {
  const { t } = useTranslation('fraccionamientos')

  if (consulta.isPending) return <EstadoCargandoLista filas={2} derecha="cifra" />
  if (consulta.isError) {
    if (isPermissionDenied(consulta.error)) return <EstadoSinPermiso />
    return <EstadoError error={consulta.error} alReintentar={() => void consulta.refetch()} />
  }
  if (contratosVigentes.length === 0) {
    return <Alert tone="info">{t('cambioContrato.sinContratosVigentes')}</Alert>
  }

  return (
    <Controller
      control={control}
      name="contratoId"
      render={({ field }) => (
        <Campo id="cambio-contrato-id" etiqueta={t('cambioContrato.contrato')} error={error} requerido>
          <Select
            name={field.name}
            value={valorParaSelect(field.value)}
            onValueChange={(valor) => field.onChange(valorDesdeSelect(valor))}
          >
            <SelectTrigger id="cambio-contrato-id" ref={field.ref} onBlur={field.onBlur}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={VALOR_SELECT_VACIO}>{t('cambioContrato.contratoPlaceholder')}</SelectItem>
              {contratosVigentes.map((contrato) => {
                const nombrePlan =
                  nombresPlanes.get(contrato.plan.planId) ?? t('cambioContrato.planDesconocido')
                return (
                  <SelectItem key={contrato.id} value={contrato.id}>
                    {`${nombrePlan} · ${formatearVigenciaContrato(contrato, t)}`}
                  </SelectItem>
                )
              })}
            </SelectContent>
          </Select>
        </Campo>
      )}
    />
  )
}
