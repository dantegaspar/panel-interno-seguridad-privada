import { zodResolver } from '@hookform/resolvers/zod'
import { getRouteApi, Link, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'

import { esquemaCodigoRecuperacion } from '@/entities/sesion/types'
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
import { useVerificarDobleFactor } from '../hooks/use-verificar-doble-factor'

const ruta = getRouteApi('/recuperacion')

/** Paso 2 con un código de recuperación en lugar del autenticador. Usa el mismo endpoint que el código de 6 dígitos. */
export function PaginaVerificarRecuperacion() {
  const { t } = useTranslation('inicioSesion')
  const { volver } = ruta.useSearch()
  const navigate = useNavigate()
  const verificar = useVerificarDobleFactor()
  const formulario = useForm({
    resolver: zodResolver(esquemaCodigoRecuperacion),
    defaultValues: { codigo: '' },
  })
  const { errors, isSubmitting } = formulario.formState
  const { setFocus } = formulario

  // Un campo inactivo pierde el foco: al fallar, vuelve al código para corregirlo.
  useEffect(() => {
    if (!isSubmitting && verificar.isError) setFocus('codigo')
  }, [isSubmitting, verificar.isError, setFocus])

  /**
   * El formulario queda inactivo (y el botón en espera) hasta que la navegación termina, no solo hasta que
   * responde el API: `isSubmitting` abarca toda esta función.
   */
  async function enviar({ codigo }: { codigo: string }) {
    try {
      await verificar.mutateAsync(codigo)
    } catch {
      return // El error se muestra con `verificar.error`.
    }
    await navigate({ href: safeRedirectTarget(volver) })
  }

  // Si el envío no pasa la validación, el rechazo anterior ya no dice nada de lo que hay escrito, y dejarlo
  // haría competir su foco con el del campo que falta.
  const descartarRechazo = () => verificar.reset()

  const mensajeError = verificar.error ? getErrorMessage(verificar.error) : null

  return (
    <MarcoInicioSesion titulo={t('recuperacion.titulo')} descripcion={t('recuperacion.descripcion')}>
      <form
        onSubmit={formulario.handleSubmit(enviar, descartarRechazo)}
        className="flex flex-col gap-4"
        noValidate
      >
        <AnuncioDeEspera texto={isSubmitting ? t('espera.verificando') : null} />
        {mensajeError && <Alert tone="danger">{mensajeError}</Alert>}
        <fieldset
          disabled={isSubmitting}
          aria-busy={isSubmitting || undefined}
          className="flex min-w-0 flex-col gap-4"
        >
          <Campo
            id="codigo-recuperacion"
            etiqueta={t('recuperacion.codigo')}
            error={errors.codigo?.message}
            requerido
          >
            <Input
              id="codigo-recuperacion"
              autoComplete="one-time-code"
              spellCheck={false}
              autoCapitalize="none"
              placeholder={t('recuperacion.ejemplo')}
              className="font-mono"
              aria-invalid={Boolean(errors.codigo) || undefined}
              {...formulario.register('codigo')}
            />
          </Campo>
          <Button type="submit" loading={isSubmitting} className="w-full">
            {t('recuperacion.verificar')}
          </Button>
          <Link
            to="/verificar"
            search={{ volver }}
            className={cn(buttonVariants({ variant: 'link', size: 'sm' }), CLASES_ENLACE_INACTIVO)}
            disabled={isSubmitting}
          >
            {t('recuperacion.usarAutenticador')}
          </Link>
        </fieldset>
      </form>
    </MarcoInicioSesion>
  )
}
