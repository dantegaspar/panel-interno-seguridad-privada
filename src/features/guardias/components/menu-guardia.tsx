import { Building2, CalendarClock, UserX } from 'lucide-react'
import { useState } from 'react'

import { useTranslation } from '@/lib/i18n'
import { FRACCIONAMIENTOS } from '@/mocks/pantallas/fraccionamientos'
import type { GuardiaMaqueta } from '@/mocks/pantallas/guardias'
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from '@/components/ui/dropdown-menu'
import { Confirmacion, MenuFila, useAvisoMaqueta } from '@/components/patterns/interacciones-maqueta'

/** Lo que se hace con un guardia desde su fila: un submenú para asignarlo y la baja con confirmación. */
export function MenuGuardia({ guardia }: { guardia: GuardiaMaqueta }) {
  const { t } = useTranslation('guardias')
  const avisar = useAvisoMaqueta()
  const [baja, setBaja] = useState(false)
  const nombre = guardia.nombre
  const destinos = FRACCIONAMIENTOS.filter(
    (fraccionamiento) => !guardia.fraccionamientos.includes(fraccionamiento.nombre),
  )
  return (
    <>
      <MenuFila nombre={nombre}>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger disabled={guardia.estado === 'baja'}>
            <Building2 aria-hidden />
            {t('menu.moverA')}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-56">
            {destinos.map((destino) => (
              <DropdownMenuItem
                key={destino.id}
                onSelect={() => avisar(t('menu.movido', { nombre, fraccionamiento: destino.nombre }))}
              >
                {destino.nombre}
              </DropdownMenuItem>
            ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuItem onSelect={() => avisar(t('menu.historial'))}>
          <CalendarClock aria-hidden />
          {t('menu.historial')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          disabled={guardia.estado === 'baja'}
          onSelect={() => setBaja(true)}
        >
          <UserX aria-hidden />
          {t('menu.darDeBaja')}
        </DropdownMenuItem>
      </MenuFila>
      <Confirmacion
        abierto={baja}
        alCambiar={setBaja}
        titulo={t('baja.titulo', { nombre })}
        descripcion={
          <>
            <span>{t('baja.queHace')}</span>
            <span className="font-medium text-texto">{t('baja.queNoHace')}</span>
          </>
        }
        textoAccion={t('baja.accion')}
        pideMotivo
        alConfirmar={() => avisar(t('baja.hecho', { nombre }))}
      />
    </>
  )
}
