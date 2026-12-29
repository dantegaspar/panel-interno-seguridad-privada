import { zodResolver } from '@hookform/resolvers/zod'
import { Check, Copy } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useAsignarGuardiaPlantilla } from '@/entities/guardia-empresa/hooks/use-guardia-empresa'
import {
  esquemaFormularioAsignacionGuardia,
  fechaHoyGuardias,
  type AsignacionCreada,
  type DatosFormularioAsignacionGuardia,
} from '@/entities/guardia-empresa/types'
import { useTranslation } from '@/lib/i18n'
import { formatDate } from '@/utils/format'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
import { copiarAlPortapapeles } from '@/components/patterns/copiar'
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosFormularioAsignacionGuardia> = {
  fields: ['fraccionamientoId', 'inicio', 'fin', 'codigo'],
}

export interface GuardiaParaAsignar {
  id: string
  nombre: string
}

interface OpcionFraccionamiento {
  id: string
  nombre: string
  estaActivo: boolean
}

interface DialogoAsignarGuardiaProps {
  guardia: GuardiaParaAsignar | null
  fraccionamientos: readonly OpcionFraccionamiento[]
  alCerrar: () => void
}

/**
 * Diálogo para asignar un guardia de plantilla a un fraccionamiento.
 * Si la asignación empieza hoy, muestra el PIN una sola vez únicamente en estado local y lo borra al cerrar.
 * Mientras se envía o se ve el PIN no se cierra con Escape ni con un clic afuera: se perdería sin entregarlo.
 */
