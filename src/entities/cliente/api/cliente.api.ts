import { apiClient } from '@/lib/api/client'
import type { components } from '@/types/api'

import {
  esquemaCliente,
  esquemaContrato,
  esquemaFichaCliente,
  esquemaListaClientes,
  esquemaListaContratos,
  esquemaRespuestaAltaFraccionamiento,
  esquemaRespuestaBajaCliente,
  normalizarTelefonoCliente,
  type Cliente,
  type Contrato,
  type DatosAltaCliente,
  type DatosAltaFraccionamientoContrato,
  type DatosBajaCliente,
  type DatosEditarCliente,
  type DatosFormularioContrato,
  type DatosReactivarCliente,
  type FichaCliente,
  type ListaClientes,
  type RespuestaAltaFraccionamiento,
  type RespuestaBajaCliente,
} from '../types'

export const POR_PAGINA_CLIENTES = 20

type CuerpoCambioCliente = components['schemas']['UpdateClienteDto']
type CuerpoCambioContacto = components['schemas']['CambioDeContactoDto']
type CuerpoCambioContrato = components['schemas']['CambioDeContratoDto']

function construirContactoCambiado(
  actual: Cliente['contacto'],
  datos: DatosEditarCliente['contacto'],
): CuerpoCambioContacto | undefined {
  const cambio: CuerpoCambioContacto = {}
  const nombre = datos.nombre.trim()
  const correo = datos.correo.trim()
  const telefono = normalizarTelefonoCliente(datos.telefono)
  if (nombre !== actual.nombre) cambio.nombre = nombre
  if (correo !== actual.correo) cambio.correo = correo
  if (telefono !== actual.telefono) cambio.telefono = telefono
  return Object.keys(cambio).length > 0 ? cambio : undefined
}

/** Construye el cuerpo mínimo de PATCH para editar los datos de un cliente. */
export function construirCambioCliente(
  actual: Cliente,
  datos: DatosEditarCliente,
): CuerpoCambioCliente | null {
  const cambio: Partial<CuerpoCambioCliente> = {}
  const razonSocial = datos.razonSocial.trim()
  const rfc = datos.rfc.trim().toUpperCase()
  const domicilioFiscal = datos.domicilioFiscal.trim()

  if (razonSocial !== actual.razonSocial) cambio.razonSocial = razonSocial
  if (rfc !== actual.rfc) cambio.rfc = rfc
  if (datos.tipo !== actual.tipo) cambio.tipo = datos.tipo
  if (domicilioFiscal !== actual.domicilioFiscal) cambio.domicilioFiscal = domicilioFiscal

  const contacto = construirContactoCambiado(actual.contacto, datos.contacto)
  if (contacto) cambio.contacto = contacto

  if (Object.keys(cambio).length === 0) return null
  return { codigo: datos.codigo, ...cambio }
}

function mismosPaquetes(actuales: Contrato['paquetes'], seleccionados: string[]): boolean {
  if (actuales.length !== seleccionados.length) return false
  const conjunto = new Set(actuales.map((paquete) => paquete.paqueteId))
  return seleccionados.every((id) => conjunto.has(id))
}

/** Construye el cuerpo mínimo de PATCH para cambiar un contrato. */
export function construirCambioContrato(
  actual: Contrato,
  datos: DatosFormularioContrato,
): CuerpoCambioContrato | null {
  const cambio: Partial<CuerpoCambioContrato> = {}
  if (datos.planId !== actual.plan.planId) cambio.planId = datos.planId
  if (!mismosPaquetes(actual.paquetes, datos.paqueteIds)) cambio.paqueteIds = datos.paqueteIds
  if (datos.vigenteDesde !== actual.vigenteDesde) cambio.vigenteDesde = datos.vigenteDesde
  const finNuevo = datos.vigenteHasta === '' ? null : datos.vigenteHasta
  if (finNuevo !== actual.vigenteHasta) cambio.vigenteHasta = finNuevo
  if (datos.modalidadDeTablets !== actual.modalidadDeTablets) {
    cambio.modalidadDeTablets = datos.modalidadDeTablets
  }

  if (Object.keys(cambio).length === 0) return null
  return { codigo: datos.codigo, ...cambio }
}

/** Lista paginada de clientes de la empresa. */
export async function listarClientes(
  { pagina, porPagina = POR_PAGINA_CLIENTES }: { pagina: number; porPagina?: number },
  signal?: AbortSignal,
): Promise<ListaClientes> {
  const respuesta = await apiClient.GET('/empresa/clientes', {
    params: { query: { pagina, porPagina } },
    signal,
  })
  return esquemaListaClientes.parse(respuesta)
}

/** Recorre todas las páginas de clientes, con el tope de 50 por página del API. */
export async function listarTodosLosClientes(signal?: AbortSignal): Promise<Cliente[]> {
  const todos: Cliente[] = []
  for (let pagina = 1; ; pagina += 1) {
    const respuesta = await listarClientes({ pagina, porPagina: 50 }, signal)
    todos.push(...respuesta.clientes)
    if (respuesta.clientes.length === 0 || todos.length >= respuesta.total) return todos
  }
}

/** Ficha de un cliente con total de fraccionamientos y sus contratos si el papel tiene acceso. */
export async function obtenerFichaCliente(clienteId: string, signal?: AbortSignal): Promise<FichaCliente> {
  const respuesta = await apiClient.GET('/empresa/clientes/{clienteId}', {
    params: { path: { clienteId } },
    signal,
  })
  return esquemaFichaCliente.parse(respuesta)
}

