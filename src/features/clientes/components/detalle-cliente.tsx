import { useTranslation } from '@/lib/i18n'
import type { ClienteMaqueta } from '@/mocks/pantallas/clientes'
import { FRACCIONAMIENTOS } from '@/mocks/pantallas/fraccionamientos'
import { formatCurrency } from '@/utils/format'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { ChipEstado } from '@/components/patterns/chip-estado'

/** El detalle de un cliente en un panel lateral: se revisa sin perder la lista. */
export function DetalleCliente({
  cliente,
  alCerrar,
}: {
  cliente: ClienteMaqueta | null
  alCerrar: () => void
}) {
  const { t } = useTranslation(['clientes', 'cobranza'])
  const fraccionamientos = cliente
    ? FRACCIONAMIENTOS.filter((fraccionamiento) => cliente.razonSocial.startsWith(fraccionamiento.cliente))
    : []
  return (
    <Sheet open={cliente !== null} onOpenChange={(abierto) => !abierto && alCerrar()}>
      <SheetContent className="max-w-md">
        {cliente ? (
          <>
            <SheetHeader>
              <SheetTitle className="pr-8 leading-snug">{cliente.razonSocial}</SheetTitle>
              <SheetDescription>{t(`tipo.${cliente.tipo}`)}</SheetDescription>
            </SheetHeader>
            <dl className="divide-y divide-borde text-sm">
              <Dato etiqueta={t('columnas.estado')}>{t(`estado.${cliente.estado}`)}</Dato>
              <Dato etiqueta={t('detalle.rfc')}>{cliente.rfc}</Dato>
              <Dato etiqueta={t('columnas.contacto')}>{cliente.contacto}</Dato>
              <Dato etiqueta={t('columnas.plan')}>
                <ChipEstado tono="marca">{t(`cobranza:planes.${cliente.plan}`)}</ChipEstado>
              </Dato>
              <Dato etiqueta={t('columnas.saldo')}>{formatCurrency(cliente.saldo)}</Dato>
            </dl>
            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold">{t('detalle.fraccionamientos')}</h3>
              {fraccionamientos.length === 0 ? (
                <p className="text-sm text-texto-suave">{t('detalle.sinFraccionamientos')}</p>
              ) : (
                <ul className="divide-y divide-borde text-sm">
                  {fraccionamientos.map((fraccionamiento) => (
                    <li key={fraccionamiento.id} className="flex justify-between gap-3 py-2">
                      <span>{fraccionamiento.nombre}</span>
                      <span className="text-texto-suave">{fraccionamiento.municipio}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  )
}

function Dato({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <dt className="text-texto-suave">{etiqueta}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  )
}
