import { zodResolver } from '@hookform/resolvers/zod'
import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Controller, useForm, type UseFormReturn } from 'react-hook-form'
import { toast } from 'sonner'

import type { PaqueteCatalogo, PlanCatalogo } from '@/entities/catalogo/types'
import { construirCambioContrato } from '@/entities/cliente/api/cliente.api'
import { useActualizarContrato, useDarDeAltaContrato } from '@/entities/cliente/hooks/use-clientes'
import {
  esquemaFormularioContrato,
  MODALIDADES_TABLETS,
  type Contrato,
  type DatosFormularioContrato,
  type EstadoCliente,
} from '@/entities/cliente/types'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { formatCurrency } from '@/utils/format'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Alert } from '@/components/ui/alert'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

import { contratoEstaVigente, fechaHoyLocal } from '@/entities/cliente/utils/contratos'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosFormularioContrato> = {
  fields: ['planId', 'paqueteIds', 'vigenteDesde', 'vigenteHasta', 'modalidadDeTablets', 'codigo'],
}

interface DialogoContratoProps {
  clienteId: string
  clienteEstado: EstadoCliente
  contrato?: Contrato | null
  abierto: boolean
  planes: readonly PlanCatalogo[]
  paquetes: readonly PaqueteCatalogo[]
  puedeCambiarPlanYFechasEnVigente: boolean
  alCerrar: () => void
}

