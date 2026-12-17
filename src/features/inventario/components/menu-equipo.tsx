import { History, ShieldOff, Wrench } from 'lucide-react'
import { useState } from 'react'

import { useTranslation } from '@/lib/i18n'
import type { EquipoMaqueta } from '@/mocks/pantallas/inventario'
import { DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { Confirmacion, MenuFila, useAvisoMaqueta } from '@/components/patterns/interacciones-maqueta'

/** Lo que se hace con un aparato: ver su historial, mandarlo a reparar o reportarlo perdido. */
export function MenuEquipo({ equipo }: { equipo: EquipoMaqueta }) {
  const { t } = useTranslation('inventario')
  const avisar = useAvisoMaqueta()
  const [perdido, setPerdido] = useState(false)
  const nombre = `${t(`tipo.${equipo.tipo}`)} ${equipo.serie}`
  const cerrado = equipo.estado === 'perdido' || equipo.estado === 'vendido'
  return (
    <>
      <MenuFila nombre={nombre}>
        <DropdownMenuItem onSelect={() => avisar(t('menu.historial'))}>
          <History aria-hidden />
          {t('menu.historial')}
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={cerrado || equipo.estado === 'reparacion'}
          onSelect={() => avisar(t('menu.enviado', { equipo: nombre }))}
        >
          <Wrench aria-hidden />
          {t('menu.aReparacion')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" disabled={cerrado} onSelect={() => setPerdido(true)}>
          <ShieldOff aria-hidden />
          {t('menu.perdido')}
        </DropdownMenuItem>
      </MenuFila>
      <Confirmacion
        abierto={perdido}
        alCambiar={setPerdido}
        titulo={t('perdido.titulo', { equipo: nombre })}
        descripcion={
          <>
            <span>{t('perdido.queHace')}</span>
            <span className="font-medium text-texto">{t('perdido.queNoHace')}</span>
          </>
        }
        textoAccion={t('perdido.accion')}
        pideMotivo
        alConfirmar={() => avisar(t('perdido.hecho', { equipo: nombre }))}
      />
    </>
  )
}
