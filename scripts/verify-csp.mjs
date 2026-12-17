import assert from 'node:assert/strict'
import { log } from 'node:console'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// Comprueba los bytes que realmente recibirá el navegador, después de que Vite termine.
const html = readFileSync('dist/index.html', 'utf8')
const policy = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1]
assert(policy, 'El build debe incorporar su CSP')
// Con `strict-dynamic`, Chrome bloquea los imports estáticos y los `modulepreload` del módulo inicial: el panel
// queda en blanco. Los scripts del panel se autorizan por su origen (`'self'`).
assert(
  !policy.includes("'strict-dynamic'"),
  'La CSP no debe usar strict-dynamic: Chrome bloquearía los chunks',
)
assert(/script-src [^;]*'self'/.test(policy), 'La CSP debe permitir los scripts del mismo origen')
const scripts = [...html.matchAll(/<script\b([^>]*)><\/script>/g)]
assert(scripts.length > 0, 'Falta el módulo inicial')
for (const [, attrs] of scripts) {
  const src = attrs.match(/src="([^"]+)"/)?.[1]
  const integrity = attrs.match(/integrity="([^"]+)"/)?.[1]
  assert(src && integrity, 'Cada script inicial debe tener origen e integridad')
  const asset = src.slice(src.lastIndexOf('/assets/') + 1)
  const hash = `sha384-${createHash('sha384')
    .update(readFileSync(join('dist', asset)))
    .digest('base64')}`
  assert.equal(integrity, hash, 'La integridad debe corresponder al archivo final')
  assert(policy.includes(`'${hash}'`), 'La CSP debe autorizar el mismo hash')
}
log('CSP e integridad verificadas contra el build final.')
