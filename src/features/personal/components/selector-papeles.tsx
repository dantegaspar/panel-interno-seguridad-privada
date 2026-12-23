import { PAPELES, type Papel } from '@/entities/sesion/types'
import { useTranslation } from '@/lib/i18n'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'

interface SelectorPapelesProps {
  idPrefijo: string
  etiqueta: string
  ayuda?: string
  error?: string
  seleccionados: readonly Papel[]
  alCambiar: (papeles: Papel[]) => void
}

/** Grupo de casillas para elegir los papeles del personal; muestra los nombres de `shell:usuario.papeles.*`. */
export function SelectorPapeles({
  idPrefijo,
  etiqueta,
  ayuda,
  error,
  seleccionados,
  alCambiar,
}: SelectorPapelesProps) {
  const { t } = useTranslation('shell')

  function alternar(papel: Papel, marcado: boolean) {
    if (marcado) {
      if (seleccionados.includes(papel)) return
      alCambiar([...seleccionados, papel])
      return
    }
    alCambiar(seleccionados.filter((actual) => actual !== papel))
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-medium text-texto">
          {etiqueta}
          <span className="ml-0.5 text-danger" aria-hidden>
            *
          </span>
        </span>
        {ayuda && !error ? <span className="text-xs text-texto-tenue">{ayuda}</span> : null}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {PAPELES.map((papel) => {
          const id = `${idPrefijo}-${papel}`
          return (
            <div key={papel} className="flex items-center gap-2.5">
              <Checkbox
                id={id}
                checked={seleccionados.includes(papel)}
                onCheckedChange={(valor) => alternar(papel, valor === true)}
              />
              <Label htmlFor={id} className="cursor-pointer font-normal">
                {t(`usuario.papeles.${papel}`)}
              </Label>
            </div>
          )
        })}
      </div>
      {error ? (
        <p className="animate-error-entra text-xs text-danger-texto" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
