import { useTranslation } from '@/lib/i18n'
import { CARGOS, type CargoMaqueta, type EstadoCargo } from '@/mocks/pantallas/cobranza'
import { formatCurrency, formatDate } from '@/utils/format'
import { ChipEstado, type TonoEstado } from '@/components/patterns/chip-estado'
import { MarcaDatosDePrueba } from '@/components/patterns/datos-de-prueba'
import { Cifra, FilaCifras, Lienzo, LienzoSeccion } from '@/components/patterns/lienzo'
import { CeldaDoble, ListadoMaqueta, type ColumnaMaqueta } from '@/components/patterns/listado-maqueta'

import { MenuCargo } from './menu-cargo'

const TONO_ESTADO: Record<EstadoCargo, TonoEstado> = {
  pagado: 'exito',
  pendiente: 'aviso',
  vencido: 'peligro',
}

function sumar(estado: EstadoCargo) {
  return CARGOS.filter((cargo) => cargo.estado === estado).reduce((total, cargo) => total + cargo.monto, 0)
}

/** Sección maquetada de cargos y pagos; conserva sus datos de prueba y su marca visible. */
export function SeccionCargos({ alPagar }: { alPagar: (cargoId: string) => void }) {
  const { t } = useTranslation('cobranza')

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
    <Lienzo>
      <FilaCifras columnas={3}>
        <Cifra etiqueta={t('cifras.porCobrar')} valor={formatCurrency(sumar('pendiente'))} />
        <Cifra etiqueta={t('cifras.vencido')} valor={formatCurrency(sumar('vencido'))} tono="peligro" />
        <Cifra etiqueta={t('cifras.cobrado')} valor={formatCurrency(sumar('pagado'))} />
      </FilaCifras>
      <LienzoSeccion
        titulo={
          <span className="inline-flex items-center gap-2">
            <span>{t('lista')}</span>
            <MarcaDatosDePrueba />
          </span>
        }
      >
        <ListadoMaqueta
          columnas={columnas}
          filas={CARGOS}
          obtenerId={(cargo) => cargo.id}
          textoBusqueda={(cargo) => `${cargo.cliente} ${cargo.periodo} ${t(`concepto.${cargo.concepto}`)}`}
          accionesFila={(cargo) => <MenuCargo cargo={cargo} alPagar={() => alPagar(cargo.id)} />}
        />
      </LienzoSeccion>
    </Lienzo>
  )
}
