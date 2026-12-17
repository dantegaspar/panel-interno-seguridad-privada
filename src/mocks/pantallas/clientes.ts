export type TipoCliente = 'administradora' | 'junta'
export type ClavePlan = 'basico' | 'plus' | 'pro' | 'empresarial'
export type EstadoCliente = 'activo' | 'suspendido' | 'baja'

export interface ClienteMaqueta {
  id: string
  razonSocial: string
  rfc: string
  tipo: TipoCliente
  plan: ClavePlan
  fraccionamientos: number
  contacto: string
  estado: EstadoCliente
  saldo: number
}

export const CLIENTES: readonly ClienteMaqueta[] = [
  {
    id: 'cli-01',
    razonSocial: 'Administradora Bosques del Valle, S.A. de C.V.',
    rfc: 'ABV180412K21',
    tipo: 'administradora',
    plan: 'pro',
    fraccionamientos: 4,
    contacto: 'Mariana Treviño',
    estado: 'activo',
    saldo: 0,
  },
  {
    id: 'cli-02',
    razonSocial: 'Junta Vecinal Lomas de San Ángel, A.C.',
    rfc: 'JVL150903QH8',
    tipo: 'junta',
    plan: 'basico',
    fraccionamientos: 1,
    contacto: 'Roberto Salinas',
    estado: 'activo',
    saldo: 4_850,
  },
  {
    id: 'cli-03',
    razonSocial: 'Gestión Residencial Altavista, S.C.',
    rfc: 'GRA200117MN4',
    tipo: 'administradora',
    plan: 'plus',
    fraccionamientos: 2,
    contacto: 'Fernanda Ochoa',
    estado: 'suspendido',
    saldo: 31_200,
  },
  {
    id: 'cli-04',
    razonSocial: 'Comunidad Hacienda Los Olivos, A.C.',
    rfc: 'CHO120625TT1',
    tipo: 'junta',
    plan: 'basico',
    fraccionamientos: 1,
    contacto: 'Luis Arredondo',
    estado: 'activo',
    saldo: 0,
  },
  {
    id: 'cli-05',
    razonSocial: 'Grupo Administrador Cumbres, S.A. de C.V.',
    rfc: 'GAC090311PL7',
    tipo: 'administradora',
    plan: 'empresarial',
    fraccionamientos: 7,
    contacto: 'Sofía Garza',
    estado: 'activo',
    saldo: 12_400,
  },
  {
    id: 'cli-06',
    razonSocial: 'Residencial Valle Dorado, A.C.',
    rfc: 'RVD170808AB3',
    tipo: 'junta',
    plan: 'basico',
    fraccionamientos: 0,
    contacto: 'Jorge Medina',
    estado: 'baja',
    saldo: 0,
  },
]
