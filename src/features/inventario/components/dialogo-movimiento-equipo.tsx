import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'

import {
  useAsignarEquipo,
  useBajaEquipo,
  useDevolverEquipo,
  usePerdidaEquipo,
  useRepararEquipo,
} from '@/entities/equipo/hooks/use-equipo'
import {
  esquemaAsignarEquipo,
  esquemaBajaEquipo,
  esquemaDevolverEquipo,
  esquemaPerdidaEquipo,
  esquemaRepararEquipo,
  MODALIDADES_EQUIPO,
  MOTIVOS_BAJA,
  MOTIVOS_DEVOLUCION,
  MOTIVOS_PERDIDA,
  MOTIVOS_REPARACION,
  type DatosAsignarEquipo,
  type DatosBajaEquipo,
  type DatosDevolverEquipo,
  type DatosPerdidaEquipo,
  type DatosRepararEquipo,
  type Equipo,
} from '@/entities/equipo/types'
import { useOpcionesFraccionamientos } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Alert } from '@/components/ui/alert'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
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
import { EstadoError, EstadoSinPermiso } from '@/components/patterns/estados'
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

import { fechaLocalHoy } from '../utils/presentacion'

interface DialogoEquipoProps {
  equipo: Equipo
  abierto: boolean
  alCerrar: () => void
}

const ERRORES_ASIGNAR: ApiFieldErrorOptions<DatosAsignarEquipo> = {
  fields: ['fraccionamientoId', 'modalidad', 'fecha', 'referenciaActa', 'codigo'],
}

