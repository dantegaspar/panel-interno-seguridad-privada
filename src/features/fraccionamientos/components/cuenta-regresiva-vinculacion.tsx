import { useEffect, useState } from 'react'

import { useTranslation } from '@/lib/i18n'
import { ChipEstado } from '@/components/patterns/chip-estado'

function calcularSegundosRestantes(fechaIso: string): number {
  const instante = Date.parse(fechaIso)
  if (Number.isNaN(instante)) return 0
  return Math.max(0, Math.ceil((instante - Date.now()) / 1000))
}

function formatearMinutosSegundos(totalSegundos: number): string {
  const minutos = Math.floor(totalSegundos / 60)
  const segundos = totalSegundos % 60
  return `${String(minutos).padStart(2, '0')}:${String(segundos).padStart(2, '0')}`
}

/** Cuenta regresiva de vencimiento para códigos de vinculación de 10 minutos. */
export function CuentaRegresivaVinculacion({ venceEn }: { venceEn: string }) {
  const { t } = useTranslation('instalacion')
  const [segundos, setSegundos] = useState(() => calcularSegundosRestantes(venceEn))

  useEffect(() => {
    const intervalo = window.setInterval(() => {
      setSegundos(calcularSegundosRestantes(venceEn))
    }, 1000)
    return () => window.clearInterval(intervalo)
  }, [venceEn])

  if (segundos === 0) {
    return <ChipEstado tono="peligro">{t('vinculacion.vencido')}</ChipEstado>
  }

  return (
    <ChipEstado tono={segundos < 60 ? 'aviso' : 'info'} className="cifras">
      {t('vinculacion.venceEn', { tiempo: formatearMinutosSegundos(segundos) })}
    </ChipEstado>
  )
}
