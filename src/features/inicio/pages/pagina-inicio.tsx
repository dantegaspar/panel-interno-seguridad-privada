import { useTranslation } from '@/lib/i18n'
import { EncabezadoPagina } from '@/components/patterns/encabezado-pagina'
import { Lienzo, LienzoColumnas } from '@/components/patterns/lienzo'

import { ColaAtencion } from '../components/cola-atencion'
import { EstadoAhora } from '../components/estado-ahora'
import { ProximosDias } from '../components/proximos-dias'
import { TablaFraccionamientos } from '../components/tabla-fraccionamientos'
import { HORA_CORTE } from '../components/tablero-comun'

/**
 * El tablero de operación: qué está mal ahora, dónde y quién lo atiende. Arriba los números que piden acción, luego
 * un fraccionamiento por fila con el estado de cada frente, y abajo la cola de pendientes y lo que viene en la semana.
 * Cada bloque aparece solo si la persona ve la sección donde se resuelve.
 */
export function PaginaInicio() {
  const { t } = useTranslation('inicio')
  return (
    <div className="flex flex-col gap-8">
      <EncabezadoPagina
        titulo={t('titulo')}
        extra={<span className="text-xs text-texto-tenue">{t('corte', { hora: HORA_CORTE })}</span>}
      />
      <Lienzo>
        <EstadoAhora />
        <TablaFraccionamientos />
        <LienzoColumnas className="xl:grid-cols-[minmax(0,1fr)_24rem]">
          <ColaAtencion />
          <ProximosDias />
        </LienzoColumnas>
      </Lienzo>
    </div>
  )
}
