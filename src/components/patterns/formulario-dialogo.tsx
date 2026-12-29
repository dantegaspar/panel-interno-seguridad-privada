import { useRef, type FormEvent, type ReactNode } from 'react'

import { useTranslation } from '@/lib/i18n'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

interface FormularioDialogoProps {
  titulo: ReactNode
  descripcion?: ReactNode
  /** Aviso previo a la acción (por ejemplo, que se trata del último administrador). */
  aviso?: ReactNode
  /** Error general de la operación (el de cada campo va en su `Campo`); con varios, uno por línea. */
  error?: string | null
  alCancelar: () => void
  /** Permite sustituir la etiqueta «Cancelar» (por ejemplo, «Continuar después» en un alta guiada). */
  etiquetaCancelar?: ReactNode
  etiquetaEnviar: ReactNode
  /** `peligro` para acciones que no se deshacen o restringen acceso. */
  varianteEnviar?: 'primario' | 'peligro'
  cargando?: boolean
  /** Todavía no se puede enviar y el diálogo ya dice por qué (por ejemplo, no hay nada que elegir). */
  envioDeshabilitado?: boolean
  /** Con `handleSubmit`, su promesa dice cuándo terminó de validar y arrancó la operación. */
  onSubmit: (evento: FormEvent<HTMLFormElement>) => unknown
  children: ReactNode
}

/**
 * Esqueleto de todo formulario en diálogo conectado a una mutación: cabecera, aviso opcional, error general,
 * campos y pie con Cancelar/Enviar. Nunca se cierra solo al enviar ni si el API rechaza; mientras envía bloquea
 * el formulario para evitar doble envío.
 */
export function FormularioDialogo({
  titulo,
  descripcion,
  aviso,
  error,
  alCancelar,
  etiquetaCancelar,
  etiquetaEnviar,
  varianteEnviar = 'primario',
  cargando = false,
  envioDeshabilitado = false,
  onSubmit,
  children,
}: FormularioDialogoProps) {
  const { t } = useTranslation('comun')

  // Dos clics antes de que React deshabilite el botón mandarían la operación dos veces.
  const enviandoRef = useRef(false)

  function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    if (cargando || envioDeshabilitado || enviandoRef.current) {
      evento.preventDefault()
      return
    }
    enviandoRef.current = true
    // Se libera después del render que deshabilita el botón, o enseguida si un campo no es válido.
    void Promise.resolve(onSubmit(evento)).finally(() =>
      setTimeout(() => {
        enviandoRef.current = false
      }),
    )
  }

  return (
    <form onSubmit={manejarEnvio} className="flex flex-col gap-4" noValidate>
      <DialogHeader>
        <DialogTitle className="pr-8 leading-snug">{titulo}</DialogTitle>
        {descripcion ? <DialogDescription>{descripcion}</DialogDescription> : null}
      </DialogHeader>

      {aviso}

      {error ? (
        <Alert tone="danger" className="whitespace-pre-line">
          {error}
        </Alert>
      ) : null}

      <fieldset disabled={cargando} aria-busy={cargando || undefined} className="flex min-w-0 flex-col gap-4">
        {children}

        <DialogFooter>
          <Button type="button" variant="secondary" onClick={alCancelar}>
            {etiquetaCancelar ?? t('acciones.cancelar')}
          </Button>
          <Button
            type="submit"
            variant={varianteEnviar === 'peligro' ? 'danger' : 'primary'}
            loading={cargando}
            disabled={envioDeshabilitado}
          >
            {etiquetaEnviar}
          </Button>
        </DialogFooter>
      </fieldset>
    </form>
  )
}
