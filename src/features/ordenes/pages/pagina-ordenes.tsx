import { useTranslation } from '@/lib/i18n'
import { EncabezadoPagina } from '@/components/patterns/encabezado-pagina'

/** Órdenes de servicio de todos los fraccionamientos. */
export function PaginaOrdenes() {
  const { t } = useTranslation('navegacion')
  return <EncabezadoPagina titulo={t('secciones.ordenes')} />
}
