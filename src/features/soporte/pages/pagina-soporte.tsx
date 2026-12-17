import { KeyRound, Mail, Search } from 'lucide-react'
import { useId } from 'react'

import { useTranslation } from '@/lib/i18n'
import { FRACCIONAMIENTOS } from '@/mocks/pantallas/fraccionamientos'
import { ATENCIONES, type AtencionMaqueta, type TipoAtencion } from '@/mocks/pantallas/soporte'
import { formatDate } from '@/utils/format'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ChipEstado, type TonoEstado } from '@/components/patterns/chip-estado'
import { EncabezadoPagina } from '@/components/patterns/encabezado-pagina'
import { CeldaDoble, ListadoMaqueta, type ColumnaMaqueta } from '@/components/patterns/listado-maqueta'
import { Lienzo, LienzoColumnas, LienzoSeccion } from '@/components/patterns/lienzo'

const TONO_TIPO: Record<TipoAtencion, TonoEstado> = {
  'doble-factor': 'marca',
  'enlace-contrasena': 'marca',
  'consulta-residente': 'info',
  'cierre-sesiones': 'aviso',
}

/** Soporte: buscar la cuenta de un residente con motivo, atender a un administrador y ver lo que se hizo. */
export function PaginaSoporte() {
  const { t } = useTranslation(['soporte', 'navegacion'])
  const ids = { fraccionamiento: useId(), telefono: useId(), motivo: useId(), ayuda: useId() }

  const columnas: ColumnaMaqueta<AtencionMaqueta>[] = [
    {
      clave: 'cuando',
      encabezado: t('columnas.cuando'),
      nivel: 'principal',
      celda: (atencion) => <CeldaDoble principal={formatDate(atencion.fecha)} secundario={atencion.hora} />,
    },
    {
      clave: 'atencion',
      encabezado: t('columnas.atencion'),
      celda: (atencion) => (
        <ChipEstado tono={TONO_TIPO[atencion.tipo]}>{t(`tipo.${atencion.tipo}`)}</ChipEstado>
      ),
    },
    {
      clave: 'persona',
      encabezado: t('columnas.persona'),
      celda: (atencion) => <CeldaDoble principal={atencion.persona} secundario={atencion.fraccionamiento} />,
    },
    {
      clave: 'motivo',
      encabezado: t('columnas.motivo'),
      nivel: 'secundaria',
      celda: (atencion) => atencion.motivo,
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <EncabezadoPagina titulo={t('navegacion:secciones.soporte')} descripcion={t('descripcion')} />
      <Lienzo>
        <LienzoColumnas className="lg:grid-cols-[3fr_2fr] lg:divide-x lg:divide-y-0 xl:grid-cols-[3fr_2fr]">
          <LienzoSeccion titulo={t('residente.titulo')} descripcion={t('residente.descripcion')}>
            <form className="flex flex-col gap-4" onSubmit={(evento) => evento.preventDefault()}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={ids.fraccionamiento}>{t('residente.fraccionamiento')}</Label>
                  <select
                    id={ids.fraccionamiento}
                    defaultValue=""
                    className="h-9 rounded-lg border border-borde-fuerte bg-superficie px-3 text-sm"
                  >
                    <option value="" disabled>
                      {t('residente.elegir')}
                    </option>
                    {FRACCIONAMIENTOS.map((fraccionamiento) => (
                      <option key={fraccionamiento.id} value={fraccionamiento.id}>
                        {fraccionamiento.nombre}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={ids.telefono}>{t('residente.telefono')}</Label>
                  <Input id={ids.telefono} type="tel" inputMode="tel" autoComplete="off" />
                </div>
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <Label htmlFor={ids.motivo}>{t('residente.motivo')}</Label>
                  <Textarea id={ids.motivo} rows={2} aria-describedby={ids.ayuda} />
                  <p id={ids.ayuda} className="text-xs text-texto-tenue">
                    {t('residente.motivoAyuda')}
                  </p>
                </div>
              </div>
              <div>
                <Button type="submit">
                  <Search aria-hidden />
                  {t('residente.buscar')}
                </Button>
              </div>
            </form>
          </LienzoSeccion>
          <LienzoSeccion titulo={t('administrador.titulo')} descripcion={t('administrador.descripcion')}>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary">
                <KeyRound aria-hidden />
                {t('administrador.dobleFactor')}
              </Button>
              <Button variant="secondary">
                <Mail aria-hidden />
                {t('administrador.enlace')}
              </Button>
            </div>
          </LienzoSeccion>
        </LienzoColumnas>
        <LienzoSeccion titulo={t('lista')}>
          <ListadoMaqueta
            columnas={columnas}
            filas={ATENCIONES}
            obtenerId={(atencion) => atencion.id}
            textoBusqueda={(atencion) => `${atencion.persona} ${atencion.fraccionamiento} ${atencion.motivo}`}
          />
        </LienzoSeccion>
      </Lienzo>
    </div>
  )
}
