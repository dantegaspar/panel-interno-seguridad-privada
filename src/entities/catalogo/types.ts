import { z } from 'zod'

import { i18n } from '@/lib/i18n'
import { REGEXP_CODIGO_AUTENTICADOR } from '@/components/patterns/campo-codigo-autenticador'

const PRECIO_MAXIMO_CENTAVOS = 2_147_483_647
const REGEXP_PRECIO_PESOS = /^\d+(?:\.\d{1,2})?$/
const REGEXP_ENTERO = /^\d+$/

/** Convierte un monto en pesos (`"4850.50"`) a centavos enteros; devuelve `null` si no es válido. */
export function pesosACentavos(valor: string): number | null {
  const limpio = valor.trim()
  if (!REGEXP_PRECIO_PESOS.test(limpio)) return null
  const centavos = Math.round(Number(limpio) * 100)
  if (!Number.isSafeInteger(centavos) || centavos < 1 || centavos > PRECIO_MAXIMO_CENTAVOS) return null
  return centavos
}

/** Convierte centavos enteros a texto editable en pesos (`485000` → `"4850"`, `485050` → `"4850.50"`). */
export function centavosAPesosTexto(centavos: number): string {
  return centavos % 100 === 0 ? String(centavos / 100) : (centavos / 100).toFixed(2)
}

export const esquemaVigenciaPrecio = z.object({
  precioEnCentavos: z.number().int(),
  vigenteDesde: z.string(),
  vigenteHasta: z.string().nullable(),
})
export type VigenciaPrecio = z.infer<typeof esquemaVigenciaPrecio>

export const esquemaPlanCatalogo = z.object({
  id: z.string(),
  nombre: z.string(),
  minimoFraccionamientos: z.number().int(),
  maximoFraccionamientos: z.number().int().nullable(),
  incluyeGuardias: z.boolean(),
  precioVigente: esquemaVigenciaPrecio,
})
export type PlanCatalogo = z.infer<typeof esquemaPlanCatalogo>

export const esquemaListaPlanes = z.array(esquemaPlanCatalogo)

export const esquemaPaqueteCatalogo = z.object({
  id: z.string(),
  nombre: z.string(),
  precioVigente: esquemaVigenciaPrecio,
})
export type PaqueteCatalogo = z.infer<typeof esquemaPaqueteCatalogo>

export const esquemaListaPaquetes = z.array(esquemaPaqueteCatalogo)

function enteroEnRango(valor: string, minimo: number, maximo: number): boolean {
  const limpio = valor.trim()
  if (!REGEXP_ENTERO.test(limpio)) return false
  const numero = Number(limpio)
  return Number.isInteger(numero) && numero >= minimo && numero <= maximo
}

export const esquemaAltaPlan = z
  .object({
    nombre: z
      .string()
      .trim()
      .min(1, { error: () => i18n.t('cobranza:validacion.nombreRequerido') })
      .max(100),
    minimoFraccionamientos: z.string().refine((valor) => enteroEnRango(valor, 1, 1000), {
      error: () => i18n.t('cobranza:validacion.minimoFraccionamientos'),
    }),
    maximoFraccionamientos: z
      .string()
      .refine((valor) => valor.trim() === '' || enteroEnRango(valor, 1, 1000), {
        error: () => i18n.t('cobranza:validacion.maximoFraccionamientos'),
      }),
    precio: z.string().refine((valor) => pesosACentavos(valor) !== null, {
      error: () => i18n.t('cobranza:validacion.precio'),
    }),
    incluyeGuardias: z.boolean(),
    codigo: z
      .string()
      .regex(REGEXP_CODIGO_AUTENTICADOR, { error: () => i18n.t('cobranza:validacion.codigo') }),
  })
  .refine(
    (datos) =>
      datos.maximoFraccionamientos.trim() === '' ||
      Number(datos.maximoFraccionamientos.trim()) >= Number(datos.minimoFraccionamientos.trim()),
    {
      path: ['maximoFraccionamientos'],
      error: () => i18n.t('cobranza:validacion.maximoMenorQueMinimo'),
    },
  )
export type DatosAltaPlan = z.infer<typeof esquemaAltaPlan>

export const esquemaAltaPaquete = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t('cobranza:validacion.nombreRequerido') })
    .max(100),
  precio: z.string().refine((valor) => pesosACentavos(valor) !== null, {
    error: () => i18n.t('cobranza:validacion.precio'),
  }),
  codigo: z.string().regex(REGEXP_CODIGO_AUTENTICADOR, { error: () => i18n.t('cobranza:validacion.codigo') }),
})
export type DatosAltaPaquete = z.infer<typeof esquemaAltaPaquete>

export const esquemaCambiarPrecio = z.object({
  precio: z.string().refine((valor) => pesosACentavos(valor) !== null, {
    error: () => i18n.t('cobranza:validacion.precio'),
  }),
  codigo: z.string().regex(REGEXP_CODIGO_AUTENTICADOR, { error: () => i18n.t('cobranza:validacion.codigo') }),
})
export type DatosCambiarPrecio = z.infer<typeof esquemaCambiarPrecio>
