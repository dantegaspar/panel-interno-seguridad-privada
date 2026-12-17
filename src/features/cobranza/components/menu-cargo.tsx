import { Ban, BellRing, HandCoins } from 'lucide-react'
import { useState } from 'react'

import { useTranslation } from '@/lib/i18n'
import type { CargoMaqueta } from '@/mocks/pantallas/cobranza'
import { DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { Confirmacion, MenuFila, useAvisoMaqueta } from '@/components/patterns/interacciones-maqueta'

/** Lo que se hace con un cargo: cobrarlo, recordarlo y, si está vencido, suspender al cliente. */
export function MenuCargo({ cargo, alPagar }: { cargo: CargoMaqueta; alPagar: () => void }) {
  const { t } = useTranslation('cobranza')
  const avisar = useAvisoMaqueta()
  const [suspender, setSuspender] = useState(false)
  const cliente = cargo.cliente
  const pagado = cargo.estado === 'pagado'
  return (
    <>
      <MenuFila nombre={`${cliente}, ${t(`concepto.${cargo.concepto}`)}, ${cargo.periodo}`}>
        <DropdownMenuItem disabled={pagado} onSelect={alPagar}>
          <HandCoins aria-hidden />
          {t('menu.pagar')}
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={pagado}
          onSelect={() => avisar(t('menu.recordatorioEnviado', { cliente }))}
        >
          <BellRing aria-hidden />
          {t('menu.recordatorio')}
        </DropdownMenuItem>
        {cargo.estado === 'vencido' ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => setSuspender(true)}>
              <Ban aria-hidden />
              {t('menu.suspender')}
            </DropdownMenuItem>
          </>
        ) : null}
      </MenuFila>
      <Confirmacion
        abierto={suspender}
        alCambiar={setSuspender}
        titulo={t('suspender.titulo', { cliente })}
        descripcion={
          <>
            <span>{t('suspender.queHace')}</span>
            <span className="font-medium text-texto">{t('suspender.queNoHace')}</span>
          </>
        }
        textoAccion={t('suspender.accion')}
        pideMotivo
        alConfirmar={() => avisar(t('suspender.hecho', { cliente }))}
      />
    </>
  )
}
