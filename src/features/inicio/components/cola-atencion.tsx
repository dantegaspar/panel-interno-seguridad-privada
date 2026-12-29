import { Link } from '@tanstack/react-router'

import { useTranslation } from '@/lib/i18n'
import { COLA_ATENCION, SECCION_POR_TIPO, type ElementoCola, type Severidad } from '@/mocks/pantallas/tablero'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ChipEstado, type TonoEstado } from '@/components/patterns/chip-estado'
import { LienzoSeccion } from '@/components/patterns/lienzo'

import { ConDatosDePrueba } from './con-datos-de-prueba'
import { cuando, datosLegibles, papelesResponsables, RUTA_POR_SECCION, usePuedeVer } from './tablero-comun'

const TONO_SEVERIDAD: Record<Severidad, TonoEstado> = { alta: 'peligro', media: 'aviso', baja: 'neutro' }

/** Lo que alguien tiene que resolver, de lo más urgente a lo menos, con quién lo atiende y a dónde ir. */
export function ColaAtencion() {
  const { t } = useTranslation('inicio')
  const puedeVer = usePuedeVer()
  const cola = COLA_ATENCION.filter((elemento) => puedeVer(SECCION_POR_TIPO[elemento.tipo]))
  return (
    <LienzoSeccion titulo={<ConDatosDePrueba>{t('cola.titulo')}</ConDatosDePrueba>}>
      <Card>
        {cola.length === 0 ? (
          <p className="py-6 text-center text-sm text-texto-suave">{t('cola.vacia')}</p>
        ) : (
          <ol className="divide-y divide-borde">
            {cola.map((elemento) => (
              <ElementoDeCola key={elemento.id} elemento={elemento} />
            ))}
          </ol>
        )}
      </Card>
    </LienzoSeccion>
  )
}

function ElementoDeCola({ elemento }: { elemento: ElementoCola }) {
  const { t } = useTranslation(['inicio', 'shell'])
  const seccion = SECCION_POR_TIPO[elemento.tipo]
  const momento = cuando(elemento.desde)
  const desde = 'hora' in momento ? t('cola.desdeHora', momento) : t('cola.desdeFecha', momento)
  const responsables = papelesResponsables(seccion)
    .map((papel) => t(`shell:usuario.papeles.${papel}`))
    .join(', ')
  return (
    <li className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-start">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <ChipEstado tono={TONO_SEVERIDAD[elemento.severidad]}>
            {t(`cola.severidad.${elemento.severidad}`)}
          </ChipEstado>
          <span className="text-sm font-medium">{elemento.donde}</span>
        </div>
        <p className="text-sm">{t(`cola.tipos.${elemento.tipo}.texto`, datosLegibles(elemento.datos))}</p>
        <p className="text-xs text-texto-tenue">
          {desde} · {t('cola.responsable', { papel: responsables })}
        </p>
      </div>
      <Button asChild variant="secondary" size="sm" className="shrink-0 self-start">
        {elemento.tipo === 'retiro' ? (
          <Link to="/guardias" search={{ seccion: 'retiros' }}>
            {t(`cola.tipos.${elemento.tipo}.accion`)}
          </Link>
        ) : (
          <Link to={RUTA_POR_SECCION[seccion]}>{t(`cola.tipos.${elemento.tipo}.accion`)}</Link>
        )}
      </Button>
    </li>
  )
}
