import { useId, useState } from 'react'

import { useTranslation } from '@/lib/i18n'
import { CARGOS } from '@/mocks/pantallas/cobranza'
import { formatCurrency } from '@/utils/format'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Campo } from '@/components/patterns/formulario'
import { DialogoFormulario, useAvisoMaqueta } from '@/components/patterns/interacciones-maqueta'

const POR_PAGAR = CARGOS.filter((cargo) => cargo.estado !== 'pagado')
const FORMAS = ['transferencia', 'deposito', 'cheque', 'efectivo'] as const
/** El día de los datos de prueba, para que la fecha propuesta coincida con el resto de la maqueta. */
const HOY = '2026-12-17'

interface Datos {
  cargo: string
  fecha: string
  forma: (typeof FORMAS)[number]
  referencia: string
}

type Errores = Partial<Record<keyof Datos, string>>

/** Captura manual de un pago contra un cargo pendiente o vencido. `cargoInicial` llega desde el menú de la fila. */
export function DialogoPago({
  abierto,
  cargoInicial,
  alCambiar,
}: {
  abierto: boolean
  cargoInicial?: string
  alCambiar: (abierto: boolean) => void
}) {
  const { t } = useTranslation('cobranza')
  const avisar = useAvisoMaqueta()
  const id = useId()
  const vacio: Datos = { cargo: cargoInicial ?? '', fecha: HOY, forma: 'transferencia', referencia: '' }
  const [datos, setDatos] = useState<Datos>(vacio)
  const [errores, setErrores] = useState<Errores>({})
  const [abiertoAntes, setAbiertoAntes] = useState(abierto)
  // Al abrir con otro cargo, el formulario empieza de nuevo con ese cargo elegido.
  if (abierto !== abiertoAntes) {
    setAbiertoAntes(abierto)
    if (abierto) {
      setDatos(vacio)
      setErrores({})
    }
  }

  function guardar() {
    const encontrados: Errores = {}
    if (!datos.cargo) encontrados.cargo = t('pago.requerido')
    if (!datos.fecha) encontrados.fecha = t('pago.requerido')
    if (!datos.referencia.trim()) encontrados.referencia = t('pago.requerido')
    setErrores(encontrados)
    const cargo = POR_PAGAR.find((opcion) => opcion.id === datos.cargo)
    if (Object.keys(encontrados).length > 0 || !cargo) return false
    avisar(t('pago.hecho', { monto: formatCurrency(cargo.monto), cliente: cargo.cliente }))
    return true
  }

  const cambiarDato = <K extends keyof Datos>(clave: K, valor: Datos[K]) =>
    setDatos((actual) => ({ ...actual, [clave]: valor }))

  return (
    <DialogoFormulario
      abierto={abierto}
      alCambiar={alCambiar}
      titulo={t('pago.titulo')}
      textoGuardar={t('pago.guardar')}
      alGuardar={guardar}
    >
      <Campo id={`${id}-cargo`} etiqueta={t('pago.cargo')} error={errores.cargo} requerido>
        <Select value={datos.cargo} onValueChange={(valor) => cambiarDato('cargo', valor)}>
          <SelectTrigger id={`${id}-cargo`}>
            <SelectValue placeholder={t('pago.elegirCargo')} />
          </SelectTrigger>
          <SelectContent>
            {POR_PAGAR.map((cargo) => (
              <SelectItem key={cargo.id} value={cargo.id}>
                {t('pago.opcionCargo', {
                  cliente: cargo.cliente,
                  concepto: t(`concepto.${cargo.concepto}`),
                  monto: formatCurrency(cargo.monto),
                })}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Campo>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id={`${id}-fecha`} etiqueta={t('pago.fecha')} error={errores.fecha} requerido>
          <Input
            id={`${id}-fecha`}
            type="date"
            max={HOY}
            value={datos.fecha}
            onChange={(evento) => cambiarDato('fecha', evento.target.value)}
          />
        </Campo>
        <Campo id={`${id}-forma`} etiqueta={t('pago.forma')}>
          <Select
            value={datos.forma}
            onValueChange={(valor) => cambiarDato('forma', valor as Datos['forma'])}
          >
            <SelectTrigger id={`${id}-forma`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FORMAS.map((forma) => (
                <SelectItem key={forma} value={forma}>
                  {t(`pago.formas.${forma}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Campo>
      </div>
      <Campo id={`${id}-referencia`} etiqueta={t('pago.referencia')} error={errores.referencia} requerido>
        <Input
          id={`${id}-referencia`}
          value={datos.referencia}
          autoComplete="off"
          onChange={(evento) => cambiarDato('referencia', evento.target.value)}
        />
      </Campo>
    </DialogoFormulario>
  )
}
