import { AlertTriangle, Building2, Handshake, Plus, Wallet } from 'lucide-react'
import { useState } from 'react'

import { useTranslation } from '@/lib/i18n'
import { CLIENTES, type ClienteMaqueta, type EstadoCliente } from '@/mocks/pantallas/clientes'
import { PLANES } from '@/mocks/pantallas/cobranza'
import { formatCurrency } from '@/utils/format'
import { Button } from '@/components/ui/button'
import { ChipEstado, type TonoEstado } from '@/components/patterns/chip-estado'
import { EncabezadoPagina } from '@/components/patterns/encabezado-pagina'
import { CeldaDoble, ListadoMaqueta, type ColumnaMaqueta } from '@/components/patterns/listado-maqueta'
import { Cifra, FilaCifras, Lienzo, LienzoSeccion } from '@/components/patterns/lienzo'

import { DetalleCliente } from '../components/detalle-cliente'
import { DialogoNuevoCliente } from '../components/dialogo-nuevo-cliente'
import { MenuCliente } from '../components/menu-cliente'

const TONO_ESTADO: Record<EstadoCliente, TonoEstado> = {
  activo: 'exito',
  suspendido: 'peligro',
  baja: 'neutro',
}

/** Clientes y contratos: quién contrata, con qué plan, cuántos fraccionamientos usa de su cupo y cuánto debe. */
export function PaginaClientes() {
  const { t } = useTranslation(['clientes', 'navegacion', 'cobranza'])
  const activos = CLIENTES.filter((cliente) => cliente.estado === 'activo')
  const suspendidos = CLIENTES.filter((cliente) => cliente.estado === 'suspendido')
  const fraccionamientos = CLIENTES.reduce((total, cliente) => total + cliente.fraccionamientos, 0)
  const porCobrar = CLIENTES.reduce((total, cliente) => total + cliente.saldo, 0)
  const [nuevoAbierto, setNuevoAbierto] = useState(false)
  const [detalle, setDetalle] = useState<ClienteMaqueta | null>(null)

  const columnas: ColumnaMaqueta<ClienteMaqueta>[] = [
    {
      clave: 'cliente',
      encabezado: t('columnas.cliente'),
      nivel: 'principal',
      celda: (cliente) => <CeldaDoble principal={cliente.razonSocial} secundario={cliente.rfc} />,
    },
    {
      clave: 'tipo',
      encabezado: t('columnas.tipo'),
      nivel: 'secundaria',
      celda: (cliente) => t(`tipo.${cliente.tipo}`),
    },
    {
      clave: 'plan',
      encabezado: t('columnas.plan'),
      celda: (cliente) => <ChipEstado tono="marca">{t(`cobranza:planes.${cliente.plan}`)}</ChipEstado>,
    },
    {
      clave: 'fraccionamientos',
      encabezado: t('columnas.fraccionamientos'),
      alinear: 'derecha',
      celda: (cliente) => {
        const maximo = PLANES.find((plan) => plan.clave === cliente.plan)?.maximo
        return maximo === null || maximo === undefined
          ? t('cupoSinMaximo', { usados: cliente.fraccionamientos })
          : t('cupo', { usados: cliente.fraccionamientos, maximo })
      },
    },
    {
      clave: 'contacto',
      encabezado: t('columnas.contacto'),
      nivel: 'opcional',
      celda: (cliente) => cliente.contacto,
    },
    {
      clave: 'saldo',
      encabezado: t('columnas.saldo'),
      alinear: 'derecha',
      celda: (cliente) => formatCurrency(cliente.saldo),
    },
    {
      clave: 'estado',
      encabezado: t('columnas.estado'),
      celda: (cliente) => (
        <ChipEstado tono={TONO_ESTADO[cliente.estado]}>{t(`estado.${cliente.estado}`)}</ChipEstado>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <EncabezadoPagina
        titulo={t('navegacion:secciones.clientes')}
        descripcion={t('descripcion')}
        acciones={
          <Button onClick={() => setNuevoAbierto(true)}>
            <Plus aria-hidden />
            {t('nuevo')}
          </Button>
        }
      />
      <Lienzo>
        <FilaCifras>
          <Cifra etiqueta={t('cifras.activos')} valor={activos.length} icono={Handshake} tono="marca" />
          <Cifra
            etiqueta={t('cifras.fraccionamientos')}
            valor={fraccionamientos}
            icono={Building2}
            tono="info"
          />
          <Cifra
            etiqueta={t('cifras.suspendidos')}
            valor={suspendidos.length}
            icono={AlertTriangle}
            tono={suspendidos.length > 0 ? 'peligro' : 'neutro'}
          />
          <Cifra
            etiqueta={t('cifras.porCobrar')}
            valor={formatCurrency(porCobrar)}
            icono={Wallet}
            tono="aviso"
          />
        </FilaCifras>
        <LienzoSeccion titulo={t('lista')}>
          <ListadoMaqueta
            columnas={columnas}
            filas={CLIENTES}
            obtenerId={(cliente) => cliente.id}
            textoBusqueda={(cliente) => `${cliente.razonSocial} ${cliente.rfc} ${cliente.contacto}`}
            alSeleccionar={setDetalle}
            nombreFila={(cliente) => cliente.razonSocial}
            accionesFila={(cliente) => (
              <MenuCliente cliente={cliente} alVerDetalle={() => setDetalle(cliente)} />
            )}
          />
        </LienzoSeccion>
      </Lienzo>
      <DialogoNuevoCliente abierto={nuevoAbierto} alCambiar={setNuevoAbierto} />
      <DetalleCliente cliente={detalle} alCerrar={() => setDetalle(null)} />
    </div>
  )
}
