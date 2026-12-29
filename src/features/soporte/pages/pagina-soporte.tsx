import { zodResolver } from '@hookform/resolvers/zod'
import { useId, useState, type ReactNode } from 'react'
import { Controller, useForm } from 'react-hook-form'

import { useOpcionesFraccionamientos } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import { useSesion } from '@/entities/sesion/hooks/use-sesion'
import { puedeVerSeccion } from '@/entities/sesion/secciones'
import { useBuscarResidente } from '@/entities/soporte/hooks/use-soporte'
import {
  esquemaBusquedaResidente,
  MOTIVOS_SOPORTE_RESIDENTE,
  type DatosBusquedaResidente,
  type ResultadoBusquedaResidente,
} from '@/entities/soporte/types'
import { ApiError, getErrorMessage, isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { applyApiFieldErrors, type ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { formatDateTime } from '@/utils/format'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input, Textarea } from '@/components/ui/input'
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
import { ChipEstado, type TonoEstado } from '@/components/patterns/chip-estado'
import { EncabezadoPagina } from '@/components/patterns/encabezado-pagina'
import { EstadoError, EstadoNoEncontrado, EstadoSinPermiso } from '@/components/patterns/estados'
import { Campo } from '@/components/patterns/formulario'
import { Lienzo, LienzoColumnas, LienzoSeccion } from '@/components/patterns/lienzo'

import { AccionesAdministrador } from '../components/acciones-administrador'
import { DialogoCerrarSesiones } from '../components/dialogo-cerrar-sesiones'

const OPCIONES_ERRORES_BUSQUEDA: ApiFieldErrorOptions<DatosBusquedaResidente> = {
  fields: ['fraccionamientoId', 'telefono', 'clave', 'texto'],
  fieldMap: { 'motivo.clave': 'clave', 'motivo.texto': 'texto' },
}

const TONO_VINCULO: Record<ResultadoBusquedaResidente['vinculo'], TonoEstado> = {
  aprobado: 'exito',
  pendiente: 'aviso',
  dado_de_baja: 'neutro',
}

function esResidenteNoEncontrado(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.status === 404 &&
    (error.slug === 'residente-no-encontrado' || error.slug === 'no-encontrado')
  )
}

/** Soporte: consulta explícita de cuenta de residente, cierre de sesiones y atención a administradores. */
export function PaginaSoporte() {
  const { t } = useTranslation(['soporte', 'navegacion'])
  const { data: sesion } = useSesion()
  const papeles = sesion?.papeles ?? []
  const puedeVer = puedeVerSeccion(papeles, 'soporte')
  const opcionesFraccionamientos = useOpcionesFraccionamientos({ enabled: puedeVer })

  function renderContenido(): ReactNode {
    if (!puedeVer) return <EstadoSinPermiso />
    if (opcionesFraccionamientos.isError) {
      if (isPermissionDenied(opcionesFraccionamientos.error)) return <EstadoSinPermiso />
      return (
        <EstadoError
          error={opcionesFraccionamientos.error}
          alReintentar={() => void opcionesFraccionamientos.refetch()}
        />
      )
    }
    return (
      <Lienzo>
        <LienzoColumnas className="xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <LienzoSeccion titulo={t('residente.titulo')}>
            <Card className="p-5">
              <ConsultaResidente
                fraccionamientos={opcionesFraccionamientos.data ?? []}
                cargandoFraccionamientos={opcionesFraccionamientos.isPending}
              />
            </Card>
          </LienzoSeccion>
          <LienzoSeccion titulo={t('administrador.titulo')}>
            <Card className="p-5">
              <AccionesAdministrador
                fraccionamientos={opcionesFraccionamientos.data ?? []}
                cargandoFraccionamientos={opcionesFraccionamientos.isPending}
              />
            </Card>
          </LienzoSeccion>
        </LienzoColumnas>
      </Lienzo>
    )
  }

  return (
    <div className="flex flex-col gap-8">
      <EncabezadoPagina titulo={t('navegacion:secciones.soporte')} />
      {renderContenido()}
    </div>
  )
}

