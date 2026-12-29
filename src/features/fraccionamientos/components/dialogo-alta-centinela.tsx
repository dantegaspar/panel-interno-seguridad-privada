import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useEquiposCentinelaFraccionamiento } from '@/entities/equipo/hooks/use-equipo'
import type { Equipo } from '@/entities/equipo/types'
import { useDarDeAltaCentinela, useTodosLosCentinelas } from '@/entities/instalacion/hooks/use-instalacion'
import { esquemaAltaCentinela, type DatosAltaCentinela } from '@/entities/instalacion/types'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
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
import { EstadoCargandoLista, EstadoError } from '@/components/patterns/estados'
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosAltaCentinela> = {
  fields: ['equipoId', 'nombre', 'codigo'],
}

const ESTADOS_CONECTABLES = new Set<Equipo['estado']>(['asignado', 'instalado', 'vendido'])

function filtrarEquiposDisponibles(
  equipos: readonly Equipo[],
  fraccionamientoId: string,
  idsEnlazados: ReadonlySet<string>,
): Equipo[] {
  return equipos.filter((equipo) => {
    const perteneceAlFraccionamiento =
      equipo.asignacion === null || equipo.asignacion.fraccionamientoId === fraccionamientoId
    return (
      equipo.tipo === 'centinela' &&
      ESTADOS_CONECTABLES.has(equipo.estado) &&
      perteneceAlFraccionamiento &&
      !idsEnlazados.has(equipo.id)
    )
  })
}

interface DialogoAltaCentinelaProps {
  fraccionamientoId: string
  abierto: boolean
  alCompletarAlta: () => void
  alCerrar: () => void
}

/** Diálogo para dar de alta un Centinela a partir de un equipo libre asignado al fraccionamiento. */
export function DialogoAltaCentinela({
  fraccionamientoId,
  abierto,
  alCompletarAlta,
  alCerrar,
}: DialogoAltaCentinelaProps) {
  return (
    <Dialog open={abierto} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {abierto ? (
          <FormularioAltaCentinela
            fraccionamientoId={fraccionamientoId}
            alCompletarAlta={alCompletarAlta}
            alCerrar={alCerrar}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

/** Sin equipos libres no hay nada que capturar: en vez del formulario se ofrece ir a asignar uno. */
function SinEquiposCentinela({ alCerrar }: { alCerrar: () => void }) {
  const { t } = useTranslation(['instalacion', 'comun'])

  return (
    <div className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle className="pr-8 leading-snug">{t('centinelas.alta.titulo')}</DialogTitle>
        <DialogDescription>{t('centinelas.alta.sinEquipos')}</DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <Button variant="secondary" onClick={alCerrar}>
          {t('comun:acciones.cancelar')}
        </Button>
        <Button asChild>
          {/* Sin filtrar por fraccionamiento: los que se pueden asignar todavía no tienen uno. */}
          <Link to="/inventario" search={{ tipo: 'centinela' }} onClick={alCerrar}>
            {t('centinelas.alta.irAInventario')}
            <ArrowRight aria-hidden />
          </Link>
        </Button>
      </DialogFooter>
    </div>
  )
}

function FormularioAltaCentinela({
  fraccionamientoId,
  alCompletarAlta,
  alCerrar,
}: Omit<DialogoAltaCentinelaProps, 'abierto'>) {
  const { t } = useTranslation('instalacion')
  const alta = useDarDeAltaCentinela(fraccionamientoId)
  const equipos = useEquiposCentinelaFraccionamiento(fraccionamientoId)
  const centinelasVigentes = useTodosLosCentinelas(fraccionamientoId)

  const formulario = useForm<DatosAltaCentinela>({
    resolver: zodResolver(esquemaAltaCentinela),
    defaultValues: {
      equipoId: '',
      nombre: '',
      codigo: '',
    },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, alta, OPCIONES_ERRORES)

  const cargandoOpciones = equipos.isPending || centinelasVigentes.isPending
  const opcionesListas = equipos.isSuccess && centinelasVigentes.isSuccess
  const idsEnlazados = new Set(
    (centinelasVigentes.data ?? []).flatMap((centinela) => (centinela.equipo ? [centinela.equipo.id] : [])),
  )
  const disponibles = opcionesListas
    ? filtrarEquiposDisponibles(equipos.data, fraccionamientoId, idsEnlazados)
    : []
  const sinEquiposLibres = opcionesListas && disponibles.length === 0

  function enviar(datos: DatosAltaCentinela) {
    if (alta.isPending) return
    alta.mutate(datos, {
      onSuccess: (respuesta) => {
        alCompletarAlta()
        toast.success(t('centinelas.alta.toastTitulo', { nombre: respuesta.nombre }))
        alCerrar()
      },
    })
  }

  if (sinEquiposLibres) return <SinEquiposCentinela alCerrar={alCerrar} />

  return (
    <FormularioDialogo
      titulo={t('centinelas.alta.titulo')}
      descripcion={t('centinelas.alta.descripcion')}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('centinelas.alta.enviar')}
      cargando={alta.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      {cargandoOpciones ? <EstadoCargandoLista filas={2} derecha="cifra" /> : null}
      {equipos.isError ? (
        <EstadoError error={equipos.error} alReintentar={() => void equipos.refetch()} />
      ) : null}
      {centinelasVigentes.isError ? (
        <EstadoError
          error={centinelasVigentes.error}
          alReintentar={() => void centinelasVigentes.refetch()}
        />
      ) : null}

      <Controller
        control={formulario.control}
        name="equipoId"
        render={({ field }) => (
          <Campo
            id="alta-centinela-equipo"
            etiqueta={t('centinelas.alta.equipo')}
            error={errors.equipoId?.message}
            requerido
          >
            <Select
              name={field.name}
              value={valorParaSelect(field.value)}
              disabled={!opcionesListas}
              onValueChange={(valor) => field.onChange(valorDesdeSelect(valor))}
            >
              <SelectTrigger id="alta-centinela-equipo" ref={field.ref} onBlur={field.onBlur}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={VALOR_SELECT_VACIO}>{t('centinelas.alta.equipoPlaceholder')}</SelectItem>
                {disponibles.map((equipo) => (
                  <SelectItem key={equipo.id} value={equipo.id}>
                    {t('centinelas.alta.opcionEquipo', {
                      modelo: equipo.modelo,
                      serie: equipo.numeroSerie,
                    })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
        )}
      />

      <Campo
        id="alta-centinela-nombre"
        etiqueta={t('centinelas.alta.nombre')}
        ayuda={t('centinelas.alta.nombreAyuda')}
        error={errors.nombre?.message}
        requerido
      >
        <Input
          id="alta-centinela-nombre"
          maxLength={60}
          autoComplete="off"
          {...formulario.register('nombre')}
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
