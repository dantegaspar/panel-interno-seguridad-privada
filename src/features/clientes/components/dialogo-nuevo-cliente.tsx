import { zodResolver } from '@hookform/resolvers/zod'
import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Controller, useForm, type UseFormReturn } from 'react-hook-form'
import { toast } from 'sonner'

import { construirCambioCliente } from '@/entities/cliente/api/cliente.api'
import { useActualizarCliente, useDarDeAltaCliente } from '@/entities/cliente/hooks/use-clientes'
import {
  esquemaAltaCliente,
  esquemaEditarCliente,
  telefonoParaEditar,
  TIPOS_CLIENTE,
  type Cliente,
  type DatosAltaCliente,
  type DatosEditarCliente,
} from '@/entities/cliente/types'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosEditarCliente> = {
  fields: [
    'razonSocial',
    'rfc',
    'tipo',
    'domicilioFiscal',
    'contacto.nombre',
    'contacto.correo',
    'contacto.telefono',
    'codigo',
  ],
}

interface DialogoNuevoClienteProps {
  abierto: boolean
  alCerrar: () => void
}

/** Diálogo para dar de alta un cliente nuevo. */
export function DialogoNuevoCliente({ abierto, alCerrar }: DialogoNuevoClienteProps) {
  return (
    <Dialog open={abierto} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>{abierto ? <FormularioCliente alCerrar={alCerrar} /> : null}</DialogContent>
    </Dialog>
  )
}

interface DialogoEditarClienteProps {
  cliente: Cliente | null
  alCerrar: () => void
}