function ConsultaResidente({
  fraccionamientos,
  cargandoFraccionamientos,
}: {
  fraccionamientos: { id: string; nombre: string }[]
  cargandoFraccionamientos: boolean
}) {
  const { t } = useTranslation('soporte')
  const ids = {
    fraccionamiento: useId(),
    telefono: useId(),
    motivoClave: useId(),
    motivoTexto: useId(),
  }
  const busqueda = useBuscarResidente()
  const [errorGeneral, setErrorGeneral] = useState('')
  const [noEncontrado, setNoEncontrado] = useState(false)
  const [hallazgo, setHallazgo] = useState<{
    fraccionamientoId: string
    resultado: ResultadoBusquedaResidente
  } | null>(null)
  const [dialogoCierreAbierto, setDialogoCierreAbierto] = useState(false)

  const formulario = useForm<DatosBusquedaResidente>({
    resolver: zodResolver(esquemaBusquedaResidente),
    defaultValues: {
      fraccionamientoId: '',
      telefono: '',
      clave: MOTIVOS_SOPORTE_RESIDENTE[0],
      texto: '',
    },
  })
  const { errors } = formulario.formState

  function enviar(datos: DatosBusquedaResidente) {
    if (busqueda.isPending) return
    setErrorGeneral('')
    setNoEncontrado(false)
    setHallazgo(null)
    busqueda.mutate(datos, {
      onSuccess: (resultado) => {
        setHallazgo({ fraccionamientoId: datos.fraccionamientoId, resultado })
      },
      onError: (error) => {
        if (esResidenteNoEncontrado(error)) {
          setNoEncontrado(true)
          return
        }
        const { generalMessages } = applyApiFieldErrors(error, formulario.setError, OPCIONES_ERRORES_BUSQUEDA)
        if (generalMessages.length > 0) setErrorGeneral(generalMessages.join('\n'))
        else if (!(error instanceof ApiError)) setErrorGeneral(getErrorMessage(error))
      },
    })
  }

  function reiniciar() {
    setErrorGeneral('')
    setNoEncontrado(false)
    setHallazgo(null)
    setDialogoCierreAbierto(false)
    busqueda.reset()
    formulario.reset({
      fraccionamientoId: '',
      telefono: '',
      clave: MOTIVOS_SOPORTE_RESIDENTE[0],
      texto: '',
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <form className="flex flex-col gap-4" onSubmit={formulario.handleSubmit(enviar)} noValidate>
        {errorGeneral ? (
          <Alert tone="danger" className="whitespace-pre-line">
            {errorGeneral}
          </Alert>
        ) : null}

        <fieldset
          disabled={busqueda.isPending}
          aria-busy={busqueda.isPending || undefined}
          className="flex min-w-0 flex-col gap-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Controller
              control={formulario.control}
              name="fraccionamientoId"
              render={({ field }) => (
                <Campo
                  id={ids.fraccionamiento}
                  etiqueta={t('residente.fraccionamiento')}
                  error={errors.fraccionamientoId?.message}
                  requerido
                >
                  <Select
                    name={field.name}
                    value={valorParaSelect(field.value)}
                    disabled={cargandoFraccionamientos}
                    onValueChange={(valor) => field.onChange(valorDesdeSelect(valor))}
                  >
                    <SelectTrigger id={ids.fraccionamiento} ref={field.ref} onBlur={field.onBlur}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={VALOR_SELECT_VACIO}>{t('residente.elegir')}</SelectItem>
                      {fraccionamientos.map((fraccionamiento) => (
                        <SelectItem key={fraccionamiento.id} value={fraccionamiento.id}>
                          {fraccionamiento.nombre}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Campo>
              )}
            />

            <Campo
              id={ids.telefono}
              etiqueta={t('residente.telefono')}
              ayuda={t('residente.telefonoAyuda')}
              error={errors.telefono?.message}
              requerido
            >
              <Input
                id={ids.telefono}
                type="tel"
                inputMode="numeric"
                maxLength={10}
                autoComplete="off"
                {...formulario.register('telefono')}
              />
            </Campo>

            <Controller
              control={formulario.control}
              name="clave"
              render={({ field }) => (
                <Campo
                  id={ids.motivoClave}
                  etiqueta={t('residente.motivoClave')}
                  error={errors.clave?.message}
                  requerido
                  className="sm:col-span-2"
                >
                  <Select name={field.name} value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id={ids.motivoClave} ref={field.ref} onBlur={field.onBlur}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MOTIVOS_SOPORTE_RESIDENTE.map((clave) => (
                        <SelectItem key={clave} value={clave}>
                          {t(`motivos.${clave}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Campo>
              )}
            />

            <Campo
              id={ids.motivoTexto}
              etiqueta={t('residente.motivoTexto')}
              ayuda={t('residente.motivoTextoAyuda')}
              error={errors.texto?.message}
              requerido
              className="sm:col-span-2"
            >
              <Textarea id={ids.motivoTexto} rows={3} maxLength={500} {...formulario.register('texto')} />
            </Campo>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button type="submit" loading={busqueda.isPending}>
              {t('residente.buscar')}
            </Button>
            {hallazgo || noEncontrado ? (
              <Button type="button" variant="secondary" onClick={reiniciar}>
                {t('residente.limpiar')}
              </Button>
            ) : null}
          </div>
        </fieldset>
      </form>

      {noEncontrado ? (
        <EstadoNoEncontrado
          titulo={t('residente.noEncontradoTitulo')}
          descripcion={t('residente.noEncontradoDescripcion')}
        />
      ) : null}

      {hallazgo ? (
        <ResultadoResidente
          fraccionamientoId={hallazgo.fraccionamientoId}
          resultado={hallazgo.resultado}
          dialogoCierreAbierto={dialogoCierreAbierto}
          alAbrirCierre={() => setDialogoCierreAbierto(true)}
          alCerrarCierre={() => setDialogoCierreAbierto(false)}
        />
      ) : null}
    </div>
  )
}

function ResultadoResidente({
  fraccionamientoId,
  resultado,
  dialogoCierreAbierto,
  alAbrirCierre,
  alCerrarCierre,
}: {
  fraccionamientoId: string
  resultado: ResultadoBusquedaResidente
  dialogoCierreAbierto: boolean
  alAbrirCierre: () => void
  alCerrarCierre: () => void
}) {
  const { t } = useTranslation('soporte')
  const permiteCerrarSesiones = resultado.vinculo === 'aprobado' || resultado.vinculo === 'pendiente'

  return (
    <div className="flex flex-col gap-4 border-t border-borde pt-5">
      <h3 className="text-sm font-semibold">{t('residente.resultadoTitulo')}</h3>
      <dl className="divide-y divide-borde text-sm">
        <div className="flex items-center justify-between gap-4 py-2.5">
          <dt className="text-texto-suave">{t('residente.tipoEtiqueta')}</dt>
          <dd className="font-medium">{t(`residente.tipos.${resultado.tipo}`)}</dd>
        </div>
        <div className="flex items-center justify-between gap-4 py-2.5">
          <dt className="text-texto-suave">{t('residente.vinculoEtiqueta')}</dt>
          <dd>
            <ChipEstado tono={TONO_VINCULO[resultado.vinculo]}>
              {t(`residente.vinculos.${resultado.vinculo}`)}
            </ChipEstado>
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4 py-2.5">
          <dt className="text-texto-suave">{t('residente.dispositivoEtiqueta')}</dt>
          <dd className="text-right font-medium">
            {resultado.dispositivoVinculadoDesde
              ? t('residente.dispositivoDesde', {
                  fecha: formatDateTime(resultado.dispositivoVinculadoDesde),
                })
              : t('residente.sinDispositivo')}
          </dd>
        </div>
      </dl>

      {permiteCerrarSesiones ? (
        <div>
          <Button variant="dangerSoft" onClick={alAbrirCierre}>
            {t('residente.cerrarSesiones')}
          </Button>
        </div>
      ) : (
        <Alert tone="info">{t('residente.cerrarSesionesNoPermitido')}</Alert>
      )}

      <DialogoCerrarSesiones
        fraccionamientoId={fraccionamientoId}
        residenteId={resultado.residenteId}
        abierto={dialogoCierreAbierto}
        alCerrar={alCerrarCierre}
      />
    </div>
  )
}
