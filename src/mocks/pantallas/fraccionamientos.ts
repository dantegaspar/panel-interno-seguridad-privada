export type EstadoEquipoCaseta = 'en-linea' | 'sin-latido' | 'sin-instalar'

export interface FraccionamientoMaqueta {
  id: string
  nombre: string
  cliente: string
  municipio: string
  administradores: number
  casetas: number
  equipo: EstadoEquipoCaseta
  guardiasHoy: number
  guardiasProgramados: number
  suspendido: boolean
}

export const FRACCIONAMIENTOS: readonly FraccionamientoMaqueta[] = [
  {
    id: 'fra-01',
    nombre: 'Bosques del Valle I',
    cliente: 'Administradora Bosques del Valle',
    municipio: 'San Pedro Garza García, N.L.',
    administradores: 2,
    casetas: 2,
    equipo: 'en-linea',
    guardiasHoy: 4,
    guardiasProgramados: 4,
    suspendido: false,
  },
  {
    id: 'fra-02',
    nombre: 'Bosques del Valle II',
    cliente: 'Administradora Bosques del Valle',
    municipio: 'San Pedro Garza García, N.L.',
    administradores: 1,
    casetas: 1,
    equipo: 'sin-latido',
    guardiasHoy: 1,
    guardiasProgramados: 2,
    suspendido: false,
  },
  {
    id: 'fra-03',
    nombre: 'Lomas de San Ángel',
    cliente: 'Junta Vecinal Lomas de San Ángel',
    municipio: 'Monterrey, N.L.',
    administradores: 3,
    casetas: 1,
    equipo: 'en-linea',
    guardiasHoy: 2,
    guardiasProgramados: 2,
    suspendido: false,
  },
  {
    id: 'fra-04',
    nombre: 'Altavista Residencial',
    cliente: 'Gestión Residencial Altavista',
    municipio: 'Guadalupe, N.L.',
    administradores: 1,
    casetas: 1,
    equipo: 'en-linea',
    guardiasHoy: 2,
    guardiasProgramados: 2,
    suspendido: true,
  },
  {
    id: 'fra-05',
    nombre: 'Hacienda Los Olivos',
    cliente: 'Comunidad Hacienda Los Olivos',
    municipio: 'Santiago, N.L.',
    administradores: 1,
    casetas: 1,
    equipo: 'sin-instalar',
    guardiasHoy: 0,
    guardiasProgramados: 0,
    suspendido: false,
  },
  {
    id: 'fra-06',
    nombre: 'Cumbres Elite',
    cliente: 'Grupo Administrador Cumbres',
    municipio: 'Monterrey, N.L.',
    administradores: 4,
    casetas: 3,
    equipo: 'en-linea',
    guardiasHoy: 6,
    guardiasProgramados: 6,
    suspendido: false,
  },
]
