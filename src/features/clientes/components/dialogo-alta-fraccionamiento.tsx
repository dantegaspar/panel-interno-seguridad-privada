import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, type UseFormReturn } from 'react-hook-form'
import { toast } from 'sonner'

import { useDarDeAltaFraccionamientoContrato } from '@/entities/cliente/hooks/use-clientes'
import {
  esquemaAltaFraccionamientoContrato,
  type DatosAltaFraccionamientoContrato,
} from '@/entities/cliente/types'
import { ApiError } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input, NativeSelect } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

import { ENTIDADES_FEDERATIVAS, ZONAS_HORARIAS_MX } from '../utils/contratos'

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
  alCerrar: () => void
}

/** Diálogo para dar de alta un fraccionamiento con su primer administrador desde un contrato vigente. */
export function DialogoAltaFraccionamiento({
  clienteId,
  contratoId,
  alCerrar,
}: DialogoAltaFraccionamientoProps) {
  return (
    <Dialog open={contratoId !== null} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent className="max-w-2xl">
        {contratoId ? (
          <FormularioAltaFraccionamiento clienteId={clienteId} contratoId={contratoId} alCerrar={alCerrar} />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioAltaFraccionamiento({
  clienteId,
  contratoId,
  alCerrar,
}: {
  clienteId: string
  contratoId: string
  alCerrar: () => void
}) {
  const { t } = useTranslation('clientes')
  const alta = useDarDeAltaFraccionamientoContrato(clienteId)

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
    if (alta.isPending) return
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
          alCerrar()
        },
        onError: (error) => {
          if (error instanceof ApiError && error.slug === 'alta-sin-ficha') {
            toast.warning(t('altaFraccionamiento.toastAltaSinFicha'), {
              description: t('altaFraccionamiento.toastAltaSinFichaDetalle'),
            })
            alCerrar()
          }
        },
      },
    )
  }

  return (
    <FormularioDialogo
      titulo={t('altaFraccionamiento.titulo')}
      descripcion={t('altaFraccionamiento.descripcion')}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('altaFraccionamiento.enviar')}
      cargando={alta.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <CamposDomicilioFraccionamiento formulario={formulario} />
      <CamposPrimerAdministrador formulario={formulario} />
      <CampoCodigoAutenticador
        registro={formulario.register('codigo')}
        error={formulario.formState.errors.codigo?.message}
        etiqueta={t('codigo.etiqueta')}
        ayuda={t('codigo.ayuda')}
      />
    </FormularioDialogo>
  )
}

function CamposDomicilioFraccionamiento({
  formulario,
}: {
  formulario: UseFormReturn<DatosAltaFraccionamientoContrato>
}) {
  const { t } = useTranslation('clientes')
  const { errors } = formulario.formState
  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-sm font-semibold">{t('altaFraccionamiento.seccionFraccionamiento')}</h3>

      <Campo
        id="fracc-nombre"
        etiqueta={t('altaFraccionamiento.nombre')}
        error={errors.nombre?.message}
        requerido
      >
        <Input id="fracc-nombre" maxLength={150} autoComplete="off" {...formulario.register('nombre')} />
      </Campo>

      <CamposCalleYColonia formulario={formulario} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          id="fracc-municipio"
          etiqueta={t('altaFraccionamiento.municipio')}
          error={errors.domicilio?.municipio?.message}
          requerido
        >
          <Input
            id="fracc-municipio"
            maxLength={120}
            autoComplete="off"
            {...formulario.register('domicilio.municipio')}
          />
        </Campo>
        <Campo
          id="fracc-entidad"
          etiqueta={t('altaFraccionamiento.entidad')}
          error={errors.domicilio?.entidadFederativaClave?.message}
          requerido
        >
          <NativeSelect id="fracc-entidad" {...formulario.register('domicilio.entidadFederativaClave')}>
            <option value="" disabled>
              {t('altaFraccionamiento.elegirEntidad')}
            </option>
            {ENTIDADES_FEDERATIVAS.map((entidad) => (
              <option key={entidad.clave} value={entidad.clave}>
                {entidad.nombre}
              </option>
            ))}
          </NativeSelect>
        </Campo>
      </div>

      <Campo
        id="fracc-zona-horaria"
        etiqueta={t('altaFraccionamiento.zonaHoraria')}
        error={errors.zonaHoraria?.message}
      >
        <NativeSelect id="fracc-zona-horaria" {...formulario.register('zonaHoraria')}>
          <option value="">{t('altaFraccionamiento.zonaHorariaDefecto')}</option>
          {ZONAS_HORARIAS_MX.map((zona) => (
            <option key={zona} value={zona}>
              {zona}
            </option>
          ))}
        </NativeSelect>
      </Campo>
    </div>
  )
}

