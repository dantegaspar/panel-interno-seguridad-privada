import { Check, Circle } from 'lucide-react'

import { REGLAS_CONTRASENA } from '@/entities/sesion/types'
import { useTranslation } from '@/lib/i18n'
import { cn } from '@/utils/cn'

/** Reglas de contraseña del backend, en el orden en que se muestran. */
const REQUISITOS = ['longitud', 'mayuscula', 'minuscula', 'numero', 'simbolo', 'filtraciones'] as const

/**
 * Lista de requisitos de la contraseña que se marcan mientras la persona escribe.
 *
 * La regla de filtraciones no se puede revisar en el navegador: queda siempre sin marcar
 * y, si no se cumple, el backend responde con el error del campo.
 */
export function RequisitosContrasena({ contrasena }: { contrasena: string }) {
  const { t } = useTranslation('inicioSesion')
  return (
    <div className="flex flex-col gap-2 text-sm">
      <p className="text-texto-suave">{t('definir.requisitos')}</p>
      <ul className="flex flex-col gap-1.5">
        {REQUISITOS.map((requisito) => {
          const cumple = requisito !== 'filtraciones' && REGLAS_CONTRASENA[requisito](contrasena)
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
    </div>
  )
}
