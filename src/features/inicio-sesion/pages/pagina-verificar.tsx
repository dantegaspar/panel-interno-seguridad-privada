import { zodResolver } from '@hookform/resolvers/zod'
import { getRouteApi, Link, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'

import { esquemaCodigoDobleFactor } from '@/entities/sesion/types'
import { getErrorMessage } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { cn } from '@/utils/cn'
import { safeRedirectTarget } from '@/utils/internal-path'
import { Alert } from '@/components/ui/alert'
import { Button, buttonVariants } from '@/components/ui/button'
import { CasillasCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { Campo } from '@/components/patterns/formulario'

import { AnuncioDeEspera } from '../components/anuncio-de-espera'
import { CLASES_ENLACE_INACTIVO } from '../components/enlace-inactivo'
import { MarcoInicioSesion } from '../components/marco-inicio-sesion'
import { useVerificarDobleFactor } from '../hooks/use-verificar-doble-factor'

const ruta = getRouteApi('/verificar')

export function PaginaVerificar() {
  const { t } = useTranslation('inicioSesion')
  const { volver } = ruta.useSearch()
  const navigate = useNavigate()
  const verificar = useVerificarDobleFactor()
  const formulario = useForm({
    resolver: zodResolver(esquemaCodigoDobleFactor),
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
    <MarcoInicioSesion titulo={t('verificar.titulo')} descripcion={t('verificar.descripcion')}>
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
          <Campo id="codigo" etiqueta={t('verificar.codigo')} error={errors.codigo?.message} requerido>
            <Controller
              control={formulario.control}
              name="codigo"
              render={({ field }) => (
                <CasillasCodigoAutenticador
                  ref={field.ref}
                  id="codigo"
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  // Con el último dígito se envía solo: un paso menos al entrar.
                  onComplete={() => void formulario.handleSubmit(enviar, descartarRechazo)()}
                  invalido={Boolean(errors.codigo)}
                />
              )}
            />
          </Campo>
          <Button type="submit" loading={isSubmitting} className="w-full">
            {t('verificar.verificar')}
          </Button>
          <Link
            to="/recuperacion"
            search={{ volver }}
            className={cn(buttonVariants({ variant: 'link', size: 'sm' }), CLASES_ENLACE_INACTIVO)}
            disabled={isSubmitting}
          >
            {t('verificar.usarRecuperacion')}
          </Link>
        </fieldset>
      </form>
    </MarcoInicioSesion>
  )
}
