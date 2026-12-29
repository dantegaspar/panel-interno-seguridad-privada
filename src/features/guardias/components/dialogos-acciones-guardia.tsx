import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { construirCambioGuardiaEmpresa } from '@/entities/guardia-empresa/api/guardia-empresa.api'
import {
  useActualizarGuardiaEmpresa,
  useDarDeBajaGuardiaEmpresa,
  useTerminarAsignacionGuardia,
} from '@/entities/guardia-empresa/hooks/use-guardia-empresa'
import {
  crearEsquemaEditarGuardiaEmpresa,
  esquemaBajaGuardiaEmpresa,
  esquemaTerminarAsignacionGuardia,
  telefonoGuardiaParaEditar,
  type AsignacionGuardiaEmpresa,
  type CuerpoCambioGuardiaEmpresa,
  type DatosBajaGuardiaEmpresa,
  type DatosEditarGuardiaEmpresa,
  type DatosTerminarAsignacionGuardia,
  type FichaGuardiaEmpresa,
} from '@/entities/guardia-empresa/types'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Alert } from '@/components/ui/alert'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

import { formatearFraccionamientosPendientes } from '../utils/presentacion'

const OPCIONES_ERRORES_EDITAR: ApiFieldErrorOptions<DatosEditarGuardiaEmpresa> = {
  fields: ['nombre', 'telefono', 'fechaAltaLaboral', 'curp', 'puesto', 'fechaAceptacionRegistro', 'codigo'],
}

const OPCIONES_ERRORES_CODIGO: ApiFieldErrorOptions<DatosBajaGuardiaEmpresa> = {
  fields: ['codigo'],
}

