import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useEditarEquipo } from '@/entities/equipo/hooks/use-equipo'
import {
  centavosAPesosTexto,
  esquemaEditarEquipo,
  pesosACentavos,
  type CambiosEquipo,
  type DatosEditarEquipo,
  type Equipo,
} from '@/entities/equipo/types'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosEditarEquipo> = {
  fields: ['modelo', 'numeroSerie', 'costoPesos', 'finGarantia', 'codigo'],
  fieldMap: { costoEnCentavos: 'costoPesos' },
}

interface DialogoEditarEquipoProps {
  equipo: Equipo
  abierto: boolean
  alCerrar: () => void
}

/** Diálogo para actualizar los datos editables de un equipo (PATCH con solo lo que cambió). */
export function DialogoEditarEquipo({ equipo, abierto, alCerrar }: DialogoEditarEquipoProps) {
  return (
    <Dialog open={abierto} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {abierto ? <FormularioEditarEquipo equipo={equipo} alCerrar={alCerrar} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioEditarEquipo({ equipo, alCerrar }: { equipo: Equipo; alCerrar: () => void }) {
  const { t } = useTranslation('inventario')
  const editar = useEditarEquipo(equipo.id)
  const [avisoSinCambios, setAvisoSinCambios] = useState('')
  const formulario = useForm<DatosEditarEquipo>({
    resolver: zodResolver(esquemaEditarEquipo),
    defaultValues: {
      modelo: equipo.modelo,
      numeroSerie: equipo.numeroSerie,
      costoPesos: centavosAPesosTexto(equipo.costoEnCentavos),
      finGarantia: equipo.finGarantia ?? '',
      codigo: '',
    },
  })
  const { errors } = formulario.formState
  const errorApi = useErroresFormularioCodigo(formulario, editar, OPCIONES_ERRORES)
  const errorGeneral = avisoSinCambios || errorApi

  function enviar(datos: DatosEditarEquipo) {
    if (editar.isPending) return
    const modeloNuevo = datos.modelo.trim()
    const serieNueva = datos.numeroSerie.trim()
    const costoNuevo = pesosACentavos(datos.costoPesos)
    const garantiaNueva = datos.finGarantia.trim() || null
    if (costoNuevo === null) return

    const cambios: CambiosEquipo = { codigo: datos.codigo }
    let hayCambios = false
    if (modeloNuevo !== equipo.modelo) {
      cambios.modelo = modeloNuevo
      hayCambios = true
    }
    if (serieNueva !== equipo.numeroSerie) {
      cambios.numeroSerie = serieNueva
      hayCambios = true
    }
    if (costoNuevo !== equipo.costoEnCentavos) {
      cambios.costoEnCentavos = costoNuevo
      hayCambios = true
    }
    if (garantiaNueva !== equipo.finGarantia) {
      cambios.finGarantia = garantiaNueva
      hayCambios = true
    }

    if (!hayCambios) {
      setAvisoSinCambios(t('editarEquipo.sinCambios'))
      return
    }

    setAvisoSinCambios('')
    editar.mutate(cambios, {
      onSuccess: (actualizado) => {
        toast.success(t('editarEquipo.toastTitulo', { serie: actualizado.numeroSerie }))
        alCerrar()
      },
    })
  }

  return (
    <FormularioDialogo
      titulo={t('editarEquipo.titulo')}
      descripcion={t('editarEquipo.descripcion')}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('editarEquipo.enviar')}
      cargando={editar.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          id="editar-equipo-modelo"
          etiqueta={t('editarEquipo.modelo')}
          error={errors.modelo?.message}
          requerido
        >
          <Input
            id="editar-equipo-modelo"
            maxLength={100}
            autoComplete="off"
            {...formulario.register('modelo', { onChange: () => setAvisoSinCambios('') })}
          />
        </Campo>

        <Campo
          id="editar-equipo-serie"
          etiqueta={t('editarEquipo.numeroSerie')}
          ayuda={t('editarEquipo.numeroSerieAyuda')}
          error={errors.numeroSerie?.message}
          requerido
        >
          <Input
            id="editar-equipo-serie"
            maxLength={100}
            autoComplete="off"
            spellCheck={false}
            {...formulario.register('numeroSerie', { onChange: () => setAvisoSinCambios('') })}
          />
        </Campo>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          id="editar-equipo-costo"
          etiqueta={t('editarEquipo.costo')}
          error={errors.costoPesos?.message}
          requerido
        >
          <Input
            id="editar-equipo-costo"
            inputMode="decimal"
            autoComplete="off"
            {...formulario.register('costoPesos', { onChange: () => setAvisoSinCambios('') })}
          />
        </Campo>

        <Campo
          id="editar-equipo-garantia"
          etiqueta={t('editarEquipo.finGarantia')}
          ayuda={t('editarEquipo.finGarantiaAyuda')}
          error={errors.finGarantia?.message}
        >
          <Input
            id="editar-equipo-garantia"
            type="date"
            {...formulario.register('finGarantia', { onChange: () => setAvisoSinCambios('') })}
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
