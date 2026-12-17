import { useNavigate, type LinkProps } from '@tanstack/react-router'
import { Monitor, Moon, PanelLeft, Sun } from 'lucide-react'

import { useSesion } from '@/entities/sesion/hooks/use-sesion'
import { useTranslation } from '@/lib/i18n'
import { useUiPreferences } from '@/stores/preferences'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from '@/components/ui/command'

import { accesosVisibles } from './accesos'
import { useTextoAtajo } from './atajos'
import { navegacionVisible } from './navegacion'

interface BuscadorProps {
  abierto: boolean
  alCambiar: (abierto: boolean) => void
}

/** Ctrl+K: ir a una sección, empezar una acción frecuente o cambiar una preferencia escribiendo. */
export function Buscador({ abierto, alCambiar }: BuscadorProps) {
  const { t } = useTranslation('shell')
  const navigate = useNavigate()

  function ir(a: LinkProps['to']) {
    alCambiar(false)
    void navigate({ to: a })
  }

  return (
    <CommandDialog
      open={abierto}
      onOpenChange={alCambiar}
      titulo={t('barra.buscador.titulo')}
      descripcion={t('barra.buscador.descripcion')}
    >
      <CommandInput placeholder={t('barra.buscador.placeholder')} />
      <CommandList>
        <CommandEmpty>{t('barra.buscador.sinResultados')}</CommandEmpty>
        <GrupoSecciones alElegir={ir} />
        <GrupoAcciones alElegir={ir} />
        <CommandSeparator />
        <GrupoPreferencias alTerminar={() => alCambiar(false)} />
      </CommandList>
    </CommandDialog>
  )
}

function usePapeles() {
  const { data: sesion } = useSesion()
  return sesion?.personal.papeles ?? []
}

function GrupoSecciones({ alElegir }: { alElegir: (a: LinkProps['to']) => void }) {
  const { t } = useTranslation(['shell', 'navegacion'])
  const papeles = usePapeles()
  return (
    <CommandGroup heading={t('barra.buscador.irA')}>
      {navegacionVisible(papeles).map(({ seccion, a, icono: Icono }) => (
        <CommandItem key={seccion} onSelect={() => alElegir(a)}>
          <Icono aria-hidden />
          {t(`navegacion:secciones.${seccion}`)}
        </CommandItem>
      ))}
    </CommandGroup>
  )
}

function GrupoAcciones({ alElegir }: { alElegir: (a: LinkProps['to']) => void }) {
  const { t } = useTranslation('shell')
  const papeles = usePapeles()
  const accesos = accesosVisibles(papeles).flatMap(([, lista]) => lista)
  if (accesos.length === 0) return null
  return (
    <CommandGroup heading={t('barra.buscador.acciones')}>
      {accesos.map(({ clave, a, icono: Icono }) => (
        <CommandItem key={clave} value={t(`barra.accesos.${clave}.titulo`)} onSelect={() => alElegir(a)}>
          <Icono aria-hidden />
          {t(`barra.accesos.${clave}.titulo`)}
        </CommandItem>
      ))}
    </CommandGroup>
  )
}

function GrupoPreferencias({ alTerminar }: { alTerminar: () => void }) {
  const { t } = useTranslation('shell')
  const setTema = useUiPreferences((estado) => estado.setTheme)
  const alternarMenu = useUiPreferences((estado) => estado.toggleSidebar)
  const atajoMenu = useTextoAtajo('b')

  function hacer(accion: () => void) {
    accion()
    alTerminar()
  }

  return (
    <CommandGroup heading={t('barra.buscador.preferencias')}>
      <CommandItem onSelect={() => hacer(() => setTema('light'))}>
        <Sun aria-hidden />
        {t('barra.tema.usarClaro')}
      </CommandItem>
      <CommandItem onSelect={() => hacer(() => setTema('dark'))}>
        <Moon aria-hidden />
        {t('barra.tema.usarOscuro')}
      </CommandItem>
      <CommandItem onSelect={() => hacer(() => setTema('system'))}>
        <Monitor aria-hidden />
        {t('barra.tema.usarSistema')}
      </CommandItem>
      <CommandItem onSelect={() => hacer(alternarMenu)}>
        <PanelLeft aria-hidden />
        {t('barra.plegarOExpandir')}
        <CommandShortcut>{atajoMenu}</CommandShortcut>
      </CommandItem>
    </CommandGroup>
  )
}
