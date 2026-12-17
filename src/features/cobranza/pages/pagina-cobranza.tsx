import { BadgeDollarSign, CircleAlert, HandCoins, Plus, Receipt } from 'lucide-react'
import { useState } from 'react'

import { useTranslation } from '@/lib/i18n'
import {
  CARGOS,
  PLANES,
  type CargoMaqueta,
  type EstadoCargo,
  type PlanMaqueta,
} from '@/mocks/pantallas/cobranza'
import { cn } from '@/utils/cn'
import { formatCurrency, formatDate } from '@/utils/format'
import { Button } from '@/components/ui/button'
import { ChipEstado, type TonoEstado } from '@/components/patterns/chip-estado'
import { EncabezadoPagina } from '@/components/patterns/encabezado-pagina'
import { CeldaDoble, ListadoMaqueta, type ColumnaMaqueta } from '@/components/patterns/listado-maqueta'
import { Cifra, FilaCifras, Lienzo, LienzoSeccion } from '@/components/patterns/lienzo'

import { DialogoPago } from '../components/dialogo-pago'
import { MenuCargo } from '../components/menu-cargo'

const TONO_ESTADO: Record<EstadoCargo, TonoEstado> = {
  pagado: 'exito',
  pendiente: 'aviso',
  vencido: 'peligro',
}

function sumar(estado: EstadoCargo) {
  return CARGOS.filter((cargo) => cargo.estado === estado).reduce((total, cargo) => total + cargo.monto, 0)
}

/** Una columna de la fila de planes: nombre, precio y cobertura, separada por líneas como las cifras. */
function CeldaPlan({ plan }: { plan: PlanMaqueta }) {
  const { t } = useTranslation('cobranza')
  let cobertura: string = t('planes.cubre', { minimo: plan.minimo })
  if (plan.maximo === null) cobertura = t('planes.cubreDesde', { minimo: plan.minimo })
  else if (plan.maximo !== plan.minimo)
    cobertura = t('planes.cubreRango', { minimo: plan.minimo, maximo: plan.maximo })
  return (
    <div className={cn('flex flex-col gap-3 bg-superficie p-5', plan.clave === 'pro' && 'bg-marca-suave/30')}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold">{t(`planes.${plan.clave}`)}</h3>
        <ChipEstado tono="neutro">{t('planes.clientes', { count: plan.clientes })}</ChipEstado>
      </div>
      <div className="flex flex-col">
        <span className="cifras text-2xl font-semibold tracking-tight">
          {formatCurrency(plan.precioMensual)}
        </span>
        <span className="text-xs text-texto-tenue">
          {plan.maximo === null ? t('planes.porFraccionamiento') : t('planes.porMes')}
        </span>
      </div>
      <p className="text-sm text-texto-suave">{cobertura}</p>
    </div>
  )
}

/** Planes y cobranza: el catálogo de planes, lo que se debe y lo que se cobró. */
export function PaginaCobranza() {
  const { t } = useTranslation(['cobranza', 'navegacion'])
  const [pago, setPago] = useState<{ abierto: boolean; cargo?: string }>({ abierto: false })

  const columnas: ColumnaMaqueta<CargoMaqueta>[] = [
    {
      clave: 'cliente',
      encabezado: t('columnas.cliente'),
      nivel: 'principal',
      celda: (cargo) => <CeldaDoble principal={cargo.cliente} secundario={cargo.periodo} />,
    },
    {
      clave: 'concepto',
      encabezado: t('columnas.concepto'),
      celda: (cargo) => t(`concepto.${cargo.concepto}`),
    },
    {
      clave: 'vence',
      encabezado: t('columnas.vence'),
      nivel: 'secundaria',
      celda: (cargo) => formatDate(cargo.vence),
    },
    {
      clave: 'monto',
      encabezado: t('columnas.monto'),
      alinear: 'derecha',
      celda: (cargo) => formatCurrency(cargo.monto),
    },
    {
      clave: 'estado',
      encabezado: t('columnas.estado'),
      celda: (cargo) => (
        <ChipEstado tono={TONO_ESTADO[cargo.estado]}>{t(`estado.${cargo.estado}`)}</ChipEstado>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <EncabezadoPagina
        titulo={t('navegacion:secciones.cobranza')}
        descripcion={t('descripcion')}
        acciones={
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
        }
      />
      <Lienzo>
        <FilaCifras columnas={3}>
          <Cifra
            etiqueta={t('cifras.porCobrar')}
            valor={formatCurrency(sumar('pendiente'))}
            icono={HandCoins}
            tono="aviso"
          />
          <Cifra
            etiqueta={t('cifras.vencido')}
            valor={formatCurrency(sumar('vencido'))}
            icono={CircleAlert}
            tono="peligro"
          />
          <Cifra
            etiqueta={t('cifras.cobrado')}
            valor={formatCurrency(sumar('pagado'))}
            icono={BadgeDollarSign}
            tono="exito"
          />
        </FilaCifras>
        <LienzoSeccion titulo={t('planes.titulo')} descripcion={t('planes.ejemplo')}>
          <FilaCifras>
            {PLANES.map((plan) => (
              <CeldaPlan key={plan.clave} plan={plan} />
            ))}
          </FilaCifras>
        </LienzoSeccion>
        <LienzoSeccion titulo={t('lista')}>
          <ListadoMaqueta
            columnas={columnas}
            filas={CARGOS}
            obtenerId={(cargo) => cargo.id}
            textoBusqueda={(cargo) => `${cargo.cliente} ${cargo.periodo} ${t(`concepto.${cargo.concepto}`)}`}
            accionesFila={(cargo) => (
              <MenuCargo cargo={cargo} alPagar={() => setPago({ abierto: true, cargo: cargo.id })} />
            )}
          />
        </LienzoSeccion>
      </Lienzo>
      <DialogoPago
        abierto={pago.abierto}
        cargoInicial={pago.cargo}
        alCambiar={(abierto) => setPago((actual) => ({ ...actual, abierto }))}
      />
    </div>
  )
}
