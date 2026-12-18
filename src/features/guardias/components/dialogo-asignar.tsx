import { useId, useState } from 'react'

import { useTranslation } from '@/lib/i18n'
import { GUARDIAS, type HuecoCobertura } from '@/mocks/pantallas/guardias'
import { formatDate } from '@/utils/format'
import { Checkbox } from '@/components/ui/checkbox'
import { NativeSelect } from '@/components/ui/input'
import { Campo } from '@/components/patterns/formulario'
import { DialogoFormulario, useAvisoMaqueta } from '@/components/patterns/interacciones-maqueta'

const DISPONIBLES = GUARDIAS.filter((guardia) => guardia.estado !== 'baja')

/** Cubre un hueco de la cobertura: elige al guardia y avisa por la app. Los libres van primero. */
export function DialogoAsignar({ hueco, alCerrar }: { hueco: HuecoCobertura | null; alCerrar: () => void }) {
  const { t } = useTranslation('guardias')
  const avisar = useAvisoMaqueta()
  const id = useId()
  const [guardia, setGuardia] = useState('')
  const [avisarGuardia, setAvisarGuardia] = useState(true)
  const [error, setError] = useState<string | undefined>()
  const ordenados = [...DISPONIBLES].sort((a, b) => Number(a.turnoHoy !== null) - Number(b.turnoHoy !== null))

  function cambiar(abierto: boolean) {
    if (abierto) return
    setGuardia('')
    setAvisarGuardia(true)
    setError(undefined)
    alCerrar()
  }

  function guardar() {
    const elegido = DISPONIBLES.find((opcion) => opcion.id === guardia)
    if (!elegido || !hueco) {
      setError(t('asignar.requerido'))
      return false
    }
    avisar(t('asignar.hecho', { nombre: elegido.nombre, caseta: hueco.caseta }))
    cambiar(false)
    return true
  }

  return (
    <DialogoFormulario
      abierto={hueco !== null}
      alCambiar={cambiar}
      titulo={t('asignar.titulo')}
      descripcion={
        hueco
          ? t('asignar.descripcion', {
              caseta: hueco.caseta,
              fecha: formatDate(hueco.fecha),
              horario: hueco.horario,
            })
          : undefined
      }
      textoGuardar={t('asignar.guardar')}
      alGuardar={guardar}
    >
      <Campo id={`${id}-guardia`} etiqueta={t('asignar.guardia')} error={error} requerido>
        <NativeSelect
          id={`${id}-guardia`}
          value={guardia}
          onChange={(evento) => setGuardia(evento.target.value)}
        >
          <option value="" disabled>
            {t('asignar.elegir')}
          </option>
          {ordenados.map((opcion) => (
            <option key={opcion.id} value={opcion.id}>
              {opcion.turnoHoy
                ? t('asignar.conTurno', { nombre: opcion.nombre, turno: opcion.turnoHoy })
                : t('asignar.disponible', { nombre: opcion.nombre })}
            </option>
          ))}
        </NativeSelect>
      </Campo>
      <div className="flex items-center gap-2 text-sm">
        <Checkbox
          id={`${id}-avisar`}
          checked={avisarGuardia}
          onCheckedChange={(marcada) => setAvisarGuardia(marcada === true)}
        />
        <label htmlFor={`${id}-avisar`} className="cursor-pointer">
          {t('asignar.avisar')}
        </label>
      </div>
    </DialogoFormulario>
  )
}
