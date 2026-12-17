import type { recursosEsMX } from './es-MX'

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'comun'
    resources: typeof recursosEsMX
  }
}
