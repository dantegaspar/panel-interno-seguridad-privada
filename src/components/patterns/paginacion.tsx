import { ChevronLeft, ChevronRight } from 'lucide-react'

import { useTranslation } from '@/lib/i18n'
import { formatNumber } from '@/utils/format'
import { Button } from '@/components/ui/button'

export interface DatosPaginacion {
  pagina: number
  porPagina: number
  total: number
}

export function calcularTotalPaginas(total: number, porPagina: number): number {
  if (porPagina <= 0) return 1
  return Math.max(1, Math.ceil(total / porPagina))
}

export function Paginacion({
  datos,
  alCambiarPagina,
}: {
  datos: DatosPaginacion
  alCambiarPagina: (pagina: number) => void
}) {
  const { t } = useTranslation('patrones')
  const totalPaginas = calcularTotalPaginas(datos.total, datos.porPagina)
  const desde = datos.total === 0 ? 0 : (datos.pagina - 1) * datos.porPagina + 1
  const hasta = Math.min(datos.total, datos.pagina * datos.porPagina)

  return (
    <nav
      className="flex items-center justify-between text-sm text-texto-suave"
      aria-label={t('paginacion.etiqueta')}
    >
      <p className="cifras">
        {t('paginacion.rango', {
          desde: formatNumber(desde),
          hasta: formatNumber(hasta),
          total: formatNumber(datos.total),
        })}
      </p>
      <div className="flex items-center gap-1">
        <Button
          variant="secondary"
          size="iconSm"
          aria-label={t('paginacion.anterior')}
          disabled={datos.pagina <= 1}
          onClick={() => alCambiarPagina(datos.pagina - 1)}
        >
          <ChevronLeft aria-hidden />
        </Button>
        <span className="cifras px-2">
          {t('paginacion.pagina', { pagina: datos.pagina, total: totalPaginas })}
        </span>
        <Button
          variant="secondary"
          size="iconSm"
          aria-label={t('paginacion.siguiente')}
          disabled={datos.pagina >= totalPaginas}
          onClick={() => alCambiarPagina(datos.pagina + 1)}
        >
          <ChevronRight aria-hidden />
        </Button>
      </div>
    </nav>
  )
}
