import { MoreHorizontal } from 'lucide-react'
import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { toast } from 'sonner'

import { useTranslation } from '@/lib/i18n'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Textarea } from '@/components/ui/input'

import { Campo } from './formulario'

/**
 * Piezas de interacción de las pantallas maquetadas: menú por fila, diálogo con formulario y confirmación peligrosa.
 * Todo termina en un aviso que dice que no se guardó nada; al conectar el API, el aviso se cambia por la mutación.
 */
export function useAvisoMaqueta() {
  const { t } = useTranslation('patrones')
  return (titulo: string) => toast.success(titulo, { description: t('maqueta.noSeGuardo') })
}

/** El botón ⋯ de una fila con su menú desplegable. Va por encima del enlace que cubre la fila. */
export function MenuFila({ nombre, children }: { nombre: string; children: ReactNode }) {
  const { t } = useTranslation('patrones')
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="iconSm"
          className="relative z-10"
          aria-label={t('listado.accionesDe', { nombre })}
        >
          <MoreHorizontal aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

interface DialogoFormularioProps {
  abierto: boolean
  alCambiar: (abierto: boolean) => void
  titulo: string
  descripcion?: string
  textoGuardar: string
  /** Valida y guarda; devuelve `false` si hay errores y el diálogo debe quedarse abierto. */
  alGuardar: () => boolean
  children: ReactNode
  className?: string
}

/** Un formulario corto en un diálogo: el primer campo recibe el foco y Enter guarda. */
export function DialogoFormulario({
  abierto,
  alCambiar,
  titulo,
  descripcion,
  textoGuardar,
  alGuardar,
  children,
  className,
}: DialogoFormularioProps) {
  const { t } = useTranslation('comun')
  const formulario = useRef<HTMLFormElement>(null)
  function enviar(evento: FormEvent) {
    evento.preventDefault()
    if (alGuardar()) {
      alCambiar(false)
      return
    }
    // Con errores, el foco va al primer campo que hay que corregir (después de que React pinte los errores).
    requestAnimationFrame(() =>
      formulario.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
    )
  }
  return (
    <Dialog open={abierto} onOpenChange={alCambiar}>
      <DialogContent className={className}>
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          {descripcion ? <DialogDescription>{descripcion}</DialogDescription> : null}
        </DialogHeader>
        <form ref={formulario} noValidate onSubmit={enviar} className="flex flex-col gap-4">
          {children}
          <DialogFooter className="pt-2">
            <Button type="button" variant="secondary" onClick={() => alCambiar(false)}>
              {t('acciones.cancelar')}
            </Button>
            <Button type="submit">{textoGuardar}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

interface ConfirmacionProps {
  abierto: boolean
  alCambiar: (abierto: boolean) => void
  titulo: string
  descripcion: ReactNode
  textoAccion: string
  /** Pide el motivo antes de dejar continuar (acciones que quedan en la bitácora). */
  pideMotivo?: boolean
  /** `peligro` (por omisión) pinta la acción en rojo; `normal` es para lo que se registra pero no daña. */
  tono?: 'peligro' | 'normal'
  alConfirmar: (motivo: string) => void
}

/** Confirmación de una acción que no se deshace con un clic: el foco empieza en Cancelar. */
export function Confirmacion({
  abierto,
  alCambiar,
  titulo,
  descripcion,
  textoAccion,
  pideMotivo = false,
  tono = 'peligro',
  alConfirmar,
}: ConfirmacionProps) {
  const { t } = useTranslation(['comun', 'patrones'])
  const idMotivo = useId()
  const [motivo, setMotivo] = useState('')
  const [error, setError] = useState<string | undefined>()

  function cambiar(abiertoAhora: boolean) {
    if (!abiertoAhora) {
      setMotivo('')
      setError(undefined)
    }
    alCambiar(abiertoAhora)
  }

  function confirmar(evento: FormEvent) {
    evento.preventDefault()
    if (pideMotivo && !motivo.trim()) {
      setError(t('patrones:confirmacion.motivoRequerido'))
      return
    }
    alConfirmar(motivo.trim())
    cambiar(false)
  }

  return (
    <AlertDialog open={abierto} onOpenChange={cambiar}>
      <AlertDialogContent>
        <form noValidate onSubmit={confirmar} className="flex flex-col gap-4">
          <AlertDialogHeader>
            <AlertDialogTitle>{titulo}</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="flex flex-col gap-2">{descripcion}</div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          {pideMotivo ? (
            <Campo
              id={idMotivo}
              etiqueta={t('patrones:confirmacion.motivo')}
              ayuda={t('patrones:confirmacion.motivoAyuda')}
              error={error}
            >
              <Textarea
                id={idMotivo}
                rows={3}
                value={motivo}
                onChange={(evento) => setMotivo(evento.target.value)}
              />
            </Campo>
          ) : null}
          <AlertDialogFooter>
            <AlertDialogCancel type="button">{t('acciones.cancelar')}</AlertDialogCancel>
            <Button type="submit" variant={tono === 'peligro' ? 'danger' : 'primary'}>
              {textoAccion}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  )
}
