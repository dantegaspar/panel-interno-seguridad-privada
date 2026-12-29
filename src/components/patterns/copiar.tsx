import { Check, Copy } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { toast } from 'sonner'

import { useTranslation } from '@/lib/i18n'
import { cn } from '@/utils/cn'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

/** Tiempo que la palomita confirma la copia antes de volver al ícono de copiar. */
const MS_CONFIRMACION = 1600

/** Copia al portapapeles; sin la API moderna (HTTP plano, navegadores antiguos) usa el método clásico. */
export async function copiarAlPortapapeles(texto: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(texto)
    return
  }
  const area = document.createElement('textarea')
  area.value = texto
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.opacity = '0'
  document.body.append(area)
  area.select()
  const copiado = document.execCommand('copy')
  area.remove()
  if (!copiado) throw new Error('No se pudo copiar')
}

/** «Correo» pasa a «correo» dentro de la frase; una sigla se queda igual: «PIN del guardia». */
function dentroDeFrase(texto: string) {
  const [primera = ''] = texto.split(' ')
  const esSigla = primera.length > 1 && primera === primera.toLocaleUpperCase()
  return esSigla ? texto : texto.charAt(0).toLocaleLowerCase() + texto.slice(1)
}

interface BotonCopiarProps {
  /** Lo que se copia, sin formato de pantalla (el teléfono completo, no el enmascarado). */
  texto: string
  /** Qué es lo que se copia, para el nombre accesible: "Copiar correo". */
  que: string
  className?: string
}

/** Botón pequeño que copia `texto` y lo confirma con una palomita; no interrumpe con avisos. */
export function BotonCopiar({ texto, que, className }: BotonCopiarProps) {
  const { t } = useTranslation('patrones')
  const [copiado, setCopiado] = useState(false)
  const temporizador = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(temporizador.current), [])

  async function copiar() {
    try {
      await copiarAlPortapapeles(texto)
      setCopiado(true)
      window.clearTimeout(temporizador.current)
      temporizador.current = window.setTimeout(() => setCopiado(false), MS_CONFIRMACION)
    } catch {
      toast.error(t('copiar.error'))
    }
  }

  const etiqueta = copiado ? t('copiar.copiado') : t('copiar.copiar', { que: dentroDeFrase(que) })

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="iconXs"
          className={cn(
            'text-texto-tenue hover:text-texto',
            copiado && 'text-success-texto hover:text-success-texto',
            className,
          )}
          aria-label={etiqueta}
          onClick={() => void copiar()}
        >
          {copiado ? <Check aria-hidden /> : <Copy aria-hidden />}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{etiqueta}</TooltipContent>
      <span role="status" className="sr-only">
        {copiado ? t('copiar.copiado') : null}
      </span>
    </Tooltip>
  )
}

interface ValorCopiableProps {
  texto: string
  que: string
  /** Cómo se ve el valor; si no se indica, se muestra `texto` tal cual. */
  children?: ReactNode
  className?: string
}

/** Un valor con su botón de copiar al lado. El texto largo se parte en vez de desbordar. */
export function ValorCopiable({ texto, que, children, className }: ValorCopiableProps) {
  return (
    <span className={cn('inline-flex max-w-full min-w-0 items-center gap-1', className)}>
      <span className="min-w-0 [overflow-wrap:anywhere]">{children ?? texto}</span>
      <BotonCopiar texto={texto} que={que} className="-my-1 shrink-0" />
    </span>
  )
}
