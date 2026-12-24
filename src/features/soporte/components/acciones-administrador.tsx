import { useId, useState, type ReactNode } from 'react'

import { useFichaFraccionamiento } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import type {
  AdministradorFraccionamiento,
  FraccionamientoResumen,
} from '@/entities/fraccionamiento-empresa/types'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { NativeSelect } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/misc'
import { ChipEstado } from '@/components/patterns/chip-estado'
import { EstadoError, EstadoSinPermiso } from '@/components/patterns/estados'
import { Campo } from '@/components/patterns/formulario'

import { DialogoReenviarEnlace } from './dialogo-reenviar-enlace'
import { DialogoRestablecerDobleFactor } from './dialogo-restablecer-doble-factor'

interface AccionesAdministradorProps {
  fraccionamientos: FraccionamientoResumen[]
  cargandoFraccionamientos: boolean
}

/** Atención a administradores vigentes de un fraccionamiento: doble factor y enlace de contraseña. */
export function AccionesAdministrador({
  fraccionamientos,
  cargandoFraccionamientos,
}: AccionesAdministradorProps) {
  const { t } = useTranslation('soporte')
  const idFraccionamiento = useId()
  const [fraccionamientoId, setFraccionamientoId] = useState('')
  const [administradorId, setAdministradorId] = useState('')
  const [adminDobleFactor, setAdminDobleFactor] = useState<AdministradorFraccionamiento | null>(null)
  const [adminEnlace, setAdminEnlace] = useState<AdministradorFraccionamiento | null>(null)

  const ficha = useFichaFraccionamiento(fraccionamientoId || null)
  const administradores = ficha.data?.administradores ?? []
  const administradorSeleccionado = administradores.find((item) => item.id === administradorId) ?? null

  function cambiarFraccionamiento(nuevoId: string) {
    setFraccionamientoId(nuevoId)
    setAdministradorId('')
    setAdminDobleFactor(null)
    setAdminEnlace(null)
  }

  return (
    <div className="flex flex-col gap-4">
      <Campo id={idFraccionamiento} etiqueta={t('administrador.fraccionamiento')}>
        <NativeSelect
          id={idFraccionamiento}
          value={fraccionamientoId}
          disabled={cargandoFraccionamientos}
          onChange={(evento) => cambiarFraccionamiento(evento.target.value)}
        >
          <option value="">{t('administrador.elegirFraccionamiento')}</option>
          {fraccionamientos.map((item) => (
            <option key={item.id} value={item.id}>
              {item.nombre}
            </option>
          ))}
        </NativeSelect>
      </Campo>

      {fraccionamientoId ? (
        <SelectorAdministrador
          ficha={ficha}
          administradores={administradores}
          administradorId={administradorId}
          alCambiar={setAdministradorId}
        />
      ) : null}

      {administradorSeleccionado ? (
        <PanelAccionesAdministrador
          administrador={administradorSeleccionado}
          alRestablecerDobleFactor={() => setAdminDobleFactor(administradorSeleccionado)}
          alReenviarEnlace={() => setAdminEnlace(administradorSeleccionado)}
        />
      ) : null}

      {fraccionamientoId ? (
        <>
          <DialogoRestablecerDobleFactor
            fraccionamientoId={fraccionamientoId}
            administrador={adminDobleFactor}
            alCerrar={() => setAdminDobleFactor(null)}
          />
          <DialogoReenviarEnlace
            fraccionamientoId={fraccionamientoId}
            administrador={adminEnlace}
            alCerrar={() => setAdminEnlace(null)}
          />
        </>
      ) : null}
    </div>
  )
}

function SelectorAdministrador({
  ficha,
  administradores,
  administradorId,
  alCambiar,
}: {
  ficha: ReturnType<typeof useFichaFraccionamiento>
  administradores: AdministradorFraccionamiento[]
  administradorId: string
  alCambiar: (id: string) => void
}): ReactNode {
  const { t } = useTranslation('soporte')
  const idAdministrador = useId()

  if (ficha.isPending) {
    return (
      <div className="flex flex-col gap-2" aria-busy="true">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-9 w-full" />
      </div>
    )
  }
  if (ficha.isError) {
    if (isPermissionDenied(ficha.error)) return <EstadoSinPermiso />
    return <EstadoError error={ficha.error} esFicha alReintentar={() => void ficha.refetch()} />
  }
  if (administradores.length === 0) {
    return <p className="text-sm text-texto-suave">{t('administrador.sinAdministradores')}</p>
  }

  return (
    <Campo id={idAdministrador} etiqueta={t('administrador.administrador')}>
      <NativeSelect
        id={idAdministrador}
        value={administradorId}
        onChange={(evento) => alCambiar(evento.target.value)}
      >
        <option value="">{t('administrador.elegirAdministrador')}</option>
        {administradores.map((item) => {
          const nombre = item.nombre ?? t('administrador.sinNombre')
          const correo = item.correo ?? t('administrador.sinCorreo')
          return (
            <option key={item.id} value={item.id}>
              {`${nombre} · ${correo}`}
            </option>
          )
        })}
      </NativeSelect>
    </Campo>
  )
}

function PanelAccionesAdministrador({
  administrador,
  alRestablecerDobleFactor,
  alReenviarEnlace,
}: {
  administrador: AdministradorFraccionamiento
  alRestablecerDobleFactor: () => void
  alReenviarEnlace: () => void
}) {
  const { t } = useTranslation('soporte')
  return (
    <div className="flex flex-col gap-3 border-t border-borde pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-col">
          <span className="font-medium text-texto">
            {administrador.nombre ?? t('administrador.sinNombre')}
          </span>
          <span className="truncate text-xs text-texto-suave">
            {administrador.correo ?? t('administrador.sinCorreo')}
          </span>
        </div>
        <ChipEstado tono={administrador.tieneDobleFactor ? 'exito' : 'aviso'}>
          {administrador.tieneDobleFactor
            ? t('administrador.dobleFactorActivo')
            : t('administrador.dobleFactorSinActivar')}
        </ChipEstado>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={alRestablecerDobleFactor}>
          {t('administrador.dobleFactor')}
        </Button>
        <Button variant="secondary" onClick={alReenviarEnlace}>
          {t('administrador.enlace')}
        </Button>
      </div>
    </div>
  )
}
