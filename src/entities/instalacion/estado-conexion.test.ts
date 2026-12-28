import { describe, expect, it } from 'vitest'

import { estadoConexionControlador } from './estado-conexion'

describe('estadoConexionControlador', () => {
  it('sin certificado confirmado queda pendiente', () => {
    expect(estadoConexionControlador({ tieneCertificado: false })).toEqual({
      tipo: 'certificado-pendiente',
    })
  })

  it('con certificado pero sin dato de latido no afirma que esté conectado', () => {
    expect(estadoConexionControlador({ tieneCertificado: true })).toEqual({
      tipo: 'conexion-sin-verificar',
    })
  })

  it('con certificado y sin ningún latido: sin conexión aún', () => {
    expect(
      estadoConexionControlador({ tieneCertificado: true, estaEnLinea: false, ultimoLatidoEn: null }),
    ).toEqual({ tipo: 'sin-conexion-aun' })
  })

  it('en línea: conectado', () => {
    expect(
      estadoConexionControlador({
        tieneCertificado: true,
        estaEnLinea: true,
        ultimoLatidoEn: '2026-12-27T20:00:00Z',
      }),
    ).toEqual({ tipo: 'conectado' })
  })

  it('fuera de línea con latido previo: desconectado desde ese latido', () => {
    expect(
      estadoConexionControlador({
        tieneCertificado: true,
        estaEnLinea: false,
        ultimoLatidoEn: '2026-12-27T18:30:00Z',
      }),
    ).toEqual({ tipo: 'desconectado', desde: '2026-12-27T18:30:00Z' })
  })
})
