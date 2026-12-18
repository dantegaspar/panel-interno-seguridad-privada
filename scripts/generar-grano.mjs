import { Buffer } from 'node:buffer'
import { log } from 'node:console'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { cwd } from 'node:process'
import { fileURLToPath } from 'node:url'
import { crc32, deflateSync } from 'node:zlib'

/*
  Pinta `public/texturas/grano.png`: el micro-grano del vidrio esmerilado del menú lateral. Es una loseta de ruido
  monocromático que se repite como fondo. Va como imagen fija, y no como filtro de ruido, para que no cueste nada al
  pintar: el navegador la decodifica una vez y la repite.

  128 × 128 puntos, cuatro grises, todos con la misma opacidad (4 de 255, cerca de 1.5 %). Sobre el fondo oscuro se
  notan los puntos claros y sobre el claro, los oscuros. La semilla es fija para que la imagen siempre salga igual.

  Uso: pnpm textura:grano
*/
const DESTINO = resolve(dirname(fileURLToPath(import.meta.url)), '../public/texturas/grano.png')
const LADO = 128
const GRISES = [0, 85, 170, 255]
const OPACIDAD = 4
/** Cuánto pesa cada gris: los extremos salen menos, como en un grano real. */
const PESOS = [0.16, 0.34, 0.34, 0.16]
const BITS_POR_PUNTO = 2

/** Generador con semilla (mulberry32): siempre da la misma serie. */
function aleatorio(semilla) {
  let estado = semilla
  return () => {
    estado = (estado + 0x6d2b79f5) | 0
    let valor = Math.imul(estado ^ (estado >>> 15), 1 | estado)
    valor = (valor + Math.imul(valor ^ (valor >>> 7), 61 | valor)) ^ valor
    return ((valor ^ (valor >>> 14)) >>> 0) / 4294967296
  }
}

function grisAlAzar(siguiente) {
  let resto = siguiente()
  for (const [indice, peso] of PESOS.entries()) {
    if (resto < peso) return indice
    resto -= peso
  }
  return PESOS.length - 1
}

/** Un bloque del PNG: largo, tipo, datos y su suma de comprobación. */
function bloque(tipo, datos) {
  const cabeza = Buffer.from(tipo, 'ascii')
  const largo = Buffer.alloc(4)
  largo.writeUInt32BE(datos.length)
  const suma = Buffer.alloc(4)
  suma.writeUInt32BE(crc32(Buffer.concat([cabeza, datos])))
  return Buffer.concat([largo, cabeza, datos, suma])
}

const siguiente = aleatorio(20261218)
const puntosPorByte = 8 / BITS_POR_PUNTO
const bytesPorFila = 1 + LADO / puntosPorByte
const filas = Buffer.alloc(bytesPorFila * LADO)
for (let y = 0; y < LADO; y++) {
  // El primer byte de cada fila dice que va sin filtro.
  for (let x = 0; x < LADO; x++) {
    const posicion = y * bytesPorFila + 1 + Math.floor(x / puntosPorByte)
    const corrimiento = 8 - BITS_POR_PUNTO * (1 + (x % puntosPorByte))
    filas[posicion] |= grisAlAzar(siguiente) << corrimiento
  }
}

const cabecera = Buffer.alloc(13)
cabecera.writeUInt32BE(LADO, 0)
cabecera.writeUInt32BE(LADO, 4)
cabecera[8] = BITS_POR_PUNTO
// Tipo 3: cada punto es un índice de la paleta.
cabecera[9] = 3

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  bloque('IHDR', cabecera),
  bloque('PLTE', Buffer.from(GRISES.flatMap((gris) => [gris, gris, gris]))),
  bloque('tRNS', Buffer.from(GRISES.map(() => OPACIDAD))),
  bloque('IDAT', deflateSync(filas, { level: 9 })),
  bloque('IEND', Buffer.alloc(0)),
])

mkdirSync(dirname(DESTINO), { recursive: true })
writeFileSync(DESTINO, png)
log(`${relative(cwd(), DESTINO)}: ${png.length} bytes`)
