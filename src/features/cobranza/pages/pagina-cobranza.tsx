import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { Plus, Receipt } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { useSesion } from '@/entities/sesion/hooks/use-sesion'
import { useTranslation } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { IconoDatosDePrueba } from '@/components/patterns/datos-de-prueba'
import { EncabezadoPagina } from '@/components/patterns/encabezado-pagina'
import { EstadoSinPermiso } from '@/components/patterns/estados'

import { DialogoPago } from '../components/dialogo-pago'
import { SeccionCargos } from '../components/seccion-cargos'
import { SeccionCatalogo } from '../components/seccion-catalogo'

const ruta = getRouteApi('/_privado/cobranza')

/** Planes y cobranza: catálogo real de planes y paquetes, y maqueta de cargos en su propia pestaña. */
export function PaginaCobranza() {
  const { t } = useTranslation(['cobranza', 'navegacion'])
  const { seccion } = ruta.useSearch()
  const navigate = useNavigate()
  const { data: sesion } = useSesion()
  const papeles = sesion?.papeles ?? []

  const puedeVerCatalogo =
    papeles.includes('direccion') || papeles.includes('cobranza') || papeles.includes('operacion')
  const puedeGestionarCatalogo = papeles.includes('direccion') || papeles.includes('cobranza')
  const puedeVerCargos = papeles.includes('direccion') || papeles.includes('cobranza')

  const seccionActiva = seccion ?? 'catalogo'
  const [pago, setPago] = useState<{ abierto: boolean; cargo?: string }>({ abierto: false })

  function cambiarSeccion(valor: string) {
    void navigate({
      to: '/cobranza',
      search: valor === 'cargos' ? { seccion: 'cargos' } : {},
    })
  }

  function renderContenido(): ReactNode {
    if (!puedeVerCatalogo) return <EstadoSinPermiso />
    return (
      <Tabs value={seccionActiva} onValueChange={cambiarSeccion} className="flex flex-col gap-6">
        <TabsList aria-label={t('pestanas.etiqueta')}>
          <TabsTrigger value="catalogo">{t('pestanas.catalogo')}</TabsTrigger>
          {puedeVerCargos ? (
            <TabsTrigger value="cargos">
              {t('pestanas.cargos')}
              <IconoDatosDePrueba />
            </TabsTrigger>
          ) : null}
        </TabsList>

        <TabsContent value="catalogo" className="mt-0">
          <SeccionCatalogo puedeVer={puedeVerCatalogo} puedeGestionar={puedeGestionarCatalogo} />
        </TabsContent>

        <ContenidoCargos
          puedeVerCargos={puedeVerCargos}
          seccionActiva={seccionActiva}
          alPagar={(cargo) => setPago({ abierto: true, cargo })}
        />
      </Tabs>
    )
  }

  const mostrarBotonesCargos = seccionActiva === 'cargos' && puedeVerCargos

  return (
    <div className="flex flex-col gap-8">
      <EncabezadoPagina
        titulo={t('navegacion:secciones.cobranza')}
        acciones={
          mostrarBotonesCargos ? (
            <>
              <Button variant="secondary">
                <Receipt aria-hidden />
                {t('nuevoCargo')}
              </Button>
              <Button onClick={() => setPago({ abierto: true })}>
                <Plus aria-hidden />
                {t('registrarPago')}
              </Button>
            </>
          ) : null
        }
      />

      {renderContenido()}

      {puedeVerCargos ? (
        <DialogoPago
          abierto={pago.abierto}
          cargoInicial={pago.cargo}
          alCambiar={(abierto) => setPago((actual) => ({ ...actual, abierto }))}
        />
      ) : null}
    </div>
  )
}

function ContenidoCargos({
  puedeVerCargos,
  seccionActiva,
  alPagar,
}: {
  puedeVerCargos: boolean
  seccionActiva: string
  alPagar: (cargoId: string) => void
}) {
  if (puedeVerCargos) {
    return (
      <TabsContent value="cargos" className="mt-0">
        <SeccionCargos alPagar={alPagar} />
      </TabsContent>
    )
  }
  if (seccionActiva === 'cargos') return <EstadoSinPermiso />
  return null
}
