import { useSesion } from '@/entities/sesion/hooks/use-sesion'
import { useTranslation } from '@/lib/i18n'
import { EncabezadoPagina } from '@/components/patterns/encabezado-pagina'

/** La pantalla de inicio: por ahora, el título y los papeles con los que entró la persona. */
export function PaginaInicio() {
  const { t } = useTranslation(['inicio', 'shell'])
  const { data: sesion } = useSesion()
  const papeles = (sesion?.personal.papeles ?? [])
    .map((papel) => t(`shell:usuario.papeles.${papel}`))
    .join(', ')
  return <EncabezadoPagina titulo={t('titulo')} descripcion={t('papeles', { papeles })} />
}
