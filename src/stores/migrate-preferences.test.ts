import { describe, expect, it } from 'vitest'
import { migratePreferences } from './migrate-preferences'

describe('migración de preferencias', () => {
  it('activa ambos sonidos al migrar desde la versión 1, sin importar el valor antiguo', () => {
    expect(migratePreferences({ sonidoAlertas: false, tema: 'oscuro', densidad: 'compacta' }, 1)).toEqual({
      theme: 'dark',
      density: 'compact',
      sidebarCollapsed: false,
      notificationSounds: true,
      interfaceSounds: true,
      masterVolume: 0.7,
    })
  })
  it('descarta datos ajenos, valida tipos y limita volumen', () => {
    expect(migratePreferences({ nombre: 'Personal', masterVolume: 5, interfaceSounds: 'false' })).toEqual({
      theme: 'system',
      density: 'comfortable',
      sidebarCollapsed: false,
      notificationSounds: true,
      interfaceSounds: true,
      masterVolume: 1,
    })
    expect(migratePreferences({ masterVolume: NaN }).masterVolume).toBe(0.7)
    expect(migratePreferences(null).masterVolume).toBe(0.7)
  })
  it('conserva las preferencias de sonido elegidas en las versiones 2 y 3', () => {
    expect(
      migratePreferences({ sonidoNotificaciones: false, sonidoInterfaz: false, volumenGeneral: 0.4 }, 2),
    ).toMatchObject({ notificationSounds: false, interfaceSounds: false, masterVolume: 0.4 })
    expect(
      migratePreferences({ notificationSounds: false, interfaceSounds: false, masterVolume: 0.4 }, 3),
    ).toMatchObject({ notificationSounds: false, interfaceSounds: false, masterVolume: 0.4 })
  })
})
