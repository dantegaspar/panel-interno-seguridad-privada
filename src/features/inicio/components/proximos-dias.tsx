import { useTranslation } from '@/lib/i18n'
import { PROXIMOS_7_DIAS, SECCION_POR_TIPO, type ElementoProximo } from '@/mocks/pantallas/tablero'
import { formatDate } from '@/utils/format'
import { Card } from '@/components/ui/card'
import { LienzoSeccion } from '@/components/patterns/lienzo'

import { ConDatosDePrueba } from './con-datos-de-prueba'
import { datosLegibles, usePuedeVer } from './tablero-comun'

/** Lo que vence o falta cubrir en la semana, agrupado por día. */
export function ProximosDias() {
  const { t } = useTranslation('inicio')
  const puedeVer = usePuedeVer()
  const porDia = new Map<string, ElementoProximo[]>()
  for (const elemento of PROXIMOS_7_DIAS) {
    if (!puedeVer(SECCION_POR_TIPO[elemento.tipo])) continue
    porDia.set(elemento.fecha, [...(porDia.get(elemento.fecha) ?? []), elemento])
  }
  return (
    <LienzoSeccion titulo={<ConDatosDePrueba>{t('proximos.titulo')}</ConDatosDePrueba>}>
      <Card className="p-4">
        {porDia.size === 0 ? (
          <p className="py-6 text-center text-sm text-texto-suave">{t('proximos.vacio')}</p>
        ) : (
          <ol className="flex flex-col gap-4">
            {[...porDia.entries()].map(([fecha, elementos]) => (
              <li key={fecha} className="flex flex-col gap-1.5">
                <h3 className="text-xs font-medium text-texto-tenue">{formatDate(fecha)}</h3>
                <ul className="divide-y divide-borde border-l-2 border-borde pl-3">
                  {elementos.map((elemento) => (
                    <li key={elemento.id} className="flex flex-col py-1.5">
                      <span className="text-sm">
                        {t(`proximos.tipos.${elemento.tipo}`, datosLegibles(elemento.datos))}
                      </span>
                      <span className="text-xs text-texto-suave">{elemento.donde}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        )}
      </Card>
    </LienzoSeccion>
  )
}
