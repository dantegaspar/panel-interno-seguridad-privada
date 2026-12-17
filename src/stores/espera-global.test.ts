import { afterEach, describe, expect, it, vi } from 'vitest'

import { useEsperaGlobal, type TextosEspera } from './espera-global'

const TEXTOS: TextosEspera = { procesando: 'Cerrando sesión…', fallo: 'No se pudo cerrar la sesión.' }

/** Una acción que termina cuando la prueba lo decide. */
function accionPendiente() {
  let terminar!: () => void
  let fallar!: () => void
  const promesa = new Promise<void>((resolver, rechazar) => {
    terminar = resolver
    fallar = () => rechazar(new Error('falló'))
  })
  return { accion: vi.fn(() => promesa), terminar, fallar }
}

afterEach(() => {
  useEsperaGlobal.setState({ fase: 'inactiva', textos: null, accion: null, origenFoco: null })
})

describe('la espera global', () => {
  it('está inactiva hasta que se pide una acción', () => {
    expect(useEsperaGlobal.getState().fase).toBe('inactiva')
  })

  it('procesa de inmediato y se retira cuando la acción termina', async () => {
    const { accion, terminar } = accionPendiente()

    const espera = useEsperaGlobal.getState().ejecutar(accion, TEXTOS)

    expect(useEsperaGlobal.getState()).toMatchObject({ fase: 'procesando', textos: TEXTOS })
    terminar()
    await espera
    expect(useEsperaGlobal.getState().fase).toBe('inactiva')
  })

  it('una segunda petición mientras procesa no repite la acción', async () => {
    const { accion, terminar } = accionPendiente()

    const primera = useEsperaGlobal.getState().ejecutar(accion, TEXTOS)
    await useEsperaGlobal.getState().ejecutar(accion, TEXTOS)
    terminar()
    await primera

    expect(accion).toHaveBeenCalledOnce()
  })

  it('si la acción falla, pasa a error y conserva los textos', async () => {
    const { accion, fallar } = accionPendiente()

    const espera = useEsperaGlobal.getState().ejecutar(accion, TEXTOS)
    fallar()
    await espera

    expect(useEsperaGlobal.getState()).toMatchObject({ fase: 'error', textos: TEXTOS })
  })

  it('con el error a la vista, otra acción nueva espera a que la persona decida', async () => {
    const fallida = accionPendiente()
    const espera = useEsperaGlobal.getState().ejecutar(fallida.accion, TEXTOS)
    fallida.fallar()
    await espera
    const otra = vi.fn(() => Promise.resolve())

    await useEsperaGlobal.getState().ejecutar(otra, TEXTOS)

    expect(otra).not.toHaveBeenCalled()
    expect(useEsperaGlobal.getState().fase).toBe('error')
  })

  it('reintentar repite la misma acción y, si ahora sale bien, se retira', async () => {
    const accion = vi.fn<() => Promise<void>>().mockRejectedValueOnce(new Error('falló')).mockResolvedValue()
    await useEsperaGlobal.getState().ejecutar(accion, TEXTOS)

    await useEsperaGlobal.getState().reintentar()

    expect(accion).toHaveBeenCalledTimes(2)
    expect(useEsperaGlobal.getState().fase).toBe('inactiva')
  })

  it('reintentar sin un error pendiente no hace nada', async () => {
    await useEsperaGlobal.getState().reintentar()

    expect(useEsperaGlobal.getState().fase).toBe('inactiva')
  })

  it('una acción que falla después de cancelarse no vuelve a abrir la capa', async () => {
    const { accion, fallar } = accionPendiente()
    const espera = useEsperaGlobal.getState().ejecutar(accion, TEXTOS)

    useEsperaGlobal.getState().cancelar()
    fallar()
    await espera

    expect(useEsperaGlobal.getState().fase).toBe('inactiva')
  })

  it('cancelar deja el panel como estaba y permite una acción nueva', async () => {
    await useEsperaGlobal.getState().ejecutar(() => Promise.reject(new Error('falló')), TEXTOS)

    useEsperaGlobal.getState().cancelar()
    const otra = vi.fn(() => Promise.resolve())
    await useEsperaGlobal.getState().ejecutar(otra, TEXTOS)

    expect(otra).toHaveBeenCalledOnce()
  })
})