/** Lista los contratos de un cliente, del más reciente al más antiguo. */
export async function listarContratosCliente(clienteId: string, signal?: AbortSignal): Promise<Contrato[]> {
  const respuesta = await apiClient.GET('/empresa/clientes/{clienteId}/contratos', {
    params: { path: { clienteId } },
    signal,
  })
  return esquemaListaContratos.parse(respuesta)
}

/** Da de alta un cliente nuevo en la empresa. */
export async function darDeAltaCliente(datos: DatosAltaCliente): Promise<Cliente> {
  const respuesta = await apiClient.POST('/empresa/clientes', {
    body: {
      codigo: datos.codigo,
      razonSocial: datos.razonSocial.trim(),
      rfc: datos.rfc.trim().toUpperCase(),
      tipo: datos.tipo,
      domicilioFiscal: datos.domicilioFiscal.trim(),
      contacto: {
        nombre: datos.contacto.nombre.trim(),
        correo: datos.contacto.correo.trim(),
        telefono: `+52${datos.contacto.telefono.trim()}`,
      },
    },
  })
  return esquemaCliente.parse(respuesta)
}

/** Actualiza solo los datos que cambiaron de un cliente. */
export async function actualizarCliente(
  clienteId: string,
  actual: Cliente,
  datos: DatosEditarCliente,
): Promise<Cliente> {
  const body = construirCambioCliente(actual, datos)
  if (!body) throw new Error('Sin cambios')
  const respuesta = await apiClient.PATCH('/empresa/clientes/{clienteId}', {
    params: { path: { clienteId } },
    body,
  })
  return esquemaCliente.parse(respuesta)
}

/** Da de baja a un cliente, termina sus contratos y da de baja sus fraccionamientos. */
export async function darDeBajaCliente(
  clienteId: string,
  datos: DatosBajaCliente,
): Promise<RespuestaBajaCliente> {
  const respuesta = await apiClient.POST('/empresa/clientes/{clienteId}/baja', {
    params: { path: { clienteId } },
    body: {
      codigo: datos.codigo,
      motivo: datos.motivo,
    },
  })
  if (respuesta === undefined) return { equipoPorRecuperar: [] }
  return esquemaRespuestaBajaCliente.parse(respuesta)
}

/** Reactiva a un cliente dado de baja (204 sin cuerpo). */
export async function reactivarCliente(clienteId: string, datos: DatosReactivarCliente): Promise<void> {
  await apiClient.POST('/empresa/clientes/{clienteId}/reactivacion', {
    params: { path: { clienteId } },
    body: { codigo: datos.codigo },
  })
}

/** Da de alta un contrato para un cliente activo. */
export async function darDeAltaContrato(
  clienteId: string,
  datos: DatosFormularioContrato,
): Promise<Contrato> {
  const respuesta = await apiClient.POST('/empresa/clientes/{clienteId}/contratos', {
    params: { path: { clienteId } },
    body: {
      codigo: datos.codigo,
      planId: datos.planId,
      paqueteIds: datos.paqueteIds,
      vigenteDesde: datos.vigenteDesde,
      ...(datos.vigenteHasta !== '' ? { vigenteHasta: datos.vigenteHasta } : {}),
      modalidadDeTablets: datos.modalidadDeTablets,
    },
  })
  return esquemaContrato.parse(respuesta)
}

/** Actualiza solo los campos modificados de un contrato. */
export async function actualizarContrato(
  contratoId: string,
  actual: Contrato,
  datos: DatosFormularioContrato,
): Promise<Contrato> {
  const body = construirCambioContrato(actual, datos)
  if (!body) throw new Error('Sin cambios')
  const respuesta = await apiClient.PATCH('/empresa/contratos/{contratoId}', {
    params: { path: { contratoId } },
    body,
  })
  return esquemaContrato.parse(respuesta)
}

/** Da de alta un fraccionamiento con su primer administrador desde un contrato vigente. */
export async function darDeAltaFraccionamientoContrato(
  contratoId: string,
  datos: DatosAltaFraccionamientoContrato,
): Promise<RespuestaAltaFraccionamiento> {
  const numeroInterior = datos.domicilio.numeroInterior.trim()
  const zonaHoraria = datos.zonaHoraria.trim()
  const respuesta = await apiClient.POST('/empresa/contratos/{contratoId}/fraccionamientos', {
    params: { path: { contratoId } },
    body: {
      codigo: datos.codigo,
      nombre: datos.nombre.trim(),
      domicilio: {
        calle: datos.domicilio.calle.trim(),
        numeroExterior: datos.domicilio.numeroExterior.trim(),
        ...(numeroInterior !== '' ? { numeroInterior } : {}),
        colonia: datos.domicilio.colonia.trim(),
        codigoPostal: datos.domicilio.codigoPostal.trim(),
        municipio: datos.domicilio.municipio.trim(),
        entidadFederativaClave: datos.domicilio.entidadFederativaClave,
      },
      ...(zonaHoraria !== '' ? { zonaHoraria } : {}),
      administrador: {
        nombre: datos.administrador.nombre.trim(),
        correo: datos.administrador.correo.trim(),
        telefono: `+52${datos.administrador.telefono.trim()}`,
      },
      puedeGestionarListaRestringida: datos.puedeGestionarListaRestringida,
    },
  })
  return esquemaRespuestaAltaFraccionamiento.parse(respuesta)
}
