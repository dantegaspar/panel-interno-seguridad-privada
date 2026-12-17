import { Ban, Eye, FilePen, RotateCcw } from 'lucide-react'
import { useState } from 'react'

import { useTranslation } from '@/lib/i18n'
import type { ClienteMaqueta } from '@/mocks/pantallas/clientes'
import { DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { Confirmacion, MenuFila, useAvisoMaqueta } from '@/components/patterns/interacciones-maqueta'

/** Lo que se hace con un cliente desde su fila; suspender pide confirmación y explica qué no se toca. */
export function MenuCliente({
  cliente,
  alVerDetalle,
}: {
  cliente: ClienteMaqueta
  alVerDetalle: () => void
}) {
  const { t } = useTranslation('clientes')
  const avisar = useAvisoMaqueta()
  const [suspender, setSuspender] = useState(false)
  const nombre = cliente.razonSocial
  return (
    <>
      <MenuFila nombre={nombre}>
        <DropdownMenuItem onSelect={alVerDetalle}>
          <Eye aria-hidden />
          {t('menu.verDetalle')}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => avisar(t('menu.contratoEditado'))}>
          <FilePen aria-hidden />
          {t('menu.editarContrato')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {cliente.estado === 'suspendido' ? (
          <DropdownMenuItem onSelect={() => avisar(t('menu.reactivado', { nombre }))}>
            <RotateCcw aria-hidden />
            {t('menu.reactivar')}
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem
            variant="destructive"
            disabled={cliente.estado === 'baja'}
            onSelect={() => setSuspender(true)}
          >
            <Ban aria-hidden />
            {t('menu.suspender')}
          </DropdownMenuItem>
        )}
      </MenuFila>
      <Confirmacion
        abierto={suspender}
        alCambiar={setSuspender}
        titulo={t('suspender.titulo', { nombre })}
        descripcion={
          <>
            <span>{t('suspender.queHace')}</span>
            <span className="font-medium text-texto">{t('suspender.queNoHace')}</span>
          </>
        }
        textoAccion={t('suspender.accion')}
        pideMotivo
        alConfirmar={() => avisar(t('suspender.hecho', { nombre }))}
      />
    </>
  )
}