export function DialogoAsignarEquipo({ equipo, abierto, alCerrar }: DialogoEquipoProps) {
  return (
    <Dialog open={abierto} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {abierto ? <FormularioAsignarEquipo equipo={equipo} alCerrar={alCerrar} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioAsignarEquipo({ equipo, alCerrar }: { equipo: Equipo; alCerrar: () => void }) {
  const { t } = useTranslation('inventario')
  const asignar = useAsignarEquipo(equipo.id)
  const fraccionamientos = useOpcionesFraccionamientos()
  const formulario = useForm<DatosAsignarEquipo>({
    resolver: zodResolver(esquemaAsignarEquipo),
    defaultValues: {
      fraccionamientoId: '',
      modalidad: 'renta',
      fecha: fechaLocalHoy(),
      referenciaActa: '',
      codigo: '',
    },
  })
  const modalidad = useWatch({ control: formulario.control, name: 'modalidad' })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, asignar, ERRORES_ASIGNAR)

  function enviar(datos: DatosAsignarEquipo) {
    if (asignar.isPending) return
    asignar.mutate(datos, {
      onSuccess: (actualizado) => {
        toast.success(t('asignar.toastTitulo', { serie: actualizado.numeroSerie }))
        alCerrar()
      },
    })
  }

  return (
    <FormularioDialogo
      titulo={t('asignar.titulo')}
      descripcion={t('asignar.descripcion', {
        tipo: t(`tipo.${equipo.tipo}`),
        modelo: equipo.modelo,
        serie: equipo.numeroSerie,
      })}
      aviso={modalidad === 'venta' ? <Alert tone="alert">{t('asignar.avisoVenta')}</Alert> : null}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('asignar.enviar')}
      cargando={asignar.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <ErrorCargaFraccionamientos
        consulta={fraccionamientos}
        alReintentar={() => void fraccionamientos.refetch()}
      />

      <Controller
        control={formulario.control}
        name="fraccionamientoId"
        render={({ field }) => (
          <Campo
            id="asignar-equipo-fraccionamiento"
            etiqueta={t('asignar.fraccionamiento')}
            error={errors.fraccionamientoId?.message}
            requerido
          >
            <Select
              name={field.name}
              value={valorParaSelect(field.value)}
              disabled={fraccionamientos.isPending || fraccionamientos.isError}
              onValueChange={(valor) => field.onChange(valorDesdeSelect(valor))}
            >
              <SelectTrigger id="asignar-equipo-fraccionamiento" ref={field.ref} onBlur={field.onBlur}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={VALOR_SELECT_VACIO}>{t('asignar.fraccionamientoPlaceholder')}</SelectItem>
                {(fraccionamientos.data ?? []).map((fraccionamiento) => (
                  <SelectItem key={fraccionamiento.id} value={fraccionamiento.id}>
                    {fraccionamiento.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
        )}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Controller
          control={formulario.control}
          name="modalidad"
          render={({ field }) => (
            <Campo
              id="asignar-equipo-modalidad"
              etiqueta={t('asignar.modalidad')}
              error={errors.modalidad?.message}
              requerido
            >
              <Select name={field.name} value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="asignar-equipo-modalidad" ref={field.ref} onBlur={field.onBlur}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MODALIDADES_EQUIPO.map((opcion) => (
                    <SelectItem key={opcion} value={opcion}>
                      {t(`modalidad.${opcion}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Campo>
          )}
        />

        <Campo
          id="asignar-equipo-fecha"
          etiqueta={t('asignar.fecha')}
          error={errors.fecha?.message}
          requerido
        >
          <Input id="asignar-equipo-fecha" type="date" {...formulario.register('fecha')} />
        </Campo>
      </div>

      <Campo
        id="asignar-equipo-acta"
        etiqueta={t('asignar.referenciaActa')}
        error={errors.referenciaActa?.message}
        requerido
      >
        <Input
          id="asignar-equipo-acta"
          maxLength={100}
          autoComplete="off"
          {...formulario.register('referenciaActa')}
        />
      </Campo>

      <CampoCodigoAutenticador
        registro={formulario.register('codigo')}
        error={errors.codigo?.message}
        etiqueta={t('codigo.etiqueta')}
        ayuda={t('codigo.ayuda')}
      />
    </FormularioDialogo>
  )
}

function ErrorCargaFraccionamientos({
  consulta,
  alReintentar,
}: {
  consulta: { isError: boolean; error: unknown }
  alReintentar: () => void
}) {
  if (!consulta.isError) return null
  if (isPermissionDenied(consulta.error)) return <EstadoSinPermiso />
  return <EstadoError error={consulta.error} alReintentar={alReintentar} />
}

type DatosMotivoGenerico = DatosDevolverEquipo | DatosRepararEquipo | DatosPerdidaEquipo | DatosBajaEquipo

const ERRORES_DEVOLVER: ApiFieldErrorOptions<DatosDevolverEquipo> = {
  fields: ['motivo', 'referencia', 'codigo'],
}
const ERRORES_REPARAR: ApiFieldErrorOptions<DatosRepararEquipo> = {
  fields: ['motivo', 'referencia', 'codigo'],
}
const ERRORES_PERDIDA: ApiFieldErrorOptions<DatosPerdidaEquipo> = {
  fields: ['motivo', 'referencia', 'codigo'],
}
const ERRORES_BAJA: ApiFieldErrorOptions<DatosBajaEquipo> = {
  fields: ['motivo', 'referencia', 'codigo'],
}

export function DialogoDevolucionEquipo({ equipo, abierto, alCerrar }: DialogoEquipoProps) {
  return (
    <Dialog open={abierto} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {abierto ? <FormularioDevolucion equipo={equipo} alCerrar={alCerrar} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioDevolucion({ equipo, alCerrar }: { equipo: Equipo; alCerrar: () => void }) {
  const { t } = useTranslation('inventario')
  const mutacion = useDevolverEquipo(equipo.id)
  const formulario = useForm<DatosDevolverEquipo>({
    resolver: zodResolver(esquemaDevolverEquipo),
    defaultValues: { motivo: MOTIVOS_DEVOLUCION[0], referencia: '', codigo: '' },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, mutacion, ERRORES_DEVOLVER)

  function enviar(datos: DatosDevolverEquipo) {
    if (mutacion.isPending) return
    mutacion.mutate(datos, {
      onSuccess: (actualizado) => {
        toast.success(t('devolucion.toastTitulo', { serie: actualizado.numeroSerie }))
        alCerrar()
      },
    })
  }

  return (
    <FormularioMovimientoMotivo
      prefijo="devolucion"
      selectorMotivo={
        <Controller
          control={formulario.control}
          name="motivo"
          render={({ field }) => (
            <Campo
              id="devolucion-equipo-motivo"
              etiqueta={t('devolucion.motivo')}
              error={errors.motivo?.message}
              requerido
            >
              <Select name={field.name} value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="devolucion-equipo-motivo" ref={field.ref} onBlur={field.onBlur}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MOTIVOS_DEVOLUCION.map((motivo) => (
                    <SelectItem key={motivo} value={motivo}>
                      {t(`motivos.${motivo}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Campo>
          )}
        />
      }
      registroReferencia={formulario.register('referencia')}
      registroCodigo={formulario.register('codigo')}
      errores={errors}
      errorGeneral={errorGeneral}
      cargando={mutacion.isPending}
      alCancelar={alCerrar}
      onSubmit={formulario.handleSubmit(enviar)}
    />
  )
}

export function DialogoReparacionEquipo({ equipo, abierto, alCerrar }: DialogoEquipoProps) {
  return (
    <Dialog open={abierto} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {abierto ? <FormularioReparacion equipo={equipo} alCerrar={alCerrar} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioReparacion({ equipo, alCerrar }: { equipo: Equipo; alCerrar: () => void }) {
  const { t } = useTranslation('inventario')
  const mutacion = useRepararEquipo(equipo.id)
  const formulario = useForm<DatosRepararEquipo>({
    resolver: zodResolver(esquemaRepararEquipo),
    defaultValues: { motivo: MOTIVOS_REPARACION[0], referencia: '', codigo: '' },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, mutacion, ERRORES_REPARAR)

  function enviar(datos: DatosRepararEquipo) {
    if (mutacion.isPending) return
    mutacion.mutate(datos, {
      onSuccess: (actualizado) => {
        toast.success(t('reparacion.toastTitulo', { serie: actualizado.numeroSerie }))
        alCerrar()
      },
    })
  }

  return (
    <FormularioMovimientoMotivo
      prefijo="reparacion"
      selectorMotivo={
        <Controller
          control={formulario.control}
          name="motivo"
          render={({ field }) => (
            <Campo
              id="reparacion-equipo-motivo"
              etiqueta={t('reparacion.motivo')}
              error={errors.motivo?.message}
              requerido
            >
              <Select name={field.name} value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="reparacion-equipo-motivo" ref={field.ref} onBlur={field.onBlur}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MOTIVOS_REPARACION.map((motivo) => (
                    <SelectItem key={motivo} value={motivo}>
                      {t(`motivos.${motivo}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Campo>
          )}
        />
      }
      registroReferencia={formulario.register('referencia')}
      registroCodigo={formulario.register('codigo')}
      errores={errors}
      errorGeneral={errorGeneral}
      cargando={mutacion.isPending}
      alCancelar={alCerrar}
      onSubmit={formulario.handleSubmit(enviar)}
    />
  )
}

export function DialogoPerdidaEquipo({ equipo, abierto, alCerrar }: DialogoEquipoProps) {
  return (
    <Dialog open={abierto} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {abierto ? <FormularioPerdida equipo={equipo} alCerrar={alCerrar} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioPerdida({ equipo, alCerrar }: { equipo: Equipo; alCerrar: () => void }) {
  const { t } = useTranslation('inventario')
  const mutacion = usePerdidaEquipo(equipo.id)
  const formulario = useForm<DatosPerdidaEquipo>({
    resolver: zodResolver(esquemaPerdidaEquipo),
    defaultValues: { motivo: MOTIVOS_PERDIDA[0], referencia: '', codigo: '' },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, mutacion, ERRORES_PERDIDA)

  function enviar(datos: DatosPerdidaEquipo) {
    if (mutacion.isPending) return
    mutacion.mutate(datos, {
      onSuccess: (actualizado) => {
        toast.success(t('perdida.toastTitulo', { serie: actualizado.numeroSerie }))
        alCerrar()
      },
    })
  }

  return (
    <FormularioMovimientoMotivo
      prefijo="perdida"
      aviso={<Alert tone="alert">{t('perdida.aviso')}</Alert>}
      varianteEnviar="peligro"
      selectorMotivo={
        <Controller
          control={formulario.control}
          name="motivo"
          render={({ field }) => (
            <Campo
              id="perdida-equipo-motivo"
              etiqueta={t('perdida.motivo')}
              error={errors.motivo?.message}
              requerido
            >
              <Select name={field.name} value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="perdida-equipo-motivo" ref={field.ref} onBlur={field.onBlur}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MOTIVOS_PERDIDA.map((motivo) => (
                    <SelectItem key={motivo} value={motivo}>
                      {t(`motivos.${motivo}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Campo>
          )}
        />
      }
      registroReferencia={formulario.register('referencia')}
      registroCodigo={formulario.register('codigo')}
      errores={errors}
      errorGeneral={errorGeneral}
      cargando={mutacion.isPending}
      alCancelar={alCerrar}
      onSubmit={formulario.handleSubmit(enviar)}
    />
  )
}

export function DialogoBajaEquipo({ equipo, abierto, alCerrar }: DialogoEquipoProps) {
  return (
    <Dialog open={abierto} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>{abierto ? <FormularioBaja equipo={equipo} alCerrar={alCerrar} /> : null}</DialogContent>
    </Dialog>
  )
}

function FormularioBaja({ equipo, alCerrar }: { equipo: Equipo; alCerrar: () => void }) {
  const { t } = useTranslation('inventario')
  const mutacion = useBajaEquipo(equipo.id)
  const formulario = useForm<DatosBajaEquipo>({
    resolver: zodResolver(esquemaBajaEquipo),
    defaultValues: { motivo: MOTIVOS_BAJA[0], referencia: '', codigo: '' },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, mutacion, ERRORES_BAJA)

  function enviar(datos: DatosBajaEquipo) {
    if (mutacion.isPending) return
    mutacion.mutate(datos, {
      onSuccess: (actualizado) => {
        toast.success(t('baja.toastTitulo', { serie: actualizado.numeroSerie }))
        alCerrar()
      },
    })
  }

  return (
    <FormularioMovimientoMotivo
      prefijo="baja"
      aviso={<Alert tone="danger">{t('baja.aviso')}</Alert>}
      varianteEnviar="peligro"
      selectorMotivo={
        <Controller
          control={formulario.control}
          name="motivo"
          render={({ field }) => (
            <Campo
              id="baja-equipo-motivo"
              etiqueta={t('baja.motivo')}
              error={errors.motivo?.message}
              requerido
            >
              <Select name={field.name} value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="baja-equipo-motivo" ref={field.ref} onBlur={field.onBlur}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MOTIVOS_BAJA.map((motivo) => (
                    <SelectItem key={motivo} value={motivo}>
                      {t(`motivos.${motivo}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Campo>
          )}
        />
      }
      registroReferencia={formulario.register('referencia')}
      registroCodigo={formulario.register('codigo')}
      errores={errors}
      errorGeneral={errorGeneral}
      cargando={mutacion.isPending}
      alCancelar={alCerrar}
      onSubmit={formulario.handleSubmit(enviar)}
    />
  )
}

interface FormularioMovimientoMotivoProps {
  prefijo: 'devolucion' | 'reparacion' | 'perdida' | 'baja'
  selectorMotivo: React.ReactNode
  aviso?: React.ReactNode
  varianteEnviar?: 'primario' | 'peligro'
  registroReferencia: ReturnType<ReturnType<typeof useForm<DatosMotivoGenerico>>['register']>
  registroCodigo: ReturnType<ReturnType<typeof useForm<DatosMotivoGenerico>>['register']>
  errores: {
    motivo?: { message?: string }
    referencia?: { message?: string }
    codigo?: { message?: string }
  }
  errorGeneral: string
  cargando: boolean
  alCancelar: () => void
  onSubmit: React.FormEventHandler<HTMLFormElement>
}

function FormularioMovimientoMotivo({
  prefijo,
  selectorMotivo,
  aviso,
  varianteEnviar = 'primario',
  registroReferencia,
  registroCodigo,
  errores,
  errorGeneral,
  cargando,
  alCancelar,
  onSubmit,
}: FormularioMovimientoMotivoProps) {
  const { t } = useTranslation('inventario')
  const idReferencia = `${prefijo}-equipo-referencia`

  return (
    <FormularioDialogo
      titulo={t(`${prefijo}.titulo`)}
      descripcion={t(`${prefijo}.descripcion`)}
      aviso={aviso}
      error={errorGeneral}
      alCancelar={alCancelar}
      etiquetaEnviar={t(`${prefijo}.enviar`)}
      varianteEnviar={varianteEnviar}
      cargando={cargando}
      onSubmit={onSubmit}
    >
      {selectorMotivo}

      <Campo
        id={idReferencia}
        etiqueta={t(`${prefijo}.referencia`)}
        ayuda={t(`${prefijo}.referenciaAyuda`)}
        error={errores.referencia?.message}
      >
        <Input id={idReferencia} maxLength={100} autoComplete="off" {...registroReferencia} />
      </Campo>

      <CampoCodigoAutenticador
        registro={registroCodigo}
        error={errores.codigo?.message}
        etiqueta={t('codigo.etiqueta')}
        ayuda={t('codigo.ayuda')}
      />
    </FormularioDialogo>
  )
}
