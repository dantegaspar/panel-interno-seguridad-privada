import { zodResolver } from '@hookform/resolvers/zod'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'

import { esquemaCredenciales, type Credenciales } from '@/entities/sesion/types'
import { getErrorMessage } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { safeRedirectTarget } from '@/utils/internal-path'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Campo } from '@/components/patterns/formulario'

import { AnuncioDeEspera } from '../components/anuncio-de-espera'
import { MarcoInicioSesion } from '../components/marco-inicio-sesion'
import { useIngresar } from '../hooks/use-ingresar'

const ruta = getRouteApi('/acceso/ingresar')

export function PaginaIngresar() {
  const { t } = useTranslation('inicioSesion')
  const { redirigirA, sesionTerminada } = ruta.useSearch()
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

  async function enviar(credenciales: Credenciales) {
    let respuesta
    try {
      respuesta = await ingresar.mutateAsync(credenciales)
    } catch {
      return // El error se muestra con `ingresar.error`.
    }
    // El alta del autenticador (`requiereAltaDobleFactor`) se agrega con su pantalla, tomada de panel-admin.
    if (respuesta.requiereDobleFactor) await navigate({ to: '/acceso/verificar', search: { redirigirA } })
    else await navigate({ href: safeRedirectTarget(redirigirA) })
  }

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
        </fieldset>
      </form>
    </MarcoInicioSesion>
  )
}
