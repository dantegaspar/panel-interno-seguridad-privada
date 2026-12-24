import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useReactivarCliente } from '@/entities/cliente/hooks/use-clientes'
import { esquemaReactivarCliente, type Cliente, type DatosReactivarCliente } from '@/entities/cliente/types'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Alert } from '@/components/ui/alert'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosReactivarCliente> = {
  fields: ['codigo'],
}

interface DialogoReactivarClienteProps {
  cliente: Cliente | null
  alCerrar: () => void
}

/** Diálogo para reactivar un cliente dado de baja (solo Dirección). */
export function DialogoReactivarCliente({ cliente, alCerrar }: DialogoReactivarClienteProps) {
  return (
    <Dialog open={cliente !== null} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {cliente ? <FormularioReactivarCliente cliente={cliente} alCerrar={alCerrar} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioReactivarCliente({ cliente, alCerrar }: { cliente: Cliente; alCerrar: () => void }) {
  const { t } = useTranslation('clientes')
  const reactivar = useReactivarCliente(cliente.id)
  const formulario = useForm<DatosReactivarCliente>({
    resolver: zodResolver(esquemaReactivarCliente),
    defaultValues: { codigo: '' },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, reactivar, OPCIONES_ERRORES)

  function enviar(datos: DatosReactivarCliente) {
    if (reactivar.isPending) return
    reactivar.mutate(datos, {
      onSuccess: () => {
        toast.success(t('reactivacion.toastTitulo', { nombre: cliente.razonSocial }))
        alCerrar()
      },
    })
  }

  return (
    <FormularioDialogo
      titulo={t('reactivacion.titulo', { nombre: cliente.razonSocial })}
      aviso={<Alert tone="info">{t('reactivacion.aviso')}</Alert>}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('reactivacion.enviar')}
      cargando={reactivar.isPending}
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
