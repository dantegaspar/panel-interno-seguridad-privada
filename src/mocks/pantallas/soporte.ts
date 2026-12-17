export type TipoAtencion = 'doble-factor' | 'enlace-contrasena' | 'consulta-residente' | 'cierre-sesiones'

export interface AtencionMaqueta {
  id: string
  fecha: string
  hora: string
  tipo: TipoAtencion
  fraccionamiento: string
  /** Para administradores, su nombre; para residentes, solo el teléfono enmascarado. */
  persona: string
  motivo: string
}

export const ATENCIONES: readonly AtencionMaqueta[] = [
  {
    id: 'ate-01',
    fecha: '2026-12-17',
    hora: '10:42',
    tipo: 'consulta-residente',
    fraccionamiento: 'Cumbres Elite',
    persona: '••• ••• 4821',
    motivo: 'Cambió de teléfono y no puede entrar',
  },
  {
    id: 'ate-02',
    fecha: '2026-12-17',
    hora: '09:15',
    tipo: 'cierre-sesiones',
    fraccionamiento: 'Cumbres Elite',
    persona: '••• ••• 4821',
    motivo: 'Perdió su teléfono anterior',
  },
  {
    id: 'ate-03',
    fecha: '2026-12-16',
    hora: '17:30',
    tipo: 'doble-factor',
    fraccionamiento: 'Lomas de San Ángel',
    persona: 'Roberto Salinas',
    motivo: 'Cambió de teléfono',
  },
  {
    id: 'ate-04',
    fecha: '2026-12-16',
    hora: '12:08',
    tipo: 'enlace-contrasena',
    fraccionamiento: 'Bosques del Valle II',
    persona: 'Paola Ibarra',
    motivo: 'El enlace anterior venció',
  },
]
