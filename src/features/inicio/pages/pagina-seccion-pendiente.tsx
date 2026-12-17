import { useTranslation } from '@/lib/i18n'
import type { navegacion } from '@/lib/i18n/es-MX/navegacion'
import { EncabezadoPagina } from '@/components/patterns/encabezado-pagina'
import { EstadoProximamente } from '@/components/patterns/estados'

/** Una sección del menú que todavía no tiene especificación: su nombre y el aviso de que viene después. */
export function PaginaSeccionPendiente({ seccion }: { seccion: keyof typeof navegacion.secciones }) {
  const { t } = useTranslation('navegacion')
  return (
    <div className="flex flex-col gap-6">
      <EncabezadoPagina titulo={t(`secciones.${seccion}`)} />
      <EstadoProximamente descripcion={t('pendiente')} />
    </div>
  )
}
