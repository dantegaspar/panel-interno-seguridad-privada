export const PREFERENCES_VERSION = 3

export interface StoredPreferences {
  theme: 'light' | 'dark' | 'system'
  density: 'comfortable' | 'compact'
  sidebarCollapsed: boolean
  notificationSounds: boolean
  interfaceSounds: boolean
  masterVolume: number
}

/**
 * Valida solo preferencias de interfaz y descarta campos ajenos. La versión 1 guardaba el sonido apagado
 * por defecto (y el antiguo `sonidoAlertas`); desde la versión 2 empieza encendido, y la versión 3 adopta
 * claves en inglés conservando las preferencias ya guardadas en la versión 2.
 */
export function migratePreferences(value: unknown, version: number = PREFERENCES_VERSION): StoredPreferences {
  const stored = value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
  const keepSoundChoice = version >= 2
  return {
    theme: parseTheme(stored.theme ?? stored.tema),
    density: parseDensity(stored.density ?? stored.densidad),
    sidebarCollapsed: (stored.sidebarCollapsed ?? stored.barraLateralColapsada) === true,
    notificationSounds: keepSoundChoice
      ? parseBoolean(stored.notificationSounds ?? stored.sonidoNotificaciones, true)
      : true,
    interfaceSounds: keepSoundChoice
      ? parseBoolean(stored.interfaceSounds ?? stored.sonidoInterfaz, true)
      : true,
    masterVolume: clampVolume(stored.masterVolume ?? stored.volumenGeneral),
  }
}

function parseTheme(value: unknown): StoredPreferences['theme'] {
  if (value === 'light' || value === 'claro') return 'light'
  if (value === 'dark' || value === 'oscuro') return 'dark'
  return 'system'
}

function parseDensity(value: unknown): StoredPreferences['density'] {
  if (value === 'compact' || value === 'compacta') return 'compact'
  return 'comfortable'
}

function parseBoolean(value: unknown, fallback: boolean) {
  return typeof value === 'boolean' ? value : fallback
}

export function clampVolume(value: unknown) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0.7
  return Math.min(1, Math.max(0, value))
}
