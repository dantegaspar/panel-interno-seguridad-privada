import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { createMswServer } from '@/lib/testing/msw-server'

import {
  cambiarPrecioPaquete,
  cambiarPrecioPlan,
  darDeAltaPaquete,
  darDeAltaPlan,
  listarPaquetes,
  listarPlanes,
} from './catalogo.api'

const baseUrl = `${window.location.origin}/api/v1`
const server = createMswServer()

describe('catalogo.api', () => {
  it('lista planes y valida máximo nulo', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/planes`, () =>
        HttpResponse.json([
          {
            id: 'plan-1',
            nombre: 'Empresarial',
            minimoFraccionamientos: 6,
            maximoFraccionamientos: null,
            incluyeGuardias: true,
            precioVigente: {
              precioEnCentavos: 360000,
              vigenteDesde: '2026-01-01',
              vigenteHasta: null,
            },
          },
        ]),
      ),
    )

    const planes = await listarPlanes()

    expect(planes).toHaveLength(1)
    expect(planes[0]?.maximoFraccionamientos).toBeNull()
    expect(planes[0]?.precioVigente.precioEnCentavos).toBe(360000)
  })

  it('da de alta un plan convirtiendo pesos a centavos y omitiendo máximo vacío', async () => {
    let cuerpoRecibido: unknown
    server.use(
      http.post(`${baseUrl}/empresa/planes`, async ({ request }) => {
        cuerpoRecibido = await request.json()
        return HttpResponse.json(
          {
            id: 'plan-2',
            nombre: 'Corporativo',
            minimoFraccionamientos: 10,
            maximoFraccionamientos: null,
            incluyeGuardias: true,
            precioVigente: {
              precioEnCentavos: 450050,
              vigenteDesde: '2026-12-23',
              vigenteHasta: null,
            },
          },
          { status: 201 },
        )
      }),
    )

    const plan = await darDeAltaPlan({
      nombre: '  Corporativo  ',
      minimoFraccionamientos: '10',
      maximoFraccionamientos: '',
      precio: '4500.50',
      incluyeGuardias: true,
      codigo: '123456',
    })

    expect(cuerpoRecibido).toEqual({
      codigo: '123456',
      nombre: 'Corporativo',
      minimoFraccionamientos: 10,
      precioEnCentavos: 450050,
      incluyeGuardias: true,
    })
    expect(plan.id).toBe('plan-2')
  })

  it('da de alta un plan enviando máximo cuando se captura', async () => {
    let cuerpoRecibido: unknown
    server.use(
      http.post(`${baseUrl}/empresa/planes`, async ({ request }) => {
        cuerpoRecibido = await request.json()
        return HttpResponse.json(
          {
            id: 'plan-3',
            nombre: 'Pro',
            minimoFraccionamientos: 3,
            maximoFraccionamientos: 5,
            incluyeGuardias: false,
            precioVigente: {
              precioEnCentavos: 1950000,
              vigenteDesde: '2026-12-23',
              vigenteHasta: null,
            },
          },
          { status: 201 },
        )
      }),
    )

    await darDeAltaPlan({
      nombre: 'Pro',
      minimoFraccionamientos: '3',
      maximoFraccionamientos: '5',
      precio: '19500',
      incluyeGuardias: false,
      codigo: '123456',
    })

    expect(cuerpoRecibido).toEqual({
      codigo: '123456',
      nombre: 'Pro',
      minimoFraccionamientos: 3,
      maximoFraccionamientos: 5,
      precioEnCentavos: 1950000,
      incluyeGuardias: false,
    })
  })

  it('cambia el precio de un plan con PATCH', async () => {
    let cuerpoRecibido: unknown
    server.use(
      http.patch(`${baseUrl}/empresa/planes/plan-1`, async ({ request }) => {
        cuerpoRecibido = await request.json()
        return HttpResponse.json({
          id: 'plan-1',
          nombre: 'Empresarial',
          minimoFraccionamientos: 6,
          maximoFraccionamientos: null,
          incluyeGuardias: true,
          precioVigente: {
            precioEnCentavos: 400000,
            vigenteDesde: '2026-12-23',
            vigenteHasta: null,
          },
        })
      }),
    )

    const plan = await cambiarPrecioPlan('plan-1', { precio: '4000', codigo: '654321' })

    expect(cuerpoRecibido).toEqual({ codigo: '654321', precioEnCentavos: 400000 })
    expect(plan.precioVigente.precioEnCentavos).toBe(400000)
  })

  it('lista, da de alta y cambia el precio de un paquete', async () => {
    let cuerpoAlta: unknown
    let cuerpoCambio: unknown
    server.use(
      http.get(`${baseUrl}/empresa/paquetes`, () =>
        HttpResponse.json([
          {
            id: 'paq-1',
            nombre: 'Centinela',
            precioVigente: {
              precioEnCentavos: 120000,
              vigenteDesde: '2026-01-01',
              vigenteHasta: null,
            },
          },
        ]),
      ),
      http.post(`${baseUrl}/empresa/paquetes`, async ({ request }) => {
        cuerpoAlta = await request.json()
        return HttpResponse.json(
          {
            id: 'paq-2',
            nombre: 'Renta de tablets',
            precioVigente: {
              precioEnCentavos: 85000,
              vigenteDesde: '2026-12-23',
              vigenteHasta: null,
            },
          },
          { status: 201 },
        )
      }),
      http.patch(`${baseUrl}/empresa/paquetes/paq-1`, async ({ request }) => {
        cuerpoCambio = await request.json()
        return HttpResponse.json({
          id: 'paq-1',
          nombre: 'Centinela',
          precioVigente: {
            precioEnCentavos: 150000,
            vigenteDesde: '2026-12-23',
            vigenteHasta: null,
          },
        })
      }),
    )

    const paquetes = await listarPaquetes()
    const creado = await darDeAltaPaquete({ nombre: '  Renta de tablets ', precio: '850', codigo: '111222' })
    const actualizado = await cambiarPrecioPaquete('paq-1', { precio: '1500', codigo: '333444' })

    expect(paquetes[0]?.nombre).toBe('Centinela')
    expect(cuerpoAlta).toEqual({ codigo: '111222', nombre: 'Renta de tablets', precioEnCentavos: 85000 })
    expect(creado.id).toBe('paq-2')
    expect(cuerpoCambio).toEqual({ codigo: '333444', precioEnCentavos: 150000 })
    expect(actualizado.precioVigente.precioEnCentavos).toBe(150000)
  })
})
