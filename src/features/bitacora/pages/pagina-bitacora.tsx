import { useTranslation } from '@/lib/i18n'
import { EncabezadoPagina } from '@/components/patterns/encabezado-pagina'

/** Bitácora de las acciones del personal. */
export function PaginaBitacora() {
  const { t } = useTranslation('navegacion')
  return <EncabezadoPagina titulo={t('secciones.bitacora')} />
}
