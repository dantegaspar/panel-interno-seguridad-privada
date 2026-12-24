import { useState } from 'react'

import { useTranslation } from '@/lib/i18n'
import { ACLARACIONES, type AclaracionMaqueta } from '@/mocks/pantallas/jornada'
import { formatDate } from '@/utils/format'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { MarcaDatosDePrueba } from '@/components/patterns/datos-de-prueba'
import { Lienzo, LienzoSeccion } from '@/components/patterns/lienzo'

import { DialogoResolver } from './dialogo-resolver'

/** Maqueta de aclaraciones solicitadas por los guardias mientras se conecta con el sistema. */
export function SeccionAclaraciones() {
  const { t } = useTranslation('jornada')
  const [aclaracion, setAclaracion] = useState<AclaracionMaqueta | null>(null)

  return (
    <Lienzo>
      <LienzoSeccion
        titulo={
          <span className="inline-flex items-center gap-2">
            {t('aclaraciones.titulo')}
            <MarcaDatosDePrueba />
          </span>
        }
      >
        <Card>
          {ACLARACIONES.length === 0 ? (
            <p className="py-6 text-center text-sm text-texto-suave">{t('aclaraciones.vacio')}</p>
          ) : (
            <ul className="flex flex-col divide-y divide-borde">
              {ACLARACIONES.map((elemento) => (
                <li
                  key={elemento.id}
                  className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4"
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="text-sm font-medium">{elemento.guardia}</span>
                    <p className="text-sm text-texto-suave">{elemento.solicitud}</p>
                    <span className="text-xs text-texto-tenue">
                      {`${formatDate(elemento.fecha)} · ${t('aclaraciones.quedan', { dias: elemento.diasRestantes })}`}
                    </span>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="self-start sm:self-center"
                    onClick={() => setAclaracion(elemento)}
                  >
                    {t('aclaraciones.resolver')}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </LienzoSeccion>
      <DialogoResolver aclaracion={aclaracion} alCerrar={() => setAclaracion(null)} />
    </Lienzo>
  )
}
