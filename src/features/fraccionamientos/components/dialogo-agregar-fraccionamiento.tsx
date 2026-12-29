import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { usePlanes } from '@/entities/catalogo/hooks/use-catalogo'
import {
  useContratosCliente,
  useDarDeAltaFraccionamientoContrato,
  useOpcionesClientes,
} from '@/entities/cliente/hooks/use-clientes'
import {
  esquemaAltaFraccionamientoContrato,
  telefonoParaEditar,
  type Cliente,
  type Contrato,
  type DatosAltaFraccionamientoContrato,
} from '@/entities/cliente/types'
import { contratoEstaVigente } from '@/entities/cliente/utils/contratos'
import { ApiError, isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { formatDate } from '@/utils/format'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Alert } from '@/components/ui/alert'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  VALOR_SELECT_VACIO,
  valorDesdeSelect,
  valorParaSelect,
} from '@/components/ui/select'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import {
  CamposAltaFraccionamiento,
  type ContactoAdministradorSugerido,
} from '@/components/patterns/campos-alta-fraccionamiento'
import { EstadoCargandoLista, EstadoError, EstadoSinPermiso } from '@/components/patterns/estados'
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosAltaFraccionamientoContrato> = {
  fields: [
    'nombre',
    'domicilio.calle',
    'domicilio.numeroExterior',
    'domicilio.numeroInterior',
    'domicilio.colonia',
    'domicilio.codigoPostal',
    'domicilio.municipio',
    'domicilio.entidadFederativaClave',
    'zonaHoraria',
    'administrador.nombre',
    'administrador.correo',
    'administrador.telefono',
    'puedeGestionarListaRestringida',
    'codigo',
  ],
}

interface DialogoAgregarFraccionamientoProps {
  abierto: boolean
  alCerrar: () => void
}

