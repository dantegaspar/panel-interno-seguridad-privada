import { useId, useState } from 'react'

import { useTranslation } from '@/lib/i18n'
import type { AclaracionMaqueta } from '@/mocks/pantallas/jornada'
import { formatDate } from '@/utils/format'
import { Textarea } from '@/components/ui/input'
import { Campo } from '@/components/patterns/formulario'
import { DialogoFormulario, useAvisoMaqueta } from '@/components/patterns/interacciones-maqueta'

type Decision = 'aprobar' | 'rechazar'
const DECISIONES: readonly Decision[] = ['aprobar', 'rechazar']

/** Coordinación aprueba o rechaza lo que pide el guardia; rechazar exige explicarle por qué. */
export function DialogoResolver({
  aclaracion,
  alCerrar,
}: {
  aclaracion: AclaracionMaqueta | null
  alCerrar: () => void
}) {
  const { t } = useTranslation('jornada')
  const avisar = useAvisoMaqueta()
  const id = useId()
  const [decision, setDecision] = useState<Decision>('aprobar')
  const [nota, setNota] = useState('')
  const [error, setError] = useState<string | undefined>()

  function cambiar(abierto: boolean) {
    if (abierto) return
    setDecision('aprobar')
    setNota('')
    setError(undefined)
    alCerrar()
  }

  function guardar() {
    if (!aclaracion) return false
    if (decision === 'rechazar' && !nota.trim()) {
      setError(t('resolver.notaRequerida'))
      return false
    }
    const guardia = aclaracion.guardia
    avisar(
      decision === 'aprobar' ? t('resolver.aprobada', { guardia }) : t('resolver.rechazada', { guardia }),
    )
    cambiar(false)
    return true
  }

  return (
    <DialogoFormulario
      abierto={aclaracion !== null}
      alCambiar={cambiar}
      titulo={aclaracion ? t('resolver.titulo', { guardia: aclaracion.guardia }) : ''}
      textoGuardar={t('resolver.guardar')}
      alGuardar={guardar}
    >
      {aclaracion ? (
        <blockquote className="border-l-2 border-marca pl-3 text-sm">
          <p className="text-xs text-texto-tenue">
            {t('resolver.solicitud')} · {formatDate(aclaracion.fecha)}
          </p>
          <p className="mt-1">{aclaracion.solicitud}</p>
        </blockquote>
      ) : null}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">{t('resolver.decision')}</legend>
        {DECISIONES.map((opcion) => (
          <div
            key={opcion}
            className="relative flex items-start gap-3 rounded-lg border border-borde p-3 has-checked:border-marca has-checked:bg-marca-suave"
          >
            <input
              id={`${id}-${opcion}`}
              type="radio"
              name={`${id}-decision`}
              value={opcion}
              checked={decision === opcion}
              onChange={() => setDecision(opcion)}
              className="mt-0.5 size-4 accent-marca"
            />
            <label
              htmlFor={`${id}-${opcion}`}
              className="flex cursor-pointer flex-col gap-0.5 text-sm font-medium after:absolute after:inset-0"
            >
              {t(`resolver.${opcion}`)}
              <span className="text-xs font-normal text-texto-suave">{t(`resolver.${opcion}Ayuda`)}</span>
            </label>
          </div>
        ))}
      </fieldset>
      <Campo
        id={`${id}-nota`}
        etiqueta={t('resolver.nota')}
        error={error}
        requerido={decision === 'rechazar'}
      >
        <Textarea
          id={`${id}-nota`}
          rows={3}
          value={nota}
          onChange={(evento) => setNota(evento.target.value)}
        />
      </Campo>
    </DialogoFormulario>
  )
}
