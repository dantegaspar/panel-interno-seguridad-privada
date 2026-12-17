import type { ReactNode } from 'react'

import { useTranslation } from '@/lib/i18n'
import { cn } from '@/utils/cn'
import { Alert } from '@/components/ui/alert'
import { FieldContext } from '@/components/ui/field-context'
import { Label } from '@/components/ui/label'

/** Sección de un formulario largo: título, ayuda y campos en rejilla. */
export function SeccionFormulario({
  titulo,
  descripcion,
  children,
  className,
}: {
  titulo: ReactNode
  descripcion?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section
      className={cn(
        'grid gap-4 border-b border-borde py-6 first:pt-0 last:border-0 md:grid-cols-[14rem_1fr]',
        className,
      )}
    >
      <div>
        <h2 className="text-sm font-semibold">{titulo}</h2>
        {descripcion ? <div className="mt-1 text-sm text-texto-suave">{descripcion}</div> : null}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  )
}

interface CampoProps {
  id: string
  etiqueta: ReactNode
  ayuda?: ReactNode
  error?: string
  requerido?: boolean
  children: ReactNode
  className?: string
}

function descripcionDelCampo(id: string, hayError: boolean, hayAyuda: boolean) {
  if (hayError) return `${id}-error`
  return hayAyuda ? `${id}-ayuda` : undefined
}

/** Campo con etiqueta, ayuda y error accesible. El control se pasa como hijo con el mismo `id`. */
export function Campo({ id, etiqueta, ayuda, error, requerido, children, className }: CampoProps) {
  const descripcionId = descripcionDelCampo(id, Boolean(error), Boolean(ayuda))
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <Label htmlFor={id}>
        {etiqueta}
        {requerido ? (
          <span className="ml-0.5 text-danger" aria-hidden>
            *
          </span>
        ) : null}
      </Label>
      <FieldContext.Provider
        value={{
          invalid: Boolean(error),
          descriptionId: descripcionId,
        }}
      >
        {/* La clase se agrega cuando llega el error: la sacudida corre una vez y señala el campo. */}
        <div className={cn(error && 'animate-campo-invalido')}>{children}</div>
      </FieldContext.Provider>
      {error && (
        <p id={`${id}-error`} className="animate-error-entra text-xs text-danger-texto" role="alert">
          {error}
        </p>
      )}
      {!error && ayuda && (
        <p id={`${id}-ayuda`} className="text-xs text-texto-tenue">
          {ayuda}
        </p>
      )}
    </div>
  )
}

export function ResumenErrores({ errores }: { errores: string[] }) {
  const { t } = useTranslation('patrones')
  if (errores.length === 0) return null
  return (
    <div
      role="alert"
      className="rounded-lg border border-danger/40 bg-danger-suave p-3 text-sm text-danger-texto"
    >
      <p className="font-semibold">{t('formulario.revisaCampos')}</p>
      <ul className="mt-1 list-disc pl-5">
        {errores.map((error) => (
          <li key={error}>{error}</li>
        ))}
      </ul>
    </div>
  )
}

interface PieFormularioProps {
  /** Error general de la operación, a la izquierda de los botones. */
  error?: string | null
  children: ReactNode
}

/** Pie de un formulario de página: el error general y las acciones alineadas a la derecha. */
export function PieFormulario({ error, children }: PieFormularioProps) {
  return (
    <footer className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-end">
      {error ? (
        <Alert tone="danger" className="sm:mr-auto sm:w-auto">
          {error}
        </Alert>
      ) : null}
      {children}
    </footer>
  )
}