function CamposCalleYColonia({
  formulario,
}: {
  formulario: UseFormReturn<DatosAltaFraccionamientoContrato>
}) {
  const { t } = useTranslation('clientes')
  const { errors } = formulario.formState
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <Campo
          id="fracc-calle"
          etiqueta={t('altaFraccionamiento.calle')}
          error={errors.domicilio?.calle?.message}
          requerido
          className="sm:col-span-2"
        >
          <Input
            id="fracc-calle"
            maxLength={150}
            autoComplete="off"
            {...formulario.register('domicilio.calle')}
          />
        </Campo>
        <div className="grid grid-cols-2 gap-2">
          <Campo
            id="fracc-num-ext"
            etiqueta={t('altaFraccionamiento.numeroExterior')}
            error={errors.domicilio?.numeroExterior?.message}
            requerido
          >
            <Input
              id="fracc-num-ext"
              maxLength={20}
              autoComplete="off"
              {...formulario.register('domicilio.numeroExterior')}
            />
          </Campo>
          <Campo
            id="fracc-num-int"
            etiqueta={t('altaFraccionamiento.numeroInterior')}
            error={errors.domicilio?.numeroInterior?.message}
          >
            <Input
              id="fracc-num-int"
              maxLength={20}
              autoComplete="off"
              {...formulario.register('domicilio.numeroInterior')}
            />
          </Campo>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          id="fracc-colonia"
          etiqueta={t('altaFraccionamiento.colonia')}
          error={errors.domicilio?.colonia?.message}
          requerido
        >
          <Input
            id="fracc-colonia"
            maxLength={120}
            autoComplete="off"
            {...formulario.register('domicilio.colonia')}
          />
        </Campo>
        <Campo
          id="fracc-cp"
          etiqueta={t('altaFraccionamiento.codigoPostal')}
          error={errors.domicilio?.codigoPostal?.message}
          requerido
        >
          <Input
            id="fracc-cp"
            inputMode="numeric"
            maxLength={5}
            autoComplete="off"
            {...formulario.register('domicilio.codigoPostal')}
          />
        </Campo>
      </div>
    </>
  )
}

function CamposPrimerAdministrador({
  formulario,
}: {
  formulario: UseFormReturn<DatosAltaFraccionamientoContrato>
}) {
  const { t } = useTranslation('clientes')
  const { errors } = formulario.formState
  return (
    <div className="flex flex-col gap-3 border-t border-borde pt-4">
      <h3 className="text-sm font-semibold">{t('altaFraccionamiento.seccionAdministrador')}</h3>

      <Campo
        id="fracc-admin-nombre"
        etiqueta={t('altaFraccionamiento.adminNombre')}
        error={errors.administrador?.nombre?.message}
        requerido
      >
        <Input
          id="fracc-admin-nombre"
          maxLength={150}
          autoComplete="off"
          {...formulario.register('administrador.nombre')}
        />
      </Campo>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          id="fracc-admin-correo"
          etiqueta={t('altaFraccionamiento.adminCorreo')}
          error={errors.administrador?.correo?.message}
          requerido
        >
          <Input
            id="fracc-admin-correo"
            type="email"
            maxLength={254}
            autoComplete="off"
            spellCheck={false}
            {...formulario.register('administrador.correo')}
          />
        </Campo>
        <Campo
          id="fracc-admin-telefono"
          etiqueta={t('altaFraccionamiento.adminTelefono')}
          ayuda={t('altaFraccionamiento.telefonoAyuda')}
          error={errors.administrador?.telefono?.message}
          requerido
        >
          <Input
            id="fracc-admin-telefono"
            type="tel"
            inputMode="numeric"
            maxLength={10}
            autoComplete="off"
            {...formulario.register('administrador.telefono')}
          />
        </Campo>
      </div>

      <Controller
        control={formulario.control}
        name="puedeGestionarListaRestringida"
        render={({ field }) => (
          <div className="flex items-center gap-2.5">
            <Checkbox
              id="fracc-admin-lista-restringida"
              checked={field.value}
              onCheckedChange={(valor) => field.onChange(valor === true)}
            />
            <Label htmlFor="fracc-admin-lista-restringida" className="cursor-pointer font-normal">
              {t('altaFraccionamiento.listaRestringida')}
            </Label>
          </div>
        )}
      />
    </div>
  )
}