export function DialogoEditarGuardia({
  guardia,
  abierto,
  nombresFraccionamientos,
  alCerrar,
}: {
  guardia: FichaGuardiaEmpresa
  abierto: boolean
  nombresFraccionamientos: ReadonlyMap<string, string>
  alCerrar: () => void
}) {
  return (
    <Dialog open={abierto} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        {abierto ? (
          <ContenidoEditarGuardia
            guardia={guardia}
            nombresFraccionamientos={nombresFraccionamientos}
            alCerrar={alCerrar}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function obtenerAvisoEdicion(
  pendientes: readonly string[],
  tieneCuenta: boolean,
  nombresFraccionamientos: ReadonlyMap<string, string>,
  t: ReturnType<typeof useTranslation<'guardias'>>['t'],
) {
  if (pendientes.length > 0) {
    return (
      <Alert tone="alert">
        <p className="font-medium">{t('editar.incompletoTitulo')}</p>
        <p>
          {t('editar.incompletoDescripcion', {
            fraccionamientos: formatearFraccionamientosPendientes(
              pendientes,
              nombresFraccionamientos,
              t('fichaPlantilla.fraccionamientoDesconocido'),
            ),
          })}
        </p>
      </Alert>
    )
  }
  if (tieneCuenta) {
    return <Alert tone="info">{t('editar.avisoCuenta')}</Alert>
  }
  return null
}

function ContenidoEditarGuardia({
  guardia,
  nombresFraccionamientos,
  alCerrar,
}: {
  guardia: FichaGuardiaEmpresa
  nombresFraccionamientos: ReadonlyMap<string, string>
  alCerrar: () => void
}) {
  const { t } = useTranslation('guardias')
  const mutacion = useActualizarGuardiaEmpresa()
  const [pendientes, setPendientes] = useState<string[]>([])
  // Conserva los campos enviados si el API dejó fraccionamientos pendientes, para repetir la misma petición.
  const [cambioPendiente, setCambioPendiente] = useState<Omit<CuerpoCambioGuardiaEmpresa, 'codigo'> | null>(
    null,
  )
  const [errorSinCambios, setErrorSinCambios] = useState('')
  const formulario = useForm<DatosEditarGuardiaEmpresa>({
    resolver: zodResolver(crearEsquemaEditarGuardiaEmpresa(guardia.tieneCuenta)),
    defaultValues: {
      nombre: guardia.nombre,
      telefono: telefonoGuardiaParaEditar(guardia.telefono),
      fechaAltaLaboral: guardia.fechaAltaLaboral,
      curp: '',
      puesto: guardia.puesto,
      fechaAceptacionRegistro: guardia.fechaAceptacionRegistro ?? '',
      codigo: '',
    },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, mutacion, OPCIONES_ERRORES_EDITAR)
  const nombreMostrado = guardia.nombre || t('plantilla.sinNombre')
  const avisoPendientes = obtenerAvisoEdicion(pendientes, guardia.tieneCuenta, nombresFraccionamientos, t)

  function manejarExito(
    respuesta: { nombre: string; fraccionamientosPendientes: string[] },
    cambio: Omit<CuerpoCambioGuardiaEmpresa, 'codigo'>,
  ) {
    if (respuesta.fraccionamientosPendientes.length > 0) {
      setCambioPendiente(cambio)
      setPendientes(respuesta.fraccionamientosPendientes)
      formulario.resetField('codigo')
      formulario.setFocus('codigo')
      toast.warning(t('editar.toastIncompleto'))
      return
    }
    setCambioPendiente(null)
    toast.success(t('editar.toastTitulo', { nombre: respuesta.nombre || t('plantilla.sinNombre') }))
    alCerrar()
  }

  function enviar(datos: DatosEditarGuardiaEmpresa) {
    if (mutacion.isPending) return
    setErrorSinCambios('')
    const cambio = cambioPendiente ?? construirCambioGuardiaEmpresa(guardia, datos)
    if (!cambio) {
      setErrorSinCambios(t('editar.sinCambios'))
      return
    }
    mutacion.mutate(
      { guardiaEmpresaId: guardia.id, cuerpo: { codigo: datos.codigo, ...cambio } },
      { onSuccess: (respuesta) => manejarExito(respuesta, cambio) },
    )
  }

  return (
    <FormularioDialogo
      titulo={t('editar.titulo', { nombre: nombreMostrado })}
      descripcion={t('editar.descripcion')}
      aviso={avisoPendientes}
      error={errorSinCambios || errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={pendientes.length > 0 ? t('editar.repetir') : t('editar.enviar')}
      cargando={mutacion.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      {!guardia.tieneCuenta ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo
            id="editar-guardia-nombre"
            etiqueta={t('alta.nombre')}
            error={errors.nombre?.message}
            requerido
          >
            <Input
              id="editar-guardia-nombre"
              maxLength={150}
              autoComplete="off"
              {...formulario.register('nombre')}
            />
          </Campo>

          <Campo
            id="editar-guardia-telefono"
            etiqueta={t('alta.telefono')}
            ayuda={t('alta.telefonoAyuda')}
            error={errors.telefono?.message}
            requerido
          >
            <Input
              id="editar-guardia-telefono"
              type="tel"
              inputMode="tel"
              autoComplete="off"
              {...formulario.register('telefono')}
            />
          </Campo>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          id="editar-guardia-puesto"
          etiqueta={t('alta.puesto')}
          error={errors.puesto?.message}
          requerido
        >
          <Input
            id="editar-guardia-puesto"
            maxLength={100}
            autoComplete="off"
            {...formulario.register('puesto')}
          />
        </Campo>

        <Campo
          id="editar-guardia-fecha-alta"
          etiqueta={t('alta.fechaAltaLaboral')}
          error={errors.fechaAltaLaboral?.message}
          requerido
        >
          <Input id="editar-guardia-fecha-alta" type="date" {...formulario.register('fechaAltaLaboral')} />
        </Campo>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          id="editar-guardia-curp"
          etiqueta={t('alta.curp')}
          ayuda={t('editar.curpAyuda')}
          error={errors.curp?.message}
        >
          <Input
            id="editar-guardia-curp"
            maxLength={18}
            autoComplete="off"
            spellCheck={false}
            className="uppercase"
            {...formulario.register('curp')}
          />
        </Campo>

        <Campo
          id="editar-guardia-fecha-aceptacion"
          etiqueta={t('alta.fechaAceptacionRegistro')}
          ayuda={t('alta.fechaAceptacionRegistroAyuda')}
          error={errors.fechaAceptacionRegistro?.message}
        >
          <Input
            id="editar-guardia-fecha-aceptacion"
            type="date"
            {...formulario.register('fechaAceptacionRegistro')}
          />
        </Campo>
      </div>

      <CampoCodigoAutenticador
        registro={formulario.register('codigo')}
        error={errors.codigo?.message}
        etiqueta={t('codigo.etiqueta')}
        ayuda={t('codigo.ayuda')}
      />
    </FormularioDialogo>
  )
}

export function DialogoBajaGuardia({
  guardia,
  abierto,
  nombresFraccionamientos,
  alCerrar,
}: {
  guardia: FichaGuardiaEmpresa
  abierto: boolean
  nombresFraccionamientos: ReadonlyMap<string, string>
  alCerrar: () => void
}) {
  return (
    <Dialog open={abierto} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {abierto ? (
          <ContenidoBajaGuardia
            guardia={guardia}
            nombresFraccionamientos={nombresFraccionamientos}
            alCerrar={alCerrar}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function ContenidoBajaGuardia({
  guardia,
  nombresFraccionamientos,
  alCerrar,
}: {
  guardia: FichaGuardiaEmpresa
  nombresFraccionamientos: ReadonlyMap<string, string>
  alCerrar: () => void
}) {
  const { t } = useTranslation('guardias')
  const mutacion = useDarDeBajaGuardiaEmpresa()
  const [pendientes, setPendientes] = useState<string[]>([])
  const esRepeticion = guardia.estado === 'baja_incompleta' || pendientes.length > 0
  const formulario = useForm<DatosBajaGuardiaEmpresa>({
    resolver: zodResolver(esquemaBajaGuardiaEmpresa),
    defaultValues: { codigo: '' },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, mutacion, OPCIONES_ERRORES_CODIGO)
  const nombreMostrado = guardia.nombre || t('plantilla.sinNombre')

  function enviar(datos: DatosBajaGuardiaEmpresa) {
    if (mutacion.isPending) return
    mutacion.mutate(
      { guardiaEmpresaId: guardia.id, datos },
      {
        onSuccess: (respuesta) => {
          if (respuesta.fraccionamientosPendientes.length > 0) {
            setPendientes(respuesta.fraccionamientosPendientes)
            formulario.resetField('codigo')
            formulario.setFocus('codigo')
            toast.warning(t('bajaPlantilla.toastIncompleto'))
            return
          }
          toast.success(t('bajaPlantilla.toastTitulo', { nombre: nombreMostrado }))
          alCerrar()
        },
      },
    )
  }

  return (
    <FormularioDialogo
      titulo={
        esRepeticion
          ? t('bajaPlantilla.tituloRepetir', { nombre: nombreMostrado })
          : t('bajaPlantilla.titulo', { nombre: nombreMostrado })
      }
      descripcion={t('bajaPlantilla.descripcion')}
      aviso={
        pendientes.length > 0 ? (
          <Alert tone="alert">
            <p className="font-medium">{t('bajaPlantilla.incompletoTitulo')}</p>
            <p>
              {t('bajaPlantilla.incompletoDescripcion', {
                fraccionamientos: formatearFraccionamientosPendientes(
                  pendientes,
                  nombresFraccionamientos,
                  t('fichaPlantilla.fraccionamientoDesconocido'),
                ),
              })}
            </p>
          </Alert>
        ) : (
          <Alert tone="alert">
            {esRepeticion ? t('bajaPlantilla.avisoRepetir') : t('bajaPlantilla.aviso')}
          </Alert>
        )
      }
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={esRepeticion ? t('bajaPlantilla.repetir') : t('bajaPlantilla.enviar')}
      varianteEnviar="peligro"
      cargando={mutacion.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <CampoCodigoAutenticador
        registro={formulario.register('codigo')}
        error={errors.codigo?.message}
        etiqueta={t('codigo.etiqueta')}
        ayuda={t('codigo.ayuda')}
      />
    </FormularioDialogo>
  )
}

export function DialogoTerminarAsignacion({
  guardiaEmpresaId,
  asignacion,
  nombreFraccionamiento,
  alCerrar,
}: {
  guardiaEmpresaId: string
  asignacion: AsignacionGuardiaEmpresa | null
  nombreFraccionamiento: string
  alCerrar: () => void
}) {
  return (
    <Dialog open={asignacion !== null} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {asignacion ? (
          <ContenidoTerminarAsignacion
            guardiaEmpresaId={guardiaEmpresaId}
            asignacion={asignacion}
            nombreFraccionamiento={nombreFraccionamiento}
            alCerrar={alCerrar}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function ContenidoTerminarAsignacion({
  guardiaEmpresaId,
  asignacion,
  nombreFraccionamiento,
  alCerrar,
}: {
  guardiaEmpresaId: string
  asignacion: AsignacionGuardiaEmpresa
  nombreFraccionamiento: string
  alCerrar: () => void
}) {
  const { t } = useTranslation('guardias')
  const mutacion = useTerminarAsignacionGuardia()
  const formulario = useForm<DatosTerminarAsignacionGuardia>({
    resolver: zodResolver(esquemaTerminarAsignacionGuardia),
    defaultValues: { codigo: '' },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, mutacion, OPCIONES_ERRORES_CODIGO)

  function enviar(datos: DatosTerminarAsignacionGuardia) {
    if (mutacion.isPending) return
    mutacion.mutate(
      { guardiaEmpresaId, asignacionId: asignacion.id, datos },
      {
        onSuccess: () => {
          toast.success(t('terminarAsignacion.toastTitulo', { fraccionamiento: nombreFraccionamiento }))
          alCerrar()
        },
      },
    )
  }

  return (
    <FormularioDialogo
      titulo={t('terminarAsignacion.titulo')}
      descripcion={t('terminarAsignacion.descripcion', { fraccionamiento: nombreFraccionamiento })}
      aviso={<Alert tone="alert">{t('terminarAsignacion.aviso')}</Alert>}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('terminarAsignacion.enviar')}
      varianteEnviar="peligro"
      cargando={mutacion.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <CampoCodigoAutenticador
        registro={formulario.register('codigo')}
        error={errors.codigo?.message}
        etiqueta={t('codigo.etiqueta')}
        ayuda={t('codigo.ayuda')}
      />
    </FormularioDialogo>
  )
}
