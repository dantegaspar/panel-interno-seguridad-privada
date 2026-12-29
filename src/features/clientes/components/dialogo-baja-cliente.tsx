import { zodResolver } from '@hookform/resolvers/zod'
import { useState, type ReactNode } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useDarDeBajaCliente } from '@/entities/cliente/hooks/use-clientes'
import {
  esquemaBajaCliente,
  MOTIVOS_BAJA_CLIENTE,
  type Cliente,
  type DatosBajaCliente,
} from '@/entities/cliente/types'
import { useEquipoPorRecuperarDelCliente } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import type { EquipoPorRecuperar } from '@/entities/fraccionamiento-empresa/types'
import { ApiError } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { EstadoCargandoDetalle, EstadoError } from '@/components/patterns/estados'
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosBajaCliente> = {
  fields: ['motivo', 'codigo'],
}

interface DialogoBajaClienteProps {
  cliente: Cliente | null
  alCerrar: () => void
}

/**
 * Diálogo para dar de baja a un cliente (solo Dirección): explica que termina contratos y da de baja
 * fraccionamientos, atiende `baja-cliente-sin-terminar` y al terminar muestra el equipo por recuperar.
 */
export function DialogoBajaCliente({ cliente, alCerrar }: DialogoBajaClienteProps) {
  return (
    <Dialog open={cliente !== null} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {cliente ? <ContenidoBajaCliente cliente={cliente} alCerrar={alCerrar} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function ContenidoBajaCliente({ cliente, alCerrar }: { cliente: Cliente; alCerrar: () => void }) {
  const { t } = useTranslation(['clientes', 'comun'])
  const baja = useDarDeBajaCliente(cliente.id)
  const [estaCompletada, setEstaCompletada] = useState(false)

  const formulario = useForm<DatosBajaCliente>({
    resolver: zodResolver(esquemaBajaCliente),
    defaultValues: { motivo: MOTIVOS_BAJA_CLIENTE[0], codigo: '' },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, baja, OPCIONES_ERRORES)
  const sinTerminar = baja.error instanceof ApiError && baja.error.slug === 'baja-cliente-sin-terminar'

  if (estaCompletada) return <BajaCompletada cliente={cliente} alCerrar={alCerrar} />

  function enviar(datos: DatosBajaCliente) {
    if (baja.isPending) return
    baja.mutate(datos, {
      onSuccess: () => {
        toast.success(t('baja.toastTitulo', { nombre: cliente.razonSocial }))
        setEstaCompletada(true)
      },
    })
  }

  return (
    <FormularioDialogo
      titulo={t('baja.titulo', { nombre: cliente.razonSocial })}
      aviso={
        sinTerminar ? (
          <Alert tone="danger">{t('baja.avisoSinTerminar')}</Alert>
        ) : (
          <Alert tone="alert">{t('baja.aviso')}</Alert>
        )
      }
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={sinTerminar ? t('baja.repetir') : t('baja.enviar')}
      varianteEnviar="peligro"
      cargando={baja.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <Controller
        control={formulario.control}
        name="motivo"
        render={({ field }) => (
          <Campo
            id="baja-cliente-motivo"
            etiqueta={t('baja.motivo')}
            error={errors.motivo?.message}
            requerido
          >
            <Select name={field.name} value={field.value} onValueChange={field.onChange}>
              <SelectTrigger id="baja-cliente-motivo" ref={field.ref} onBlur={field.onBlur}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MOTIVOS_BAJA_CLIENTE.map((motivo) => (
                  <SelectItem key={motivo} value={motivo}>
                    {t(`baja.motivos.${motivo}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
        )}
      />

      <CampoCodigoAutenticador
        registro={formulario.register('codigo')}
        error={errors.codigo?.message}
        etiqueta={t('codigo.etiqueta')}
        ayuda={t('codigo.ayuda')}
      />
    </FormularioDialogo>
  )
}

/** Confirma la baja y muestra el equipo por recuperar, que se pide al API en ese momento. */
function BajaCompletada({ cliente, alCerrar }: { cliente: Cliente; alCerrar: () => void }) {
  const { t } = useTranslation(['clientes', 'comun'])
  const consulta = useEquipoPorRecuperarDelCliente(cliente.id)

  function renderEquipo(): ReactNode {
    if (consulta.isPending) return <EstadoCargandoDetalle />
    if (consulta.isError) {
      return (
        <div className="flex flex-col gap-4">
          <Alert tone="alert">{t('baja.equipoSinLeer')}</Alert>
          <EstadoError error={consulta.error} alReintentar={() => void consulta.refetch()} />
        </div>
      )
    }
    if (consulta.data.length === 0) return <Alert tone="info">{t('baja.sinEquipo')}</Alert>
    return <TablaEquipoPorRecuperar equipos={consulta.data} />
  }

  return (
    <div className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle className="pr-8 leading-snug">
          {t('baja.completadaTitulo', { nombre: cliente.razonSocial })}
        </DialogTitle>
      </DialogHeader>
      {renderEquipo()}
      <DialogFooter>
        <Button type="button" onClick={alCerrar}>
          {t('comun:acciones.cerrar')}
        </Button>
      </DialogFooter>
    </div>
  )
}

function TablaEquipoPorRecuperar({ equipos }: { equipos: readonly EquipoPorRecuperar[] }) {
  const { t } = useTranslation(['clientes', 'fraccionamientos'])
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">{t('baja.equipoTitulo')}</h3>
      <div className="overflow-x-auto rounded-lg border border-borde">
        <Table className="text-tabla">
          <TableHeader>
            <TableRow>
              <TableHead>{t('baja.equipoColumnaTipo')}</TableHead>
              <TableHead>{t('baja.equipoColumnaSerie')}</TableHead>
              <TableHead>{t('baja.equipoColumnaFraccionamiento')}</TableHead>
              <TableHead>{t('baja.equipoColumnaModalidad')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {equipos.map((equipo) => (
              <TableRow key={equipo.id}>
                <TableCell>{t(`fraccionamientos:equipos.tipo.${equipo.tipo}`)}</TableCell>
                <TableCell className="cifras font-medium">{equipo.numeroSerie}</TableCell>
                <TableCell>{equipo.fraccionamiento}</TableCell>
                <TableCell>
                  {equipo.modalidad
                    ? t(`fraccionamientos:equipos.modalidad.${equipo.modalidad}`)
                    : t('fraccionamientos:equipos.sinModalidad')}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
