/**
 * Capas, de izquierda a derecha: app (rutas y shell) → features → entities → base compartida.
 * Una capa solo importa de las que están a su derecha; las funcionalidades no se importan entre sí y las rutas
 * entran a cada funcionalidad por su carpeta pages/.
 */
const BASE = '^src/(components|hooks|stores|config|lib|utils|types)'

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'base-no-importa-dominio-ni-pantallas',
      comment: 'La base es genérica: solo puede usar tipos del dominio, nunca su lógica ni sus hooks.',
      severity: 'error',
      from: { path: BASE },
      to: { path: '^src/(entities|features|app|testing)', dependencyTypesNot: ['type-only'] },
    },
    {
      name: 'entities-no-importa-features-ni-app',
      severity: 'error',
      from: { path: '^src/entities' },
      to: { path: '^src/(features|app|testing)' },
    },
    {
      name: 'features-no-importa-app-ni-testing',
      severity: 'error',
      from: { path: '^src/features', pathNot: '\\.(test|stories)\\.[tj]sx?$' },
      to: { path: '^src/(app|testing)' },
    },
    {
      name: 'features-no-se-importan-entre-si',
      comment: 'Lo que dos funcionalidades comparten sube a components/ o utils/; la app las compone.',
      severity: 'error',
      from: { path: '^src/features/([^/]+)/' },
      to: { path: '^src/features/', pathNot: '^src/features/$1/' },
    },
    {
      name: 'rutas-solo-importan-paginas',
      severity: 'error',
      from: { path: '^src/app/routes' },
      to: { path: '^src/features/', pathNot: '^src/features/[^/]+/pages/' },
    },
    {
      name: 'solo-el-adaptador-importa-axios',
      severity: 'error',
      from: { path: '^src', pathNot: '^src/lib/api/http/axios-transport\\.ts$' },
      to: { path: 'node_modules/axios/' },
    },
    { name: 'sin-ciclos', severity: 'error', from: {}, to: { circular: true } },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.app.json' },
    enhancedResolveOptions: { exportsFields: ['exports'], conditionNames: ['import', 'default'] },
    exclude: { path: ['routeTree\\.gen\\.ts$'] },
  },
}
