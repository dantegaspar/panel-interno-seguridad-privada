import { useId, useState } from 'react'

import { useTranslation } from '@/lib/i18n'
import type { TipoCliente } from '@/mocks/pantallas/clientes'
import { Input, NativeSelect } from '@/components/ui/input'
import { Campo } from '@/components/patterns/formulario'
import { DialogoFormulario, useAvisoMaqueta } from '@/components/patterns/interacciones-maqueta'

const RFC = /^[A-ZÑ&]{3,4}\d{6}[A-Z\d]{3}$/
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface Datos {
  razonSocial: string
  rfc: string
  tipo: TipoCliente | ''
  contacto: string
  correo: string
}

const VACIO: Datos = { razonSocial: '', rfc: '', tipo: '', contacto: '', correo: '' }

type Errores = Partial<Record<keyof Datos, string>>

function validar(datos: Datos, t: (clave: string) => string): Errores {
  const errores: Errores = {}
  if (!datos.razonSocial.trim()) errores.razonSocial = t('nuevoCliente.errores.requerido')
  if (!RFC.test(datos.rfc.trim().toUpperCase())) errores.rfc = t('nuevoCliente.errores.rfc')
  if (!datos.tipo) errores.tipo = t('nuevoCliente.errores.tipo')
  if (!datos.contacto.trim()) errores.contacto = t('nuevoCliente.errores.requerido')
  if (!CORREO.test(datos.correo.trim())) errores.correo = t('nuevoCliente.errores.correo')
  return errores
}

/** Alta de un cliente: un diálogo con lo mínimo para empezar el contrato. */
export function DialogoNuevoCliente({
  abierto,
  alCambiar,
}: {
  abierto: boolean
  alCambiar: (abierto: boolean) => void
}) {
  const { t } = useTranslation('clientes')
  const avisar = useAvisoMaqueta()
  const id = useId()
  const [datos, setDatos] = useState<Datos>(VACIO)
  const [errores, setErrores] = useState<Errores>({})

  function cambiar(abiertoAhora: boolean) {
    if (!abiertoAhora) {
      setDatos(VACIO)
      setErrores({})
    }
    alCambiar(abiertoAhora)
  }

  function guardar() {
    const encontrados = validar(datos, (clave) => t(clave as never))
    setErrores(encontrados)
    if (Object.keys(encontrados).length > 0) return false
    avisar(t('nuevoCliente.guardado', { nombre: datos.razonSocial.trim() }))
    setDatos(VACIO)
    return true
  }

  const campo = (clave: keyof Datos) => ({
    id: `${id}-${clave}`,
    value: datos[clave],
    onChange: (evento: { target: { value: string } }) =>
      setDatos((actual) => ({ ...actual, [clave]: evento.target.value })),
  })

  const campos = {
    razonSocial: campo('razonSocial'),
    rfc: campo('rfc'),
    tipo: campo('tipo'),
    contacto: campo('contacto'),
    correo: campo('correo'),
  }

  return (
    <DialogoFormulario
      abierto={abierto}
      alCambiar={cambiar}
      titulo={t('nuevoCliente.titulo')}
      descripcion={t('nuevoCliente.descripcion')}
      textoGuardar={t('nuevoCliente.guardar')}
      alGuardar={guardar}
    >
      <Campo
        id={campos.razonSocial.id}
        etiqueta={t('nuevoCliente.razonSocial')}
        error={errores.razonSocial}
        requerido
      >
        <Input {...campos.razonSocial} autoComplete="organization" />
      </Campo>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          id={campos.rfc.id}
          etiqueta={t('nuevoCliente.rfc')}
          ayuda={t('nuevoCliente.rfcAyuda')}
          error={errores.rfc}
          requerido
        >
          <Input {...campos.rfc} className="uppercase" autoComplete="off" />
        </Campo>
        <Campo id={campos.tipo.id} etiqueta={t('nuevoCliente.tipo')} error={errores.tipo} requerido>
          <NativeSelect {...campos.tipo}>
            <option value="" disabled>
              {t('nuevoCliente.elegirTipo')}
            </option>
            <option value="administradora">{t('tipo.administradora')}</option>
            <option value="junta">{t('tipo.junta')}</option>
          </NativeSelect>
        </Campo>
        <Campo
          id={campos.contacto.id}
          etiqueta={t('nuevoCliente.contacto')}
          error={errores.contacto}
          requerido
        >
          <Input {...campos.contacto} autoComplete="name" />
        </Campo>
        <Campo id={campos.correo.id} etiqueta={t('nuevoCliente.correo')} error={errores.correo} requerido>
          <Input {...campos.correo} type="email" autoComplete="email" />
        </Campo>
      </div>
    </DialogoFormulario>
  )
}