export function DialogoAsignarGuardia({ guardia, fraccionamientos, alCerrar }: DialogoAsignarGuardiaProps) {
  const [retenido, setRetenido] = useState(false)

  function cerrar() {
    setRetenido(false)
    alCerrar()
  }

  return (
    <Dialog
      open={guardia !== null}
      onOpenChange={(sigueAbierto) => {
        if (!sigueAbierto && !retenido) cerrar()
      }}
    >
      <DialogContent hideClose={retenido}>
        {guardia ? (
          <ContenidoAsignarGuardia
            guardia={guardia}
            fraccionamientos={fraccionamientos}
            alRetener={setRetenido}
            alCerrar={cerrar}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function ContenidoAsignarGuardia({
  guardia,
  fraccionamientos,
  alRetener,
  alCerrar,
}: {
  guardia: GuardiaParaAsignar
  fraccionamientos: readonly OpcionFraccionamiento[]
  alRetener: (retenido: boolean) => void
  alCerrar: () => void
}) {
  const { t } = useTranslation(['guardias', 'patrones'])
  const mutacion = useAsignarGuardiaPlantilla()
  // El PIN vive solo en memoria mientras el resultado sigue abierto; al cerrar o desmontar se descarta.
  const [resultado, setResultado] = useState<AsignacionCreada | null>(null)
  const [pinCopiado, setPinCopiado] = useState(false)
  const temporizadorCopia = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(temporizadorCopia.current), [])

  const formulario = useForm<DatosFormularioAsignacionGuardia>({
    resolver: zodResolver(esquemaFormularioAsignacionGuardia),
    defaultValues: {
      fraccionamientoId: '',
      inicio: fechaHoyGuardias(),
      fin: '',
      codigo: '',
    },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, mutacion, OPCIONES_ERRORES)
  const fraccionamientosActivos = fraccionamientos.filter((fraccionamiento) => fraccionamiento.estaActivo)

  function cerrarLimpiando() {
    window.clearTimeout(temporizadorCopia.current)
    setPinCopiado(false)
    setResultado(null)
    mutacion.reset()
    alCerrar()
  }

  function nombreFraccionamiento(id: string): string {
    return (
      fraccionamientos.find((fraccionamiento) => fraccionamiento.id === id)?.nombre ??
      t('fichaPlantilla.fraccionamientoDesconocido')
    )
  }

  function enviar(datos: DatosFormularioAsignacionGuardia) {
    if (mutacion.isPending) return
    alRetener(true)
    mutacion.mutate(
      { guardiaEmpresaId: guardia.id, datos },
      {
        onError: () => alRetener(false),
        onSuccess: (asignacionCreada) => {
          alRetener(asignacionCreada.pin !== undefined)
          setResultado(asignacionCreada)
          toast.success(
            t('asignar.toastTitulo', {
              fraccionamiento: nombreFraccionamiento(asignacionCreada.fraccionamientoId),
            }),
          )
          mutacion.reset()
        },
      },
    )
  }

  async function copiarPin(pin: string) {
    try {
      await copiarAlPortapapeles(pin)
      setPinCopiado(true)
      window.clearTimeout(temporizadorCopia.current)
      temporizadorCopia.current = window.setTimeout(() => setPinCopiado(false), 1600)
    } catch {
      toast.error(t('patrones:copiar.error'))
    }
  }

  if (resultado) {
    const fraccionamiento = nombreFraccionamiento(resultado.fraccionamientoId)
    return (
      <div className="flex flex-col gap-4">
        <DialogHeader>
          <DialogTitle className="pr-8 leading-snug">
            {resultado.pin
              ? t('asignar.pinListoTitulo', { fraccionamiento })
              : t('asignar.futuraTitulo', { fraccionamiento })}
          </DialogTitle>
          <DialogDescription>
            {resultado.pin
              ? t('asignar.pinAviso')
              : t('asignar.futuraDescripcion', { inicio: formatDate(resultado.inicio) })}
          </DialogDescription>
        </DialogHeader>

        {resultado.avisos.map((aviso) => (
          <Alert key={aviso.codigo} tone="alert">
            {aviso.texto}
          </Alert>
        ))}

        {resultado.pin ? (
          <div className="flex flex-col gap-3 rounded-xl border border-borde bg-fondo px-4 py-4">
            <span className="text-xs text-texto-suave">{t('asignar.pinEtiqueta')}</span>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="cifras text-3xl font-semibold tracking-widest sm:text-4xl">
                {resultado.pin}
              </span>
              <Button
                type="button"
                variant="secondary"
                className="max-sm:min-h-12"
                onClick={() => void copiarPin(resultado.pin!)}
              >
                {pinCopiado ? <Check aria-hidden /> : <Copy aria-hidden />}
                {pinCopiado ? t('asignar.pinCopiado') : t('asignar.copiarPin')}
              </Button>
            </div>
            <span role="status" className="sr-only">
              {pinCopiado ? t('asignar.pinCopiado') : null}
            </span>
          </div>
        ) : null}

        <DialogFooter>
          <Button type="button" className="max-sm:min-h-12" onClick={cerrarLimpiando}>
            {t('asignar.cerrar')}
          </Button>
        </DialogFooter>
      </div>
    )
  }

  return (
    <FormularioDialogo
      titulo={t('asignar.titulo')}
      descripcion={t('asignar.descripcion')}
      error={errorGeneral}
      alCancelar={cerrarLimpiando}
      etiquetaEnviar={t('asignar.enviar')}
      cargando={mutacion.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <Controller
        control={formulario.control}
        name="fraccionamientoId"
        render={({ field }) => (
          <Campo
            id="asignar-guardia-fraccionamiento"
            etiqueta={t('asignar.fraccionamiento')}
            error={errors.fraccionamientoId?.message}
            requerido
          >
            <Select
              name={field.name}
              value={valorParaSelect(field.value)}
              onValueChange={(valor) => field.onChange(valorDesdeSelect(valor))}
            >
              <SelectTrigger id="asignar-guardia-fraccionamiento" ref={field.ref} onBlur={field.onBlur}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={VALOR_SELECT_VACIO}>{t('asignar.elegirFraccionamiento')}</SelectItem>
                {fraccionamientosActivos.map((fraccionamiento) => (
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
        <Campo
          id="asignar-guardia-inicio"
          etiqueta={t('asignar.inicio')}
          ayuda={t('asignar.inicioAyuda')}
          error={errors.inicio?.message}
          requerido
        >
          <Input id="asignar-guardia-inicio" type="date" {...formulario.register('inicio')} />
        </Campo>

        <Campo
          id="asignar-guardia-fin"
          etiqueta={t('asignar.fin')}
          ayuda={t('asignar.finAyuda')}
          error={errors.fin?.message}
        >
          <Input id="asignar-guardia-fin" type="date" {...formulario.register('fin')} />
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
