import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useDarDeAltaGuardiaEmpresa } from '@/entities/guardia-empresa/hooks/use-guardia-empresa'
import {
  esquemaAltaGuardiaEmpresa,
  type DatosAltaGuardiaEmpresa,
  type FichaGuardiaEmpresa,
} from '@/entities/guardia-empresa/types'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosAltaGuardiaEmpresa> = {
  fields: [
    'numeroEmpleado',
    'nombre',
    'telefono',
    'fechaAltaLaboral',
    'curp',
    'puesto',
    'fechaAceptacionRegistro',
    'codigo',
  ],
}

interface DialogoAltaGuardiaProps {
  abierto: boolean
  alCerrar: () => void
  alAsignarAhora: (guardia: FichaGuardiaEmpresa) => void
}

/** Diálogo para dar de alta un guardia en la plantilla y ofrecer asignarlo al terminar. */
export function DialogoAltaGuardia({ abierto, alCerrar, alAsignarAhora }: DialogoAltaGuardiaProps) {
  return (
    <Dialog open={abierto} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        {abierto ? <ContenidoAltaGuardia alCerrar={alCerrar} alAsignarAhora={alAsignarAhora} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function ContenidoAltaGuardia({
  alCerrar,
  alAsignarAhora,
}: {
  alCerrar: () => void
  alAsignarAhora: (guardia: FichaGuardiaEmpresa) => void
}) {
  // Se reinicia al cerrar el diálogo para que la siguiente alta siempre empiece con el formulario limpio.
  const [guardiaRegistrado, setGuardiaRegistrado] = useState<FichaGuardiaEmpresa | null>(null)

  if (guardiaRegistrado) {
    return (
      <ExitoAltaGuardia
        guardia={guardiaRegistrado}
        alAsignarAhora={() => alAsignarAhora(guardiaRegistrado)}
        alCerrar={alCerrar}
      />
    )
  }

  return <FormularioAltaGuardia alCerrar={alCerrar} alRegistrar={setGuardiaRegistrado} />
}

function ExitoAltaGuardia({
  guardia,
  alAsignarAhora,
  alCerrar,
}: {
  guardia: FichaGuardiaEmpresa
  alAsignarAhora: () => void
  alCerrar: () => void
}) {
  const { t } = useTranslation('guardias')

  return (
    <div className="flex flex-col gap-5">
      <DialogHeader>
        <div className="mb-1 flex size-10 items-center justify-center rounded-full bg-success-suave text-success-texto">
          <CheckCircle2 className="size-5" aria-hidden />
        </div>
        <DialogTitle className="pr-8 leading-snug">{t('alta.exitoTitulo')}</DialogTitle>
        <DialogDescription>
          {t('alta.exitoDescripcion', {
            nombre: guardia.nombre,
            numeroEmpleado: guardia.numeroEmpleado,
          })}
        </DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <Button type="button" variant="secondary" className="max-sm:min-h-12" onClick={alCerrar}>
          {t('alta.masTarde')}
        </Button>
        <Button type="button" className="max-sm:min-h-12" onClick={alAsignarAhora}>
          {t('alta.asignarAhora')}
        </Button>
      </DialogFooter>
    </div>
  )
}

function FormularioAltaGuardia({
  alCerrar,
  alRegistrar,
}: {
  alCerrar: () => void
  alRegistrar: (guardia: FichaGuardiaEmpresa) => void
}) {
  const { t } = useTranslation('guardias')
  const alta = useDarDeAltaGuardiaEmpresa()
  const formulario = useForm<DatosAltaGuardiaEmpresa>({
    resolver: zodResolver(esquemaAltaGuardiaEmpresa),
    defaultValues: {
      numeroEmpleado: '',
      nombre: '',
      telefono: '',
      fechaAltaLaboral: '',
      curp: '',
      puesto: '',
      fechaAceptacionRegistro: '',
      codigo: '',
    },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, alta, OPCIONES_ERRORES)

  function enviar(datos: DatosAltaGuardiaEmpresa) {
    if (alta.isPending) return
    alta.mutate(datos, {
      onSuccess: (guardia) => {
        toast.success(t('alta.toastTitulo', { nombre: guardia.nombre }))
        alta.reset()
        alRegistrar(guardia)
      },
    })
  }

  return (
    <FormularioDialogo
      titulo={t('alta.titulo')}
      descripcion={t('alta.descripcion')}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('alta.enviar')}
      cargando={alta.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          id="alta-guardia-numero-empleado"
          etiqueta={t('alta.numeroEmpleado')}
          ayuda={t('alta.numeroEmpleadoAyuda')}
          error={errors.numeroEmpleado?.message}
          requerido
        >
          <Input
            id="alta-guardia-numero-empleado"
            maxLength={20}
            autoComplete="off"
            {...formulario.register('numeroEmpleado')}
          />
        </Campo>

        <Campo
          id="alta-guardia-puesto"
          etiqueta={t('alta.puesto')}
          ayuda={t('alta.puestoAyuda')}
          error={errors.puesto?.message}
          requerido
        >
          <Input
            id="alta-guardia-puesto"
            maxLength={100}
            autoComplete="off"
            {...formulario.register('puesto')}
          />
        </Campo>
      </div>

      <Campo id="alta-guardia-nombre" etiqueta={t('alta.nombre')} error={errors.nombre?.message} requerido>
        <Input
          id="alta-guardia-nombre"
          maxLength={150}
          autoComplete="off"
          {...formulario.register('nombre')}
        />
      </Campo>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          id="alta-guardia-telefono"
          etiqueta={t('alta.telefono')}
          ayuda={t('alta.telefonoAyuda')}
          error={errors.telefono?.message}
          requerido
        >
          <Input
            id="alta-guardia-telefono"
            type="tel"
            inputMode="tel"
            autoComplete="off"
            placeholder="+525512345678"
            {...formulario.register('telefono')}
          />
        </Campo>

        <Campo
          id="alta-guardia-curp"
          etiqueta={t('alta.curp')}
          ayuda={t('alta.curpAyuda')}
          error={errors.curp?.message}
          requerido
        >
          <Input
            id="alta-guardia-curp"
            maxLength={18}
            autoComplete="off"
            spellCheck={false}
            className="uppercase"
            {...formulario.register('curp')}
          />
        </Campo>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          id="alta-guardia-fecha-alta"
          etiqueta={t('alta.fechaAltaLaboral')}
          error={errors.fechaAltaLaboral?.message}
          requerido
        >
          <Input id="alta-guardia-fecha-alta" type="date" {...formulario.register('fechaAltaLaboral')} />
        </Campo>

        <Campo
          id="alta-guardia-fecha-aceptacion"
          etiqueta={t('alta.fechaAceptacionRegistro')}
          ayuda={t('alta.fechaAceptacionRegistroAyuda')}
          error={errors.fechaAceptacionRegistro?.message}
        >
          <Input
            id="alta-guardia-fecha-aceptacion"
            type="date"
            {...formulario.register('fechaAceptacionRegistro')}
          />
        </Campo>
      </div>

      <CampoCodigoAutenticador
        registro={formulario.register('codigo')}
        error={errors.codigo?.message}
        etiqueta={t('codigo.etiqueta')}
        ayuda={t('codigo.ayuda')}
      />
    </FormularioDialogo>
  )
}
