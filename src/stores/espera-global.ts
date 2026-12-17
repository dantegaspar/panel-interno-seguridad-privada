import { create } from 'zustand'

/** Lo que la capa dice, ya en el idioma de la pantalla: quien pide la espera conoce la acción. */
export interface TextosEspera {
  /** Mientras la acción se procesa, por ejemplo «Cerrando sesión…». */
  procesando: string
  /** Si la acción falla: qué pasó y qué hacer. */
  fallo: string
}

type Accion = () => Promise<void>

interface EsperaGlobal {
  fase: 'inactiva' | 'procesando' | 'error'
  /** Se conservan al terminar: la capa los sigue mostrando mientras se desvanece. */
  textos: TextosEspera | null
  accion: Accion | null
  /** A dónde vuelve el foco si se cancela: el elemento que pidió la acción, que a veces ya no existe. */
  origenFoco: HTMLElement | null
  /**
   * Corre una acción que afecta a todo el panel (salir, cambiar de fraccionamiento…) detrás de la capa de espera.
   * Si ya hay una en curso o esperando respuesta del usuario, se ignora: una sola petición a la vez.
   */
  ejecutar: (accion: Accion, textos: TextosEspera, origenFoco?: HTMLElement | null) => Promise<void>
  /** Repite la acción que falló. */
  reintentar: () => Promise<void>
  /** Deja el panel como estaba. */
  cancelar: () => void
}

/**
 * Estado de la capa de espera global (`GlobalBusyOverlay`). Solo guarda qué se está esperando; el componente
 * únicamente lo pinta y las acciones de negocio siguen en sus hooks. No se persiste.
 */
export const useEsperaGlobal = create<EsperaGlobal>()((set, get) => {
  async function correr(accion: Accion) {
    try {
      await accion()
    } catch {
      // Si mientras tanto se canceló, el fallo ya no le importa a nadie.
      if (get().accion === accion) set({ fase: 'error' })
      return
    }
    if (get().accion === accion) set({ fase: 'inactiva', accion: null })
  }

  return {
    fase: 'inactiva',
    textos: null,
    accion: null,
    origenFoco: null,
    ejecutar: async (accion, textos, origenFoco = null) => {
      if (get().fase !== 'inactiva') return
      set({ fase: 'procesando', textos, accion, origenFoco })
      await correr(accion)
    },
    reintentar: async () => {
      const { fase, accion } = get()
      if (fase !== 'error' || !accion) return
      set({ fase: 'procesando' })
      await correr(accion)
    },
    cancelar: () => set({ fase: 'inactiva', accion: null }),
  }
})