/** Diálogo para dar de alta o editar un contrato con planes y paquetes del catálogo vigente. */
export function DialogoContrato({
  clienteId,
  clienteEstado,
  contrato,
  abierto,
  planes,
  paquetes,
  puedeCambiarPlanYFechasEnVigente,
  alCerrar,
}: DialogoContratoProps) {
  return (
    <Dialog open={abierto} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {abierto ? (
          <FormularioContrato
            clienteId={clienteId}
            clienteEstado={clienteEstado}
            contrato={contrato ?? undefined}
            planes={planes}
            paquetes={paquetes}
            puedeCambiarPlanYFechasEnVigente={puedeCambiarPlanYFechasEnVigente}
            alCerrar={alCerrar}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function valoresIniciales(
  contrato: Contrato | undefined,
  planes: readonly PlanCatalogo[],
): DatosFormularioContrato {
  if (!contrato) {
    return {
      planId: planes[0]?.id ?? '',
      paqueteIds: [],
      vigenteDesde: fechaHoyLocal(),
      vigenteHasta: '',
      modalidadDeTablets: MODALIDADES_TABLETS[1],
      codigo: '',
    }
  }
  return {
    planId: contrato.plan.planId,
    paqueteIds: contrato.paquetes.map((paquete) => paquete.paqueteId),
    vigenteDesde: contrato.vigenteDesde,
    vigenteHasta: contrato.vigenteHasta ?? '',
    modalidadDeTablets: contrato.modalidadDeTablets,
    codigo: '',
  }
}

function obtenerAvisoReglas(
  soloCobranza: boolean,
  clienteSuspendido: boolean,
  t: ReturnType<typeof useTranslation<'clientes'>>['t'],
): ReactNode {
  if (soloCobranza) return <Alert tone="info">{t('contrato.avisoSoloCobranza')}</Alert>
  if (clienteSuspendido) return <Alert tone="info">{t('contrato.avisoSuspendido')}</Alert>
  return null
}

function obtenerDescripcionContrato(
  esEdicion: boolean,
  descripcionPersonalizada: string | undefined,
  t: ReturnType<typeof useTranslation<'clientes'>>['t'],
): string {
  if (descripcionPersonalizada) return descripcionPersonalizada
  return esEdicion ? t('contrato.descripcionEditar') : t('contrato.descripcionAlta')
}

export function FormularioContrato({
  clienteId,
  clienteEstado,
  contrato,
  planes,
  paquetes,
  puedeCambiarPlanYFechasEnVigente,
  alCerrar,
  alCrear,
  etiquetaCancelar,
  descripcionPersonalizada,
}: Omit<DialogoContratoProps, 'abierto' | 'contrato'> & {
  contrato?: Contrato
  /** Si se indica, al crear el contrato se entrega al flujo guiado en lugar de cerrar el diálogo. */
  alCrear?: (contrato: Contrato) => void
  etiquetaCancelar?: ReactNode
  descripcionPersonalizada?: string
}) {
  const { t } = useTranslation('clientes')
  const esEdicion = Boolean(contrato)
  const alta = useDarDeAltaContrato(clienteId)
  const editar = useActualizarContrato(clienteId)
  const mutacion = esEdicion ? editar : alta
  const [sinCambios, setSinCambios] = useState('')
  // Evita dos contratos si llegan dos clics antes de que React deshabilite el botón.
  const enviandoRef = useRef(false)

  const esVigente = contrato ? contratoEstaVigente(contrato) : false
  const soloCobranza = Boolean(contrato) && esVigente && !puedeCambiarPlanYFechasEnVigente
  const clienteSuspendido = Boolean(contrato) && clienteEstado === 'suspendido'

  const formulario = useForm<DatosFormularioContrato>({
    resolver: zodResolver(esquemaFormularioContrato),
    defaultValues: valoresIniciales(contrato, planes),
  })
  const errorApi = useErroresFormularioCodigo(formulario, mutacion, OPCIONES_ERRORES)

  function limpiarSinCambios() {
    if (sinCambios) setSinCambios('')
  }

  function enviar(datos: DatosFormularioContrato) {
    if (enviandoRef.current || mutacion.isPending) return
    if (!contrato) {
      enviandoRef.current = true
      alta.mutate(datos, {
        onSuccess: (creado) => {
          toast.success(t('contrato.toastAlta'))
          if (alCrear) alCrear(creado)
          else alCerrar()
        },
        onError: () => {
          enviandoRef.current = false
        },
      })
      return
    }
    if (!construirCambioContrato(contrato, datos)) {
      editar.reset()
      setSinCambios(t('contrato.sinCambios'))
      return
    }
    setSinCambios('')
    enviandoRef.current = true
    editar.mutate(
      { contratoId: contrato.id, actual: contrato, datos },
      {
        onSuccess: () => {
          toast.success(t('contrato.toastEditar'))
          alCerrar()
        },
        onError: () => {
          enviandoRef.current = false
        },
      },
    )
  }

  function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    void formulario.handleSubmit(enviar)(evento)
  }

  return (
    <FormularioDialogo
      titulo={esEdicion ? t('contrato.tituloEditar') : t('contrato.tituloAlta')}
      descripcion={obtenerDescripcionContrato(esEdicion, descripcionPersonalizada, t)}
      aviso={obtenerAvisoReglas(soloCobranza, clienteSuspendido, t)}
      error={sinCambios || errorApi}
      alCancelar={alCerrar}
      etiquetaCancelar={etiquetaCancelar}
      etiquetaEnviar={esEdicion ? t('contrato.enviarEditar') : t('contrato.enviarAlta')}
      cargando={mutacion.isPending}
      onSubmit={manejarEnvio}
    >
      <div className="flex flex-col gap-4" onChangeCapture={limpiarSinCambios}>
        <CamposPlanYFechas
          formulario={formulario}
          planes={planes}
          contrato={contrato}
          bloquearPlan={soloCobranza || clienteSuspendido}
          bloquearFechas={soloCobranza}
          alCambiar={limpiarSinCambios}
        />

        <CampoPaquetesContrato
          formulario={formulario}
          paquetes={paquetes}
          contrato={contrato}
          deshabilitado={clienteSuspendido}
          alCambiar={limpiarSinCambios}
        />

        <CampoCodigoAutenticador
          registro={formulario.register('codigo')}
          error={formulario.formState.errors.codigo?.message}
          etiqueta={t('codigo.etiqueta')}
          ayuda={t('codigo.ayuda')}
        />
      </div>
    </FormularioDialogo>
  )
}

function CamposPlanYFechas({
  formulario,
  planes,
  contrato,
  bloquearPlan,
  bloquearFechas,
  alCambiar,
}: {
  formulario: UseFormReturn<DatosFormularioContrato>
  planes: readonly PlanCatalogo[]
  contrato?: Contrato
  bloquearPlan: boolean
  bloquearFechas: boolean
  alCambiar: () => void
}) {
  const { t } = useTranslation('clientes')
  const { errors } = formulario.formState
  const planFaltante =
    contrato && !planes.some((plan) => plan.id === contrato.plan.planId) ? contrato.plan : null
  // Sin planes la lista saldría vacía: se dice qué falta y quién lo registra.
  const sinPlanes = planes.length === 0 && !planFaltante
  const avisoSinPlanes = sinPlanes ? t('contrato.sinPlanesCatalogo') : undefined
  return (
    <>
      <Controller
        control={formulario.control}
        name="planId"
        render={({ field }) => (
          <Campo
            id="contrato-plan"
            etiqueta={t('contrato.plan')}
            ayuda={avisoSinPlanes}
            error={errors.planId ? (avisoSinPlanes ?? errors.planId.message) : undefined}
            requerido
          >
            <Select
              name={field.name}
              value={field.value}
              disabled={bloquearPlan || sinPlanes}
              onValueChange={(valor) => {
                alCambiar()
                field.onChange(valor)
              }}
            >
              <SelectTrigger id="contrato-plan" ref={field.ref} onBlur={field.onBlur}>
                <SelectValue placeholder={t('contrato.elegirPlan')} />
              </SelectTrigger>
              <SelectContent>
                {planFaltante ? (
                  <SelectItem value={planFaltante.planId}>
                    {t('contrato.opcionPlan', {
                      nombre: t('detalle.planDesconocido'),
                      precio: formatCurrency(planFaltante.precioPactadoEnCentavos / 100),
                    })}
                  </SelectItem>
                ) : null}
                {planes.map((plan) => (
                  <SelectItem key={plan.id} value={plan.id}>
                    {t('contrato.opcionPlan', {
                      nombre: plan.nombre,
                      precio: formatCurrency(plan.precioVigente.precioEnCentavos / 100),
                    })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
        )}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          id="contrato-vigente-desde"
          etiqueta={t('contrato.vigenteDesde')}
          error={errors.vigenteDesde?.message}
          requerido
        >
          <Input
            id="contrato-vigente-desde"
            type="date"
            disabled={bloquearFechas}
            {...formulario.register('vigenteDesde')}
          />
        </Campo>
        <Campo
          id="contrato-vigente-hasta"
          etiqueta={t('contrato.vigenteHasta')}
          ayuda={t('contrato.vigenteHastaAyuda')}
          error={errors.vigenteHasta?.message}
        >
          <Input
            id="contrato-vigente-hasta"
            type="date"
            disabled={bloquearFechas}
            {...formulario.register('vigenteHasta')}
          />
        </Campo>
      </div>

      <Controller
        control={formulario.control}
        name="modalidadDeTablets"
        render={({ field }) => (
          <Campo
            id="contrato-modalidad-tablets"
            etiqueta={t('contrato.modalidadDeTablets')}
            error={errors.modalidadDeTablets?.message}
            requerido
          >
            <Select
              name={field.name}
              value={field.value}
              onValueChange={(valor) => {
                alCambiar()
                field.onChange(valor)
              }}
            >
              <SelectTrigger id="contrato-modalidad-tablets" ref={field.ref} onBlur={field.onBlur}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MODALIDADES_TABLETS.map((modalidad) => (
                  <SelectItem key={modalidad} value={modalidad}>
                    {t(`modalidadTablets.${modalidad}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
        )}
      />
    </>
  )
}

function CampoPaquetesContrato({
  formulario,
  paquetes,
  contrato,
  deshabilitado,
  alCambiar,
}: {
  formulario: UseFormReturn<DatosFormularioContrato>
  paquetes: readonly PaqueteCatalogo[]
  contrato?: Contrato
  deshabilitado: boolean
  alCambiar: () => void
}) {
  const { t } = useTranslation('clientes')
  const { errors } = formulario.formState
  const paquetesEnCatalogo = new Set(paquetes.map((paquete) => paquete.id))
  const opciones = [
    ...(contrato?.paquetes ?? [])
      .filter((paquete) => !paquetesEnCatalogo.has(paquete.paqueteId))
      .map((paquete) => ({
        id: paquete.paqueteId,
        nombre: t('detalle.paqueteDesconocido'),
        precioEnCentavos: paquete.precioPactadoEnCentavos,
      })),
    ...paquetes.map((paquete) => ({
      id: paquete.id,
      nombre: paquete.nombre,
      precioEnCentavos: paquete.precioVigente.precioEnCentavos,
    })),
  ]

  return (
    <Controller
      control={formulario.control}
      name="paqueteIds"
      render={({ field }) => (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-texto">{t('contrato.paquetes')}</span>
          {opciones.length === 0 ? (
            <p className="text-xs text-texto-tenue">{t('contrato.sinPaquetesCatalogo')}</p>
          ) : (
            <div className="flex flex-col gap-2">
              {opciones.map((paquete) => {
                const marcado = field.value.includes(paquete.id)
                const idCheckbox = `contrato-paquete-${paquete.id}`
                return (
                  <div key={paquete.id} className="flex items-center gap-2.5">
                    <Checkbox
                      id={idCheckbox}
                      checked={marcado}
                      disabled={deshabilitado}
                      onCheckedChange={(valor) => {
                        alCambiar()
                        if (valor === true) field.onChange([...field.value, paquete.id])
                        else field.onChange(field.value.filter((item) => item !== paquete.id))
                      }}
                    />
                    <Label htmlFor={idCheckbox} className="cursor-pointer font-normal">
                      {t('contrato.opcionPaquete', {
                        nombre: paquete.nombre,
                        precio: formatCurrency(paquete.precioEnCentavos / 100),
                      })}
                    </Label>
                  </div>
                )
              })}
            </div>
          )}
          {errors.paqueteIds?.message ? (
            <p className="text-xs text-danger-texto" role="alert">
              {errors.paqueteIds.message}
            </p>
          ) : null}
        </div>
      )}
    />
  )
}
