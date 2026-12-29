import { zodResolver } from '@hookform/resolvers/zod'
import { useRef, type FormEvent, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useDarDeAltaFraccionamientoContrato } from '@/entities/cliente/hooks/use-clientes'
import {
  esquemaAltaFraccionamientoContrato,
  telefonoParaEditar,
  type ContactoCliente,
  type DatosAltaFraccionamientoContrato,
} from '@/entities/cliente/types'
import { ApiError } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import {
  CamposAltaFraccionamiento,
  type ContactoAdministradorSugerido,
} from '@/components/patterns/campos-alta-fraccionamiento'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosAltaFraccionamientoContrato> = {
  fields: [
    'nombre',
    'domicilio.calle',
    'domicilio.numeroExterior',
    'domicilio.numeroInterior',
    'domicilio.colonia',
    'domicilio.codigoPostal',
    'domicilio.municipio',
    'domicilio.entidadFederativaClave',
    'zonaHoraria',
    'administrador.nombre',
    'administrador.correo',
    'administrador.telefono',
    'puedeGestionarListaRestringida',
    'codigo',
  ],
}

interface DialogoAltaFraccionamientoProps {
  clienteId: string
  contratoId: string | null
  contactoCliente?: ContactoCliente
  alCerrar: () => void
}

/** Diálogo para dar de alta un fraccionamiento con su primer administrador desde un contrato vigente. */
export function DialogoAltaFraccionamiento({
  clienteId,
  contratoId,
  contactoCliente,
  alCerrar,
}: DialogoAltaFraccionamientoProps) {
  return (
    <Dialog open={contratoId !== null} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent className="max-w-2xl">
        {contratoId ? (
          <FormularioAltaFraccionamiento
            clienteId={clienteId}
            contratoId={contratoId}
            contactoCliente={contactoCliente}
            alCerrar={alCerrar}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function prepararContactoSugerido(contacto?: ContactoCliente): ContactoAdministradorSugerido | undefined {
  if (!contacto) return undefined
  return {
    nombre: contacto.nombre,
    correo: contacto.correo,
    telefono: telefonoParaEditar(contacto.telefono),
  }
}

export function FormularioAltaFraccionamiento({
  clienteId,
  contratoId,
  contactoCliente,
  alCerrar,
  alCompletar,
  etiquetaCancelar,
  descripcionPersonalizada,
}: {
  clienteId: string
  contratoId: string
  contactoCliente?: ContactoCliente
  alCerrar: () => void
  /** Si se indica, se llama al terminar el alta (también ante `alta-sin-ficha`) en lugar de `alCerrar`. */
  alCompletar?: () => void
  etiquetaCancelar?: ReactNode
  descripcionPersonalizada?: string
}) {
  const { t } = useTranslation('clientes')
  const alta = useDarDeAltaFraccionamientoContrato(clienteId)
  // Evita dos altas si llegan dos clics antes de que React deshabilite el botón.
  const enviandoRef = useRef(false)
  const terminar = alCompletar ?? alCerrar

  const formulario = useForm<DatosAltaFraccionamientoContrato>({
    resolver: zodResolver(esquemaAltaFraccionamientoContrato),
    defaultValues: {
      nombre: '',
      domicilio: {
        calle: '',
        numeroExterior: '',
        numeroInterior: '',
        colonia: '',
        codigoPostal: '',
        municipio: '',
        entidadFederativaClave: '',
      },
      zonaHoraria: '',
      administrador: { nombre: '', correo: '', telefono: '' },
      puedeGestionarListaRestringida: true,
      codigo: '',
    },
  })
  const errorGeneral = useErroresFormularioCodigo(formulario, alta, OPCIONES_ERRORES)

  function enviar(datos: DatosAltaFraccionamientoContrato) {
    if (enviandoRef.current || alta.isPending) return
    enviandoRef.current = true
    alta.mutate(
      { contratoId, datos },
      {
        onSuccess: (respuesta) => {
          const nombre = respuesta.fraccionamiento.nombre
          const correo = datos.administrador.correo.trim()
          if (respuesta.correoEnviado) {
            toast.success(t('altaFraccionamiento.toastEnviado', { nombre }), {
              description: t('altaFraccionamiento.toastEnviadoDetalle', { correo }),
            })
          } else {
            toast.warning(t('altaFraccionamiento.toastSinCorreo'), {
              description: t('altaFraccionamiento.toastSinCorreoDetalle', { correo }),
            })
          }
          terminar()
        },
        onError: (error) => {
          if (error instanceof ApiError && error.slug === 'alta-sin-ficha') {
            toast.warning(t('altaFraccionamiento.toastAltaSinFicha'), {
              description: t('altaFraccionamiento.toastAltaSinFichaDetalle'),
            })
            terminar()
            return
          }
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
      titulo={t('altaFraccionamiento.titulo')}
      descripcion={descripcionPersonalizada ?? t('altaFraccionamiento.descripcion')}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaCancelar={etiquetaCancelar}
      etiquetaEnviar={t('altaFraccionamiento.enviar')}
      cargando={alta.isPending}
      onSubmit={manejarEnvio}
    >
      <CamposAltaFraccionamiento
        formulario={formulario}
        contactoCliente={prepararContactoSugerido(contactoCliente)}
      />
      <CampoCodigoAutenticador
        registro={formulario.register('codigo')}
        error={formulario.formState.errors.codigo?.message}
        etiqueta={t('codigo.etiqueta')}
        ayuda={t('codigo.ayuda')}
      />
    </FormularioDialogo>
  )
}
