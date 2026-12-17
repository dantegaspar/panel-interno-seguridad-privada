import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import type { Plugin } from 'vite'

/**
 * CSP de producción: el módulo inicial se autoriza por su hash e integridad y los demás scripts por su origen
 * (`'self'`). Sin `strict-dynamic`: Chrome bloquearía con él los imports del módulo inicial y la página quedaría
 * en blanco. `frame-ancestors` no va aquí, porque en un `<meta>` el navegador no lo atiende.
 *
 * @param apiUrl - URL del API cuando vive en otro origen; su origen se agrega a `connect-src`.
 */
export function cspPlugin(apiUrl: string | undefined): Plugin {
  const apiOrigin = apiUrl?.trim() ? new URL(apiUrl).origin : ''
  return {
    name: 'csp-plugin',
    apply: 'build',
    enforce: 'post',
    writeBundle(options, bundle) {
      const indexAsset = bundle['index.html']
      if (!indexAsset || indexAsset.type !== 'asset') return
      const outDir = options.dir ?? 'dist'
      const indexPath = join(outDir, indexAsset.fileName)
      const hashes: string[] = []
      // El hash se calcula sobre los bytes ya escritos en disco, no sobre el bundle en memoria.
      let html = readFileSync(indexPath, 'utf8').replace(
        /<script\b([^>]*?)src="([^"]+)"([^>]*)><\/script>/g,
        (element: string, before: string, src: string, after: string) => {
          const chunk = Object.values(bundle).find((item) => src.endsWith(`/${item.fileName}`))
          if (!chunk || chunk.type !== 'chunk') return element
          const integrity = `sha384-${createHash('sha384')
            .update(readFileSync(join(outDir, chunk.fileName)))
            .digest('base64')}`
          hashes.push(`'${integrity}'`)
          return `<script${before}src="${src}"${after} integrity="${integrity}"></script>`
        },
      )
      if (hashes.length === 0) throw new Error('El módulo inicial necesita un hash para la CSP')
      // Los estilos inline los necesitan Radix y los estilos dinámicos; los scripts inline no se permiten.
      const policy = [
        "default-src 'self'",
        `script-src ${hashes.join(' ')} 'self'`,
        "style-src 'self' 'unsafe-inline'",
        "font-src 'self'",
        "img-src 'self' data: blob:",
        `connect-src 'self'${apiOrigin ? ` ${apiOrigin}` : ''}`,
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join('; ')
      html = html.replace(
        /<meta charset="[^"]+"\s*\/>/,
        (meta) => `${meta}\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`,
      )
      writeFileSync(indexPath, html)
    },
  }
}
