import { zodResolver } from '@hookform/resolvers/zod'
import { getRouteApi, Link, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'

import { esquemaCredenciales, type Credenciales } from '@/entities/sesion/types'
import { getErrorMessage } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { cn } from '@/utils/cn'
import { safeRedirectTarget } from '@/utils/internal-path'
import { Alert } from '@/components/ui/alert'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Campo } from '@/components/patterns/formulario'

import { AnuncioDeEspera } from '../components/anuncio-de-espera'
import { CLASES_ENLACE_INACTIVO } from '../components/enlace-inactivo'
import { MarcoInicioSesion } from '../components/marco-inicio-sesion'
import { useIngresar } from '../hooks/use-ingresar'

const ruta = getRouteApi('/ingresar')

export function PaginaIngresar() {
  const { t } = useTranslation('inicioSesion')
  const { volver, sesionTerminada } = ruta.useSearch()
  const navigate = useNavigate()
  const ingresar = useIngresar()
  const formulario = useForm<Credenciales>({
    resolver: zodResolver(esquemaCredenciales),
    defaultValues: { correo: '', contrasena: '' },
  })
  const { errors, isSubmitting } = formulario.formState
  const { setFocus } = formulario

  // Un campo inactivo pierde el foco: al fallar, vuelve a la contraseña para corregirla.
  useEffect(() => {
    if (!isSubmitting && ingresar.isError) setFocus('contrasena')
  }, [isSubmitting, ingresar.isError, setFocus])

  /**
   * El formulario queda inactivo (y el botón en espera) hasta que la navegación termina, no solo hasta que
   * responde el API: `isSubmitting` abarca toda esta función.
   */
  async function enviar(credenciales: Credenciales) {
    let respuesta
    try {
      respuesta = await ingresar.mutateAsync(credenciales)
    } catch {
      return // El error se muestra con `ingresar.error`.
    }
    // Sin autenticador dado de alta, primero se configura; el alta tiene prioridad sobre la verificación.
    if (respuesta.requiereAltaDobleFactor) await navigate({ to: '/doble-factor', search: { volver } })
    else if (respuesta.requiereDobleFactor) await navigate({ to: '/verificar', search: { volver } })
    else await navigate({ href: safeRedirectTarget(volver) })
  }

  // Si el envío no pasa la validación, el rechazo anterior ya no dice nada de lo que hay escrito, y dejarlo
  // haría competir su foco con el del campo que falta.
  const descartarRechazo = () => ingresar.reset()
  const mensajeError = ingresar.error ? getErrorMessage(ingresar.error) : null

  return (
    <MarcoInicioSesion titulo={t('ingresar.titulo')} descripcion={t('ingresar.descripcion')}>
      <form
        onSubmit={formulario.handleSubmit(enviar, descartarRechazo)}
        className="flex flex-col gap-4"
        noValidate
      >
        <AnuncioDeEspera texto={isSubmitting ? t('espera.ingresando') : null} />
        {sesionTerminada && (
          <Alert tone="alert" title={t('ingresar.sesionTerminada.titulo')}>
            {t('ingresar.sesionTerminada.detalle')}
          </Alert>
        )}
        {mensajeError && <Alert tone="danger">{mensajeError}</Alert>}
        <fieldset
          disabled={isSubmitting}
          aria-busy={isSubmitting || undefined}
          className="flex min-w-0 flex-col gap-4"
        >
          <Campo id="correo" etiqueta={t('ingresar.correo')} error={errors.correo?.message} requerido>
            <Input
              id="correo"
              spellCheck={false}
              autoCapitalize="none"
              type="email"
              autoComplete="username"
              {...formulario.register('correo')}
            />
          </Campo>
          <Campo
            id="contrasena"
            etiqueta={t('ingresar.contrasena')}
            error={errors.contrasena?.message}
            requerido
          >
            <Input
              id="contrasena"
              type="password"
              autoComplete="current-password"
              {...formulario.register('contrasena')}
            />
          </Campo>
          <Button type="submit" loading={isSubmitting} className="w-full">
            {t('ingresar.continuar')}
          </Button>
          <Link
            to="/olvido"
            disabled={isSubmitting}
            className={cn(buttonVariants({ variant: 'link', size: 'sm' }), CLASES_ENLACE_INACTIVO)}
          >
            {t('ingresar.olvidoContrasena')}
          </Link>
        </fieldset>
      </form>
    </MarcoInicioSesion>
  )
}
