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

  it('junto a un lado recto solo corre en perpendicular a él', () => {
    const { datos } = mapaRefraccion(OPCIONES)
    expect(pixel(datos, 3, 20)[1]).toBe(128)
    expect(pixel(datos, 40, 3)[0]).toBe(128)
  })

  it('con el bisel más ancho que el radio, la esquina gira sin corte en la diagonal', () => {
    const ancho = 120
    const { datos } = mapaRefraccion({ ancho, alto: 120, radio: 8, bisel: 30, grosor: 60 })
    const rojo = (x: number, y: number) => datos[(y * ancho + x) * 4]!
    const verde = (x: number, y: number) => datos[(y * ancho + x) * 4 + 1]!
    // Dos puntos vecinos, uno a cada lado de la diagonal de la esquina de arriba a la izquierda.
    const [rojoA, verdeA] = [rojo(12, 13), verde(12, 13)]
    const [rojoB, verdeB] = [rojo(13, 12), verde(13, 12)]
    // Los dos corren hacia adentro en ambos ejes y casi lo mismo.
    for (const valor of [rojoA, verdeA, rojoB, verdeB]) expect(valor).toBeGreaterThan(128)
    expect(Math.abs(rojoA - rojoB)).toBeLessThan(12)
    expect(Math.abs(verdeA - verdeB)).toBeLessThan(12)
    // Y son simétricos respecto a la diagonal.
    expect(rojoA).toBe(verdeB)
    expect(verdeA).toBe(rojoB)
  })
})
