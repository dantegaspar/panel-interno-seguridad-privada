import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import {
  clampVolume,
  migratePreferences,
  PREFERENCES_VERSION,
  type StoredPreferences,
} from './migrate-preferences'

/**
 * Preferencias de interfaz del usuario. Es lo único que vive en el navegador:
 * nunca datos personales ni tokens.
 */
type Theme = StoredPreferences['theme']
type Density = StoredPreferences['density']

interface UiPreferences extends StoredPreferences {
  setTheme: (theme: Theme) => void
  setDensity: (density: Density) => void
  toggleSidebar: () => void
  setNotificationSounds: (enabled: boolean) => void
  setInterfaceSounds: (enabled: boolean) => void
  setMasterVolume: (volume: number) => void
}

export const useUiPreferences = create<UiPreferences>()(
  persist(
    (set) => ({
      theme: 'system',
      density: 'comfortable',
      sidebarCollapsed: false,
      notificationSounds: true,
      interfaceSounds: true,
      masterVolume: 0.7,
      setTheme: (theme) => set({ theme }),
      setDensity: (density) => set({ density }),
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setNotificationSounds: (notificationSounds) => set({ notificationSounds }),
      setInterfaceSounds: (interfaceSounds) => set({ interfaceSounds }),
      setMasterVolume: (volume) => set({ masterVolume: clampVolume(volume) }),
    }),
    {
      name: 'panel-admin.preferencias',
      version: PREFERENCES_VERSION,
      migrate: (value, version) => migratePreferences(value, version),
      merge: (stored, current) => ({ ...current, ...migratePreferences(stored) }),
      partialize: ({
        theme,
        density,
        sidebarCollapsed,
        notificationSounds,
        interfaceSounds,
        masterVolume,
      }) => ({
        theme,
        density,
        sidebarCollapsed,
        notificationSounds,
        interfaceSounds,
        masterVolume,
      }),
    },
  ),
)

/**
 * Pone el tema en la página. Con `animate`, si el tema de verdad cambia, el claro y el oscuro se funden (View
 * Transitions, duración en `app/styles.css`) en lugar de saltar de golpe a otro brillo. Al cargar no se anima.
 */
export function applyTheme(theme: Theme, { animate = false }: { animate?: boolean } = {}) {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  const isDark = theme === 'dark' || (theme === 'system' && prefersDark)
  const apply = () => {
    document.documentElement.classList.toggle('dark', isDark)
    // La barra del navegador toma el color del fondo (tokens --fondo de app/styles.css).
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', isDark ? '#0b0d10' : '#f2f3f5')
  }
  const changes = document.documentElement.classList.contains('dark') !== isDark
  if (animate && changes && 'startViewTransition' in document) {
    document.startViewTransition(apply)
    return
  }
  apply()
}
