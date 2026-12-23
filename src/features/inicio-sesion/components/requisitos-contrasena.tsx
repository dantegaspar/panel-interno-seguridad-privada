import { Check, Circle } from 'lucide-react'

import { REGLAS_CONTRASENA } from '@/entities/sesion/types'
import { useTranslation } from '@/lib/i18n'
import { cn } from '@/utils/cn'

/** Requisitos reales de la contraseña, en el orden en que se muestran. */
const REQUISITOS = ['longitud', 'comunOCorreo'] as const

/**
 * Lista de requisitos de la contraseña que se muestran mientras la persona escribe.
 *
 * Solo la longitud mínima se revisa en el navegador; el sistema valida al guardar
 * que no sea una contraseña común ni el correo de la cuenta, por eso ese requisito
 * queda siempre sin marcar y, si falla, se muestra el error del campo.
 */
export function RequisitosContrasena({ contrasena }: { contrasena: string }) {
  const { t } = useTranslation('inicioSesion')
  return (
    <div className="flex flex-col gap-2 text-sm">
      <p className="text-texto-suave">{t('definir.requisitos')}</p>
      <ul className="flex flex-col gap-1.5">
        {REQUISITOS.map((requisito) => {
          const cumple = requisito === 'longitud' && REGLAS_CONTRASENA.longitud(contrasena)
          const Icono = cumple ? Check : Circle
          return (
            <li
              key={requisito}
              className={cn('flex items-center gap-2', cumple ? 'text-success-texto' : 'text-texto-suave')}
            >
              <Icono className="size-3.5 shrink-0" aria-hidden />
              {t(`requisitosContrasena.${requisito}`)}
              {cumple && <span className="sr-only"> ({t('definir.cumplido')})</span>}
            </li>
          )
        })}
      </ul>
      <p className="text-xs text-texto-tenue">{t('definir.sugerencia')}</p>
    </div>
  )
}
