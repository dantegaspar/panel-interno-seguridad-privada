import { KeyRound, Mail, type LucideIcon } from 'lucide-react'
import { useState } from 'react'

import { useTranslation } from '@/lib/i18n'
import { CLIENTES } from '@/mocks/pantallas/clientes'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Confirmacion, useAvisoMaqueta } from '@/components/patterns/interacciones-maqueta'

type Accion = 'dobleFactor' | 'enlace'

const ICONO: Record<Accion, LucideIcon> = { dobleFactor: KeyRound, enlace: Mail }
const ACCIONES = Object.keys(ICONO) as Accion[]

/** Administradores de prueba: la persona de contacto de cada cliente activo. */
const ADMINISTRADORES = CLIENTES.filter((cliente) => cliente.estado !== 'baja').map((cliente) => ({
  id: cliente.id,
  nombre: cliente.contacto,
  cliente: cliente.razonSocial,
}))

/** Cada acción abre un menú para elegir al administrador y luego pide el motivo, que queda en la bitácora. */
export function AccionesAdministrador() {
  const { t } = useTranslation('soporte')
  const avisar = useAvisoMaqueta()
  const [pendiente, setPendiente] = useState<{ accion: Accion; nombre: string } | null>(null)

  function confirmar() {
    if (!pendiente) return
    const { accion, nombre } = pendiente
    avisar(
      accion === 'dobleFactor'
        ? t('confirmar.dobleFactorHecho', { nombre })
        : t('confirmar.enlaceHecho', { nombre }),
    )
  }

  return (
    <div className="flex flex-wrap gap-2">
      {ACCIONES.map((accion) => {
        const Icono = ICONO[accion]
        return (
          <DropdownMenu key={accion} modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="secondary">
                <Icono aria-hidden />
                {t(`administrador.${accion}`)}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-72">
              {ADMINISTRADORES.map((administrador) => (
                <DropdownMenuItem
                  key={administrador.id}
                  onSelect={() => setPendiente({ accion, nombre: administrador.nombre })}
                  className="flex-col items-start gap-0"
                >
                  <span>{administrador.nombre}</span>
                  <span className="text-xs text-texto-tenue">{administrador.cliente}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )
      })}
      <Confirmacion
        abierto={pendiente !== null}
        alCambiar={(abierto) => !abierto && setPendiente(null)}
        titulo={pendiente ? t(`confirmar.${pendiente.accion}Titulo`, { nombre: pendiente.nombre }) : ''}
        descripcion={
          pendiente ? (
            <>
              <span>{t(`confirmar.${pendiente.accion}QueHace`)}</span>
              <span>{t('confirmar.bitacora')}</span>
            </>
          ) : null
        }
        textoAccion={pendiente ? t(`confirmar.${pendiente.accion}Accion`) : ''}
        tono={pendiente?.accion === 'dobleFactor' ? 'peligro' : 'normal'}
        pideMotivo
        alConfirmar={confirmar}
      />
    </div>
  )
}
