import { describe, expect, it } from 'vitest'
import { z } from 'zod'

// El idioma y los textos de Zod los configura `initI18n`, que las pruebas llaman al arrancar.

/** El texto que sale al rechazar `valor`. */
const mensaje = (esquema: z.ZodType, valor: unknown) => esquema.safeParse(valor).error?.issues[0]?.message

describe('los límites sin texto propio', () => {
  it('un máximo de texto, con uno y con varios', () => {
    expect(mensaje(z.string().max(1), 'ab')).toBe('Escriba como máximo 1 carácter.')
    expect(mensaje(z.string().max(100), 'a'.repeat(101))).toBe('Escriba como máximo 100 caracteres.')
  })

  it('un mínimo de texto, con uno y con varios', () => {
    expect(mensaje(z.string().min(1), '')).toBe('Escriba al menos 1 carácter.')
    expect(mensaje(z.string().min(2), 'a')).toBe('Escriba al menos 2 caracteres.')
  })

  it('un máximo de número, con las cifras como las escribe el panel', () => {
    expect(mensaje(z.number().int().min(1).max(16), 17)).toBe('El número debe ser 16 o menor.')
    expect(mensaje(z.number().max(10000), 10001)).toBe('El número debe ser 10,000 o menor.')
  })

  it('un entero que no cabe, sin tope propio', () => {
    expect(mensaje(z.number().int(), 1e20)).toBe('El número debe ser 9,007,199,254,740,991 o menor.')
  })

  it('un mínimo de número', () => {
    expect(mensaje(z.number().int().min(200).max(5000), 1)).toBe('El número debe ser 200 o mayor.')
  })

  it('un mensaje propio del esquema gana', () => {
    expect(mensaje(z.string().max(1, 'Use una sola letra.'), 'ab')).toBe('Use una sola letra.')
    expect(mensaje(z.number({ error: 'Indique el puerto.' }), Number.NaN)).toBe('Indique el puerto.')
    expect(mensaje(z.number().int({ error: 'Indique el puerto.' }), 2.5)).toBe('Indique el puerto.')
  })

  it.each([
    ['un límite estricto', z.number().positive(), 0],
    ['el de una lista', z.array(z.string()).min(1), []],
  ])('%s sigue con el idioma de Zod', (_caso, esquema, valor) => {
    expect(mensaje(esquema, valor)).toMatch(/^Demasiado pequeño/)
  })
})

describe('un número mal escrito', () => {
  // `.int()` al final, como en los esquemas del panel: así, fuera del rango, primero sale el límite.
  const entero = z.number().min(1).max(16).int()

  it.each([
    ['vacío', Number.NaN],
    ['que no es número', 'abc'],
  ])('%s pide un número', (_caso, valor) => {
    expect(mensaje(entero, valor)).toBe('Escriba un número.')
  })

  it('con decimales pide un número entero', () => {
    expect(mensaje(entero, 2.5)).toBe('Escriba un número entero.')
  })

  it('con decimales y fuera del rango, dice primero su límite', () => {
    expect(mensaje(entero, 16.5)).toBe('El número debe ser 16 o menor.')
  })
})

it('un texto que recibe un número sigue con el idioma de Zod', () => {
  expect(mensaje(z.string(), 5)).toMatch(/^Entrada inválida: se esperaba texto/)
})
