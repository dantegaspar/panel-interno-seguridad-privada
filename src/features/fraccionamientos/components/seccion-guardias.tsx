import { useTranslation } from '@/lib/i18n'

/** Guardias vigentes de un fraccionamiento. */
export function SeccionGuardias({ fraccionamientoId }: { fraccionamientoId: string }) {
  const { t } = useTranslation('navegacion')
  return <section data-fraccionamiento={fraccionamientoId}>{t('secciones.guardias')}</section>
}