/** Diálogo para editar los datos generales y de contacto de un cliente. */
export function DialogoEditarCliente({ cliente, alCerrar }: DialogoEditarClienteProps) {
  return (
    <Dialog open={cliente !== null} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {cliente ? <FormularioCliente cliente={cliente} alCerrar={alCerrar} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function valoresIniciales(cliente?: Cliente): DatosEditarCliente {
  if (!cliente) {
    return {
      razonSocial: '',
      rfc: '',
      tipo: TIPOS_CLIENTE[0],
      domicilioFiscal: '',
      contacto: { nombre: '', correo: '', telefono: '' },
      codigo: '',
    }
  }
  return {
    razonSocial: cliente.razonSocial,
    rfc: cliente.rfc,
    tipo: cliente.tipo,
    domicilioFiscal: cliente.domicilioFiscal,
    contacto: {
      nombre: cliente.contacto.nombre,
      correo: cliente.contacto.correo,
      telefono: telefonoParaEditar(cliente.contacto.telefono),
    },
    codigo: '',
  }
}

export function FormularioCliente({
  cliente,
  alCerrar,
  alCrear,
  etiquetaCancelar,
}: {
  cliente?: Cliente
  alCerrar: () => void
  /** Si se indica, al dar de alta se llama con el cliente creado en lugar de cerrar el diálogo. */
  alCrear?: (cliente: Cliente) => void
  etiquetaCancelar?: ReactNode
}) {
  const { t } = useTranslation('clientes')
  const esEdicion = Boolean(cliente)
  const alta = useDarDeAltaCliente()
  const editar = useActualizarCliente(cliente?.id ?? '')
  const mutacion = esEdicion ? editar : alta
  const [sinCambios, setSinCambios] = useState('')
  // Evita dos altas si llegan dos clics antes de que React deshabilite el botón.
  const enviandoRef = useRef(false)

  const formulario = useForm<DatosEditarCliente>({
    resolver: zodResolver(esEdicion ? esquemaEditarCliente : esquemaAltaCliente),
    defaultValues: valoresIniciales(cliente),
  })
  const errorApi = useErroresFormularioCodigo(formulario, mutacion, OPCIONES_ERRORES)

  function enviar(datos: DatosEditarCliente) {
    if (enviandoRef.current || mutacion.isPending) return
    if (!cliente) {
      enviandoRef.current = true
      alta.mutate(datos as DatosAltaCliente, {
        onSuccess: (creado) => {
          toast.success(t('formularioCliente.toastAlta', { nombre: creado.razonSocial }))
          if (alCrear) alCrear(creado)
          else alCerrar()
        },
        onError: () => {
          enviandoRef.current = false
        },
      })
      return
    }
    if (!construirCambioCliente(cliente, datos)) {
      editar.reset()
      setSinCambios(t('formularioCliente.sinCambios'))
      return
    }
    setSinCambios('')
    enviandoRef.current = true
    editar.mutate(
      { actual: cliente, datos },
      {
        onSuccess: (actualizado) => {
          toast.success(t('formularioCliente.toastEditar', { nombre: actualizado.razonSocial }))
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
      titulo={
        cliente
          ? t('formularioCliente.tituloEditar', { nombre: cliente.razonSocial })
          : t('formularioCliente.tituloAlta')
      }
      descripcion={
        esEdicion ? t('formularioCliente.descripcionEditar') : t('formularioCliente.descripcionAlta')
      }
      error={sinCambios || errorApi}
      alCancelar={alCerrar}
      etiquetaCancelar={etiquetaCancelar}
      etiquetaEnviar={esEdicion ? t('formularioCliente.enviarEditar') : t('formularioCliente.enviarAlta')}
      cargando={mutacion.isPending}
      onSubmit={manejarEnvio}
    >
      <div
        className="flex flex-col gap-4"
        onChangeCapture={() => {
          if (sinCambios) setSinCambios('')
        }}
      >
        <CamposDatosCliente
          formulario={formulario}
          alCambiar={() => {
            if (sinCambios) setSinCambios('')
          }}
        />
        <CamposContactoCliente formulario={formulario} esEdicion={esEdicion} />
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

function CamposDatosCliente({
  formulario,
  alCambiar,
}: {
  formulario: UseFormReturn<DatosEditarCliente>
  alCambiar: () => void
}) {
  const { t } = useTranslation('clientes')
  const { errors } = formulario.formState
  return (
    <>
      <Campo
        id="cliente-razon-social"
        etiqueta={t('formularioCliente.razonSocial')}
        error={errors.razonSocial?.message}
        requerido
      >
        <Input
          id="cliente-razon-social"
          maxLength={200}
          autoComplete="organization"
          {...formulario.register('razonSocial')}
        />
      </Campo>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="cliente-rfc" etiqueta={t('formularioCliente.rfc')} error={errors.rfc?.message} requerido>
          <Input
            id="cliente-rfc"
            maxLength={13}
            className="uppercase"
            autoComplete="off"
            {...formulario.register('rfc')}
          />
        </Campo>
        <Controller
          control={formulario.control}
          name="tipo"
          render={({ field }) => (
            <Campo
              id="cliente-tipo"
              etiqueta={t('formularioCliente.tipo')}
              error={errors.tipo?.message}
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
                <SelectTrigger id="cliente-tipo" ref={field.ref} onBlur={field.onBlur}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIPOS_CLIENTE.map((tipo) => (
                    <SelectItem key={tipo} value={tipo}>
                      {t(`tipo.${tipo}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Campo>
          )}
        />
      </div>

      <Campo
        id="cliente-domicilio-fiscal"
        etiqueta={t('formularioCliente.domicilioFiscal')}
        error={errors.domicilioFiscal?.message}
        requerido
      >
        <Input
          id="cliente-domicilio-fiscal"
          maxLength={300}
          autoComplete="off"
          {...formulario.register('domicilioFiscal')}
        />
      </Campo>
    </>
  )
}

function CamposContactoCliente({
  formulario,
  esEdicion,
}: {
  formulario: UseFormReturn<DatosEditarCliente>
  esEdicion: boolean
}) {
  const { t } = useTranslation('clientes')
  const { errors } = formulario.formState
  return (
    <>
      <Campo
        id="cliente-contacto-nombre"
        etiqueta={t('formularioCliente.contactoNombre')}
        error={errors.contacto?.nombre?.message}
        requerido
      >
        <Input
          id="cliente-contacto-nombre"
          maxLength={150}
          autoComplete="off"
          {...formulario.register('contacto.nombre')}
        />
      </Campo>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          id="cliente-contacto-correo"
          etiqueta={t('formularioCliente.contactoCorreo')}
          error={errors.contacto?.correo?.message}
          requerido
        >
          <Input
            id="cliente-contacto-correo"
            type="email"
            maxLength={254}
            autoComplete="off"
            spellCheck={false}
            {...formulario.register('contacto.correo')}
          />
        </Campo>
        <Campo
          id="cliente-contacto-telefono"
          etiqueta={t('formularioCliente.contactoTelefono')}
          ayuda={t('formularioCliente.telefonoAyuda')}
          error={errors.contacto?.telefono?.message}
          requerido
        >
          <Input
            id="cliente-contacto-telefono"
            type="tel"
            inputMode="numeric"
            maxLength={esEdicion ? 16 : 10}
            autoComplete="off"
            {...formulario.register('contacto.telefono')}
          />
        </Campo>
      </div>
    </>
  )
}
