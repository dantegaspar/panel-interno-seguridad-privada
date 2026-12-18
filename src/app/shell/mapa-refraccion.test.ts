import { describe, expect, it } from 'vitest'

import { mapaRefraccion, perfilCorrimiento } from './mapa-refraccion'

const OPCIONES = { ancho: 80, alto: 40, radio: 12, bisel: 10, grosor: 30 }

function pixel(datos: Uint8ClampedArray, x: number, y: number) {
  const i = (y * OPCIONES.ancho + x) * 4
  return [datos[i]!, datos[i + 1]!]
}

describe('mapa de refracción del vidrio líquido', () => {
  it('el canto dobla la luz y la parte plana no', () => {
    const perfil = perfilCorrimiento(10, 30)
    expect(Math.max(...perfil)).toBeGreaterThan(0)
    expect(perfil.at(-1)).toBeCloseTo(0, 3)
  })

  it('el centro no se corre', () => {
    const { datos } = mapaRefraccion(OPCIONES)
    expect(pixel(datos, 40, 20)).toEqual([128, 128])
  })

  it('en el bisel lo de atrás viene de más adentro', () => {
    const { datos, escala } = mapaRefraccion(OPCIONES)
    expect(escala).toBeGreaterThan(0)
    // Orilla izquierda: corre hacia la derecha (rojo > 128); orilla de arriba: hacia abajo (verde > 128).
    expect(pixel(datos, 3, 20)[0]).toBeGreaterThan(128)
    expect(pixel(datos, 40, 3)[1]).toBeGreaterThan(128)
    // Orilla derecha y de abajo: al revés.
    expect(pixel(datos, 76, 20)[0]).toBeLessThan(128)
    expect(pixel(datos, 40, 36)[1]).toBeLessThan(128)
  })
})
