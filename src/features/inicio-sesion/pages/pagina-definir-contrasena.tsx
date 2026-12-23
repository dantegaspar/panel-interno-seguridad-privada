import { zodResolver } from '@hookform/resolvers/zod'
import { getRouteApi, Link, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'

import { esquemaNuevaContrasena, type NuevaContrasena } from '@/entities/sesion/types'
import { ApiError, getErrorMessage } from '@/lib/api/client'
import { classifyError } from '@/lib/api/errors'
import { useTranslation } from '@/lib/i18n'
import { Alert } from '@/components/ui/alert'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Campo } from '@/components/patterns/formulario'

import { MarcoInicioSesion } from '../components/marco-inicio-sesion'
import { RequisitosContrasena } from '../components/requisitos-contrasena'
import { useDefinirContrasena } from '../hooks/use-definir-contrasena'

const ruta = getRouteApi('/definir-contrasena')

const CAMPOS_FORMULARIO = new Set<keyof NuevaContrasena>(['contrasena', 'contrasenaConfirmacion'])

/** Reparte los `errores` del API entre los dos campos de contraseña y el aviso general. */
function repartirErroresDefinirContrasena(error: unknown) {
  const porCampo = new Map<keyof NuevaContrasena, string>()
  const generales: string[] = []
  const violaciones = error instanceof ApiError && classifyError(error) === 'api' ? error.fieldErrors : []
  if (error && violaciones.length === 0) generales.push(getErrorMessage(error))
  for (const { campo, mensaje } of violaciones) {
    if (CAMPOS_FORMULARIO.has(campo as keyof NuevaContrasena)) {
      const campoFormulario = campo as keyof NuevaContrasena
      if (!porCampo.has(campoFormulario)) porCampo.set(campoFormulario, mensaje)
    } else {
      generales.push(mensaje)
    }
  }
  return { porCampo, generales }
}

/**
 * Definir o restablecer la contraseña. Es la pantalla del enlace que llega por correo,
 * tanto para el primer acceso del personal como para restablecerla.
 *
 * El `token` y el `correo` vienen en la URL del enlace; al guardar se envía al login.
 */
export function PaginaDefinirContrasena() {
  const { t } = useTranslation('inicioSesion')
  const { token, correo } = ruta.useSearch()
  const navigate = useNavigate()
  const definir = useDefinirContrasena()
  const formulario = useForm<NuevaContrasena>({
    resolver: zodResolver(esquemaNuevaContrasena),
    defaultValues: { contrasena: '', contrasenaConfirmacion: '' },
  })
  const { errors, isSubmitting } = formulario.formState
  const { setFocus } = formulario
  const contrasena = useWatch({ control: formulario.control, name: 'contrasena' })

  // Un campo inactivo pierde el foco: al fallar, vuelve al primer campo con error.
  useEffect(() => {
    if (isSubmitting || !definir.isError) return
    if (errors.contrasenaConfirmacion && !errors.contrasena) setFocus('contrasenaConfirmacion')
    else setFocus('contrasena')
  }, [isSubmitting, definir.isError, errors.contrasena, errors.contrasenaConfirmacion, setFocus])

  if (!token || !correo) {
    return (
      <MarcoInicioSesion titulo={t('definir.titulo')}>
        <div className="flex flex-col gap-4">
          <Alert tone="danger">{t('definir.enlaceInvalido')}</Alert>
          <Link to="/olvido" className={buttonVariants({ variant: 'secondary' })}>
            {t('definir.pedirOtroEnlace')}
          </Link>
        </div>
      </MarcoInicioSesion>
    )
  }

  async function enviar(datos: NuevaContrasena) {
    if (!token || !correo) return
    try {
      await definir.mutateAsync({ token, correo, ...datos })
    } catch (error) {
      const { porCampo } = repartirErroresDefinirContrasena(error)
      for (const [campo, mensaje] of porCampo) formulario.setError(campo, { message: mensaje })
      return
    }
    toast.success(t('definir.guardada'))
    await navigate({ to: '/ingresar', replace: true })
  }

  const descartarRechazo = () => definir.reset()
  const errorGeneral = repartirErroresDefinirContrasena(definir.error).generales.join('\n')

  return (
    <MarcoInicioSesion titulo={t('definir.titulo')}>
      <form
        onSubmit={formulario.handleSubmit(enviar, descartarRechazo)}
        className="flex flex-col gap-4"
        noValidate
      >
        {errorGeneral ? (
          <Alert tone="danger" className="whitespace-pre-line">
            {errorGeneral}
          </Alert>
        ) : null}
        {/* Campo oculto para que el gestor de contraseñas asocie la nueva a la cuenta correcta. */}
        <input type="email" name="correo" value={correo} autoComplete="username" readOnly hidden />
        <fieldset
          disabled={isSubmitting}
          aria-busy={isSubmitting || undefined}
          className="flex min-w-0 flex-col gap-4"
        >
          <Campo
            id="contrasena-nueva"
            etiqueta={t('definir.contrasena')}
            error={errors.contrasena?.message}
            requerido
          >
            <Input
              id="contrasena-nueva"
              type="password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.contrasena) || undefined}
              {...formulario.register('contrasena')}
            />
          </Campo>
          <Campo
            id="contrasena-confirmacion"
            etiqueta={t('definir.confirmacion')}
            error={errors.contrasenaConfirmacion?.message}
            requerido
          >
            <Input
              id="contrasena-confirmacion"
              type="password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.contrasenaConfirmacion) || undefined}
              {...formulario.register('contrasenaConfirmacion')}
            />
          </Campo>
          <RequisitosContrasena contrasena={contrasena} />
          <Button type="submit" loading={isSubmitting} className="w-full">
            {t('definir.guardar')}
          </Button>
        </fieldset>
      </form>
    </MarcoInicioSesion>
  )
}
