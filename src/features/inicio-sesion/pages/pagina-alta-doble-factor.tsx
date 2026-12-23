import { zodResolver } from '@hookform/resolvers/zod'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'

import { esquemaCodigoDobleFactor } from '@/entities/sesion/types'
import { getErrorMessage } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { cn } from '@/utils/cn'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { CasillasCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { Campo } from '@/components/patterns/formulario'

import { AnuncioDeEspera } from '../components/anuncio-de-espera'
import { MarcadorQr } from '../components/marcador-qr'
import { MarcoInicioSesion } from '../components/marco-inicio-sesion'
import { useAltaDobleFactor } from '../hooks/use-alta-doble-factor'
import { useConfirmarDobleFactor } from '../hooks/use-confirmar-doble-factor'

const ruta = getRouteApi('/doble-factor')

/** Agrupa la clave en bloques de 4 caracteres para que sea fácil de capturar a mano. */
function agruparClave(secreto: string) {
  return secreto.match(/.{1,4}/g)?.join(' ') ?? secreto
}

/** Alta del 2FA: pide el secreto al entrar, muestra el QR y la clave, y confirma con el primer código. */
export function PaginaAltaDobleFactor() {
  const { t } = useTranslation('inicioSesion')
  const { volver } = ruta.useSearch()
  const alta = useAltaDobleFactor()
  const confirmar = useConfirmarDobleFactor()
  const navigate = useNavigate()
  const formulario = useForm({
    resolver: zodResolver(esquemaCodigoDobleFactor),
    defaultValues: { codigo: '' },
  })
  const { errors, isSubmitting } = formulario.formState
  const { setFocus } = formulario

  // Un campo inactivo pierde el foco: al fallar, vuelve al código para corregirlo.
  useEffect(() => {
    if (!isSubmitting && confirmar.isError) setFocus('codigo')
  }, [isSubmitting, confirmar.isError, setFocus])

  /**
   * El formulario queda inactivo (y el botón en espera) hasta que la navegación termina, no solo hasta que
   * responde el API: `isSubmitting` abarca toda esta función.
   */
  async function enviar({ codigo }: { codigo: string }) {
    try {
      await confirmar.mutateAsync(codigo)
    } catch {
      return // El error se muestra con `confirmar.error`.
    }
    await navigate({ to: '/codigos-recuperacion', search: { volver } })
  }

  // Si el envío no pasa la validación, el rechazo anterior ya no dice nada de lo que hay escrito, y dejarlo
  // haría competir su foco con el del campo que falta.
  const descartarRechazo = () => confirmar.reset()

  const error = alta.error ?? confirmar.error
  return (
    <MarcoInicioSesion titulo={t('altaDobleFactor.titulo')} descripcion={t('altaDobleFactor.descripcion')}>
      <div className="flex flex-col gap-6">
        {error && <Alert tone="danger">{getErrorMessage(error)}</Alert>}
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium">{t('altaDobleFactor.paso1')}</h2>
          <p className="text-xs text-texto-suave">{t('altaDobleFactor.aplicaciones')}</p>
          <MarcadorQr valor={alta.data?.otpauthUri} />
          <p className="text-xs text-texto-suave">{t('altaDobleFactor.sinCamara')}</p>
          <p
            className={cn(
              'rounded-lg border border-borde bg-fondo px-3 py-2 text-center font-mono text-sm tracking-widest',
              alta.data ? 'text-texto' : 'text-texto-tenue',
            )}
          >
            <span className="sr-only">{t('altaDobleFactor.clave')}: </span>
            {alta.data ? (
              <span className="select-all">{agruparClave(alta.data.secreto)}</span>
            ) : (
              t('altaDobleFactor.marcadorClave')
            )}
          </p>
        </section>
        <form
          onSubmit={formulario.handleSubmit(enviar, descartarRechazo)}
          className="flex flex-col gap-4"
          aria-labelledby="titulo-paso-2"
          noValidate
        >
          <h2 id="titulo-paso-2" className="text-sm font-medium">
            {t('altaDobleFactor.paso2')}
          </h2>
          <AnuncioDeEspera texto={isSubmitting ? t('espera.verificando') : null} />
          <fieldset
            disabled={isSubmitting}
            aria-busy={isSubmitting || undefined}
            className="flex min-w-0 flex-col gap-4"
          >
            <Campo
              id="codigo-alta"
              etiqueta={t('altaDobleFactor.codigo')}
              error={errors.codigo?.message}
              requerido
            >
              <Controller
                control={formulario.control}
                name="codigo"
                render={({ field }) => (
                  <CasillasCodigoAutenticador
                    ref={field.ref}
                    id="codigo-alta"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    onComplete={() => void formulario.handleSubmit(enviar, descartarRechazo)()}
                    invalido={Boolean(errors.codigo)}
                  />
                )}
              />
            </Campo>
            <Button type="submit" loading={isSubmitting} disabled={!alta.data} className="w-full">
              {t('altaDobleFactor.confirmar')}
            </Button>
          </fieldset>
        </form>
      </div>
    </MarcoInicioSesion>
  )
}
