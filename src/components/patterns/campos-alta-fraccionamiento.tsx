import { Controller, useWatch, type UseFormReturn } from 'react-hook-form'

import type { DatosAltaFraccionamientoContrato } from '@/entities/cliente/types'
import { useTranslation } from '@/lib/i18n'
import { ENTIDADES_FEDERATIVAS, ZONAS_HORARIAS_MX } from '@/utils/entidades-federativas'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import { Campo } from '@/components/patterns/formulario'

export interface ContactoAdministradorSugerido {
  nombre: string
  correo: string
  /** Teléfono ya preparado en 10 dígitos nacionales para el campo del formulario. */
  telefono: string
}

/** Secciones de domicilio y primer administrador compartidas entre clientes y fraccionamientos. */
export function CamposAltaFraccionamiento({
  formulario,
  contactoCliente,
}: {
  formulario: UseFormReturn<DatosAltaFraccionamientoContrato>
  contactoCliente?: ContactoAdministradorSugerido
}) {
  return (
    <>
      <CamposDomicilioFraccionamiento formulario={formulario} />
      <CamposPrimerAdministrador formulario={formulario} contactoCliente={contactoCliente} />
    </>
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
        <Controller
          control={formulario.control}
          name="domicilio.entidadFederativaClave"
          render={({ field }) => (
            <Campo
              id="fracc-entidad"
              etiqueta={t('altaFraccionamiento.entidad')}
              error={errors.domicilio?.entidadFederativaClave?.message}
              requerido
            >
              <Select name={field.name} value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="fracc-entidad" ref={field.ref} onBlur={field.onBlur}>
                  <SelectValue placeholder={t('altaFraccionamiento.elegirEntidad')} />
                </SelectTrigger>
                <SelectContent>
                  {ENTIDADES_FEDERATIVAS.map((entidad) => (
                    <SelectItem key={entidad.clave} value={entidad.clave}>
                      {entidad.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Campo>
          )}
        />
      </div>

      <Controller
        control={formulario.control}
        name="zonaHoraria"
        render={({ field }) => (
          <Campo
            id="fracc-zona-horaria"
            etiqueta={t('altaFraccionamiento.zonaHoraria')}
            error={errors.zonaHoraria?.message}
          >
            <Select
              name={field.name}
              value={valorParaSelect(field.value)}
              onValueChange={(valor) => field.onChange(valorDesdeSelect(valor))}
            >
              <SelectTrigger id="fracc-zona-horaria" ref={field.ref} onBlur={field.onBlur}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={VALOR_SELECT_VACIO}>
                  {t('altaFraccionamiento.zonaHorariaDefecto')}
                </SelectItem>
                {ZONAS_HORARIAS_MX.map((zona) => (
                  <SelectItem key={zona} value={zona}>
                    {zona}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
        )}
      />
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
      <Campo
        id="fracc-calle"
        etiqueta={t('altaFraccionamiento.calle')}
        error={errors.domicilio?.calle?.message}
        requerido
      >
        <Input
          id="fracc-calle"
          maxLength={150}
          autoComplete="off"
          {...formulario.register('domicilio.calle')}
        />
      </Campo>

      <div className="grid gap-4 sm:grid-cols-2">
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
  contactoCliente,
}: {
  formulario: UseFormReturn<DatosAltaFraccionamientoContrato>
  contactoCliente?: ContactoAdministradorSugerido
}) {
  const { t } = useTranslation('clientes')
  const { errors } = formulario.formState
  const [nombreAdmin, correoAdmin, telefonoAdmin] = useWatch({
    control: formulario.control,
    name: ['administrador.nombre', 'administrador.correo', 'administrador.telefono'],
  })

  // Se deduce de los valores actuales para desmarcarse sola si la persona edita algún campo.
  const usandoContacto = Boolean(
    contactoCliente &&
    nombreAdmin === contactoCliente.nombre &&
    correoAdmin === contactoCliente.correo &&
    telefonoAdmin === contactoCliente.telefono,
  )

  function alternarContactoCliente(marcado: boolean) {
    if (!contactoCliente) return
    if (marcado) {
      formulario.setValue('administrador.nombre', contactoCliente.nombre, {
        shouldDirty: true,
        shouldValidate: true,
      })
      formulario.setValue('administrador.correo', contactoCliente.correo, {
        shouldDirty: true,
        shouldValidate: true,
      })
      formulario.setValue('administrador.telefono', contactoCliente.telefono, {
        shouldDirty: true,
        shouldValidate: true,
      })
      return
    }
    formulario.setValue('administrador.nombre', '', { shouldDirty: true })
    formulario.setValue('administrador.correo', '', { shouldDirty: true })
    formulario.setValue('administrador.telefono', '', { shouldDirty: true })
  }

  return (
    <div className="flex flex-col gap-3 border-t border-borde pt-4">
      <h3 className="text-sm font-semibold">{t('altaFraccionamiento.seccionAdministrador')}</h3>

      {contactoCliente ? (
        <div className="flex min-h-11 items-center gap-2.5 sm:min-h-0 sm:py-0.5">
          <Checkbox
            id="fracc-usar-contacto-cliente"
            checked={usandoContacto}
            onCheckedChange={(valor) => alternarContactoCliente(valor === true)}
          />
          <Label htmlFor="fracc-usar-contacto-cliente" className="cursor-pointer py-2 font-normal sm:py-0">
            {t('altaFraccionamiento.usarContactoCliente')}
          </Label>
        </div>
      ) : null}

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
          <div className="flex min-h-11 items-center gap-2.5 sm:min-h-0 sm:py-0.5">
            <Checkbox
              id="fracc-admin-lista-restringida"
              checked={field.value}
              onCheckedChange={(valor) => field.onChange(valor === true)}
            />
            <Label
              htmlFor="fracc-admin-lista-restringida"
              className="cursor-pointer py-2 font-normal sm:py-0"
            >
              {t('altaFraccionamiento.listaRestringida')}
            </Label>
          </div>
        )}
      />
    </div>
  )
}