/** Diálogo para dar de alta un fraccionamiento desde el listado eligiendo cliente activo y contrato vigente. */
export function DialogoAgregarFraccionamiento({ abierto, alCerrar }: DialogoAgregarFraccionamientoProps) {
  return (
    <Dialog open={abierto} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent className="max-w-2xl">
        {abierto ? <FormularioAgregarFraccionamiento alCerrar={alCerrar} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function contactoSugeridoDe(cliente?: Cliente): ContactoAdministradorSugerido | undefined {
  if (!cliente) return undefined
  return {
    nombre: cliente.contacto.nombre,
    correo: cliente.contacto.correo,
    telefono: telefonoParaEditar(cliente.contacto.telefono),
  }
}

function FormularioAgregarFraccionamiento({ alCerrar }: { alCerrar: () => void }) {
  const { t } = useTranslation(['fraccionamientos', 'clientes'])
  const clientesConsulta = useOpcionesClientes()
  const planesConsulta = usePlanes()
  const [clienteId, setClienteId] = useState('')
  const [contratoId, setContratoId] = useState('')
  const [errorCliente, setErrorCliente] = useState('')
  const [errorContrato, setErrorContrato] = useState('')
  const contratosConsulta = useContratosCliente(clienteId || null)
  const alta = useDarDeAltaFraccionamientoContrato(clienteId)
  // Evita dos altas si llegan dos clics antes de que React deshabilite el botón.
  const enviandoRef = useRef(false)

  const formulario = useForm<DatosAltaFraccionamientoContrato>({
    resolver: zodResolver(esquemaAltaFraccionamientoContrato),
    defaultValues: {
      nombre: '',
      domicilio: {
        calle: '',
        numeroExterior: '',
        numeroInterior: '',
        colonia: '',
        codigoPostal: '',
        municipio: '',
        entidadFederativaClave: '',
      },
      zonaHoraria: '',
      administrador: { nombre: '', correo: '', telefono: '' },
      puedeGestionarListaRestringida: true,
      codigo: '',
    },
  })
  const errorGeneral = useErroresFormularioCodigo(formulario, alta, OPCIONES_ERRORES)

  const clientesActivos = useMemo(
    () => (clientesConsulta.data ?? []).filter((cliente) => cliente.estado === 'activo'),
    [clientesConsulta.data],
  )
  const clienteSeleccionado = useMemo(
    () => clientesActivos.find((cliente) => cliente.id === clienteId),
    [clientesActivos, clienteId],
  )
  const contratosVigentes = useMemo(
    () => (contratosConsulta.data ?? []).filter((contrato) => contratoEstaVigente(contrato)),
    [contratosConsulta.data],
  )
  // También mientras cargan o si fallaron: en su lugar hay un esqueleto o un aviso que lo dice.
  const sinOpciones = clientesActivos.length === 0 || (clienteId !== '' && contratosVigentes.length === 0)
  const nombresPlanes = useMemo(
    () => new Map((planesConsulta.data ?? []).map((plan) => [plan.id, plan.nombre])),
    [planesConsulta.data],
  )

  function cambiarCliente(nuevoClienteId: string) {
    const contactoPrevio = contactoSugeridoDe(clienteSeleccionado)
    const actuales = formulario.getValues('administrador')
    // Si la persona había copiado el contacto del cliente anterior, no se conserva para el nuevo cliente.
    if (
      contactoPrevio &&
      actuales.nombre === contactoPrevio.nombre &&
      actuales.correo === contactoPrevio.correo &&
      actuales.telefono === contactoPrevio.telefono
    ) {
      formulario.setValue('administrador.nombre', '')
      formulario.setValue('administrador.correo', '')
      formulario.setValue('administrador.telefono', '')
    }
    setClienteId(nuevoClienteId)
    setContratoId('')
    setErrorCliente('')
    setErrorContrato('')
  }

  function cambiarContrato(nuevoContratoId: string) {
    setContratoId(nuevoContratoId)
    setErrorContrato('')
  }

  function validarSeleccion(): boolean {
    const faltaCliente = clienteId === ''
    const faltaContrato = contratoId === ''
    setErrorCliente(faltaCliente ? t('fraccionamientos:validacion.clienteRequerido') : '')
    setErrorContrato(!faltaCliente && faltaContrato ? t('fraccionamientos:validacion.contratoRequerido') : '')
    return !faltaCliente && !faltaContrato
  }

  function enviar(datos: DatosAltaFraccionamientoContrato) {
    if (enviandoRef.current || alta.isPending) return
    enviandoRef.current = true
    alta.mutate(
      { contratoId, datos },
      {
        onSuccess: (respuesta) => {
          const nombre = respuesta.fraccionamiento.nombre
          const correo = datos.administrador.correo.trim()
          if (respuesta.correoEnviado) {
            toast.success(t('clientes:altaFraccionamiento.toastEnviado', { nombre }), {
              description: t('clientes:altaFraccionamiento.toastEnviadoDetalle', { correo }),
            })
          } else {
            toast.warning(t('clientes:altaFraccionamiento.toastSinCorreo'), {
              description: t('clientes:altaFraccionamiento.toastSinCorreoDetalle', { correo }),
            })
          }
          alCerrar()
        },
        onError: (error) => {
          if (error instanceof ApiError && error.slug === 'alta-sin-ficha') {
            toast.warning(t('clientes:altaFraccionamiento.toastAltaSinFicha'), {
              description: t('clientes:altaFraccionamiento.toastAltaSinFichaDetalle'),
            })
            alCerrar()
            return
          }
          enviandoRef.current = false
        },
      },
    )
  }

  function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    // Sin cliente y contrato, los demás campos todavía no se ven: no se validan, para que no aparezcan ya en rojo.
    if (!validarSeleccion()) return
    void formulario.handleSubmit(enviar)(evento)
  }

  return (
    <FormularioDialogo
      titulo={t('fraccionamientos:altaFraccionamiento.titulo')}
      descripcion={t('fraccionamientos:altaFraccionamiento.descripcion')}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('fraccionamientos:altaFraccionamiento.enviar')}
      cargando={alta.isPending}
      envioDeshabilitado={sinOpciones}
      onSubmit={manejarEnvio}
    >
      <SelectorClienteActivo
        consulta={clientesConsulta}
        clientesActivos={clientesActivos}
        clienteId={clienteId}
        error={errorCliente}
        alCambiar={cambiarCliente}
      />

      {clienteId ? (
        <SelectorContratoVigente
          consulta={contratosConsulta}
          contratosVigentes={contratosVigentes}
          nombresPlanes={nombresPlanes}
          contratoId={contratoId}
          error={errorContrato}
          alCambiar={cambiarContrato}
        />
      ) : null}

      {contratoId ? (
        <>
          <CamposAltaFraccionamiento
            formulario={formulario}
            contactoCliente={contactoSugeridoDe(clienteSeleccionado)}
          />
          <CampoCodigoAutenticador
            registro={formulario.register('codigo')}
            error={formulario.formState.errors.codigo?.message}
            etiqueta={t('fraccionamientos:codigo.etiqueta')}
            ayuda={t('fraccionamientos:codigo.ayuda')}
          />
        </>
      ) : null}
    </FormularioDialogo>
  )
}

function SelectorClienteActivo({
  consulta,
  clientesActivos,
  clienteId,
  error,
  alCambiar,
}: {
  consulta: ReturnType<typeof useOpcionesClientes>
  clientesActivos: Cliente[]
  clienteId: string
  error: string
  alCambiar: (clienteId: string) => void
}): ReactNode {
  const { t } = useTranslation('fraccionamientos')

  if (consulta.isPending) return <EstadoCargandoLista filas={2} derecha="cifra" />
  if (consulta.isError) {
    if (isPermissionDenied(consulta.error)) return <EstadoSinPermiso />
    return <EstadoError error={consulta.error} alReintentar={() => void consulta.refetch()} />
  }
  if (clientesActivos.length === 0) {
    return <Alert tone="info">{t('altaFraccionamiento.sinClientesActivos')}</Alert>
  }

  return (
    <Campo id="agregar-fracc-cliente" etiqueta={t('altaFraccionamiento.cliente')} error={error} requerido>
      <Select
        value={valorParaSelect(clienteId)}
        onValueChange={(valor) => alCambiar(valorDesdeSelect(valor))}
      >
        <SelectTrigger id="agregar-fracc-cliente">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={VALOR_SELECT_VACIO}>{t('altaFraccionamiento.clientePlaceholder')}</SelectItem>
          {clientesActivos.map((cliente) => (
            <SelectItem key={cliente.id} value={cliente.id}>
              {cliente.razonSocial}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Campo>
  )
}

function formatearVigenciaContrato(
  contrato: Contrato,
  t: ReturnType<typeof useTranslation<'fraccionamientos'>>['t'],
): string {
  if (contrato.vigenteHasta) {
    return t('altaFraccionamiento.vigenciaRango', {
      desde: formatDate(contrato.vigenteDesde),
      hasta: formatDate(contrato.vigenteHasta),
    })
  }
  return t('altaFraccionamiento.vigenciaDesde', { desde: formatDate(contrato.vigenteDesde) })
}

function SelectorContratoVigente({
  consulta,
  contratosVigentes,
  nombresPlanes,
  contratoId,
  error,
  alCambiar,
}: {
  consulta: ReturnType<typeof useContratosCliente>
  contratosVigentes: Contrato[]
  nombresPlanes: ReadonlyMap<string, string>
  contratoId: string
  error: string
  alCambiar: (contratoId: string) => void
}): ReactNode {
  const { t } = useTranslation('fraccionamientos')

  if (consulta.isPending) return <EstadoCargandoLista filas={2} derecha="cifra" />
  if (consulta.isError) {
    if (isPermissionDenied(consulta.error)) return <EstadoSinPermiso />
    return <EstadoError error={consulta.error} alReintentar={() => void consulta.refetch()} />
  }
  if (contratosVigentes.length === 0) {
    return <Alert tone="info">{t('altaFraccionamiento.sinContratosVigentes')}</Alert>
  }

  return (
    <Campo id="agregar-fracc-contrato" etiqueta={t('altaFraccionamiento.contrato')} error={error} requerido>
      <Select
        value={valorParaSelect(contratoId)}
        onValueChange={(valor) => alCambiar(valorDesdeSelect(valor))}
      >
        <SelectTrigger id="agregar-fracc-contrato">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={VALOR_SELECT_VACIO}>{t('altaFraccionamiento.contratoPlaceholder')}</SelectItem>
          {contratosVigentes.map((contrato) => {
            const nombrePlan =
              nombresPlanes.get(contrato.plan.planId) ?? t('altaFraccionamiento.planDesconocido')
            return (
              <SelectItem key={contrato.id} value={contrato.id}>
                {`${nombrePlan} · ${formatearVigenciaContrato(contrato, t)}`}
              </SelectItem>
            )
          })}
        </SelectContent>
      </Select>
    </Campo>
  )
}
