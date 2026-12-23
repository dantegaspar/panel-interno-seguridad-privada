import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'

import { esquemaCorreo } from '@/entities/sesion/types'
import { getErrorMessage } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { cn } from '@/utils/cn'
import { Alert } from '@/components/ui/alert'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Campo } from '@/components/patterns/formulario'

import { CLASES_ENLACE_INACTIVO } from '../components/enlace-inactivo'
import { MarcoInicioSesion } from '../components/marco-inicio-sesion'
import { useSolicitarRestablecimiento } from '../hooks/use-solicitar-restablecimiento'

/**
 * «Olvidé mi contraseña»: pide el correo para enviar el enlace de restablecimiento.
 *
 * Al enviar se muestra el mensaje del backend, que es el mismo exista o no la cuenta.
 */
export function PaginaOlvidoContrasena() {
  const { t } = useTranslation('inicioSesion')
  const solicitar = useSolicitarRestablecimiento()
  const formulario = useForm({
    resolver: zodResolver(esquemaCorreo),
    defaultValues: { correo: '' },
  })
  const { errors, isSubmitting } = formulario.formState

  async function enviar({ correo }: { correo: string }) {
    try {
      await solicitar.mutateAsync(correo)
    } catch {
      return // El error se muestra con `solicitar.error`.
    }
  }

  const descartarRechazo = () => solicitar.reset()

  return (
    <MarcoInicioSesion titulo={t('olvido.titulo')} descripcion={t('olvido.descripcion')}>
      <form
        onSubmit={formulario.handleSubmit(enviar, descartarRechazo)}
        className="flex flex-col gap-4"
        noValidate
      >
        {solicitar.error && <Alert tone="danger">{getErrorMessage(solicitar.error)}</Alert>}
        {solicitar.data && <Alert tone="success">{solicitar.data.mensaje}</Alert>}
        <fieldset
          disabled={isSubmitting}
          aria-busy={isSubmitting || undefined}
          className="flex min-w-0 flex-col gap-4"
        >
          <Campo id="correo-olvido" etiqueta={t('olvido.correo')} error={errors.correo?.message} requerido>
            <Input
              id="correo-olvido"
              type="email"
              autoComplete="username"
              spellCheck={false}
              autoCapitalize="none"
              aria-invalid={Boolean(errors.correo) || undefined}
              {...formulario.register('correo')}
            />
          </Campo>
          <Button type="submit" loading={isSubmitting} className="w-full">
            {t('olvido.enviar')}
          </Button>
          <Link
            to="/ingresar"
            disabled={isSubmitting}
            className={cn(buttonVariants({ variant: 'link', size: 'sm' }), CLASES_ENLACE_INACTIVO)}
          >
            {t('olvido.volver')}
          </Link>
        </fieldset>
      </form>
    </MarcoInicioSesion>
  )
}
