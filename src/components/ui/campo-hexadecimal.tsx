import { CheckCircle2 } from 'lucide-react'
import {
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type ComponentProps,
  type FormEvent,
  type KeyboardEvent,
  type Ref,
} from 'react'

import { useTranslation } from '@/lib/i18n'
import { cn } from '@/utils/cn'

import { FieldContext } from './field-context'
import { Input } from './input'

const TAMANO_GRUPO_POR_OMISION = 4
const PATRON_NO_HEXADECIMAL = /[^0-9a-fA-F]/g
const PATRON_HEXADECIMAL_UNICO = /[0-9a-fA-F]/

/** Elimina separadores y caracteres inválidos, pasa a mayúsculas y recorta al límite indicado. */
export function limpiarHexadecimal(texto: string, longitudMaxima?: number): string {
  const limpio = texto.replace(PATRON_NO_HEXADECIMAL, '').toUpperCase()
  if (longitudMaxima === undefined) return limpio
  return limpio.slice(0, longitudMaxima)
}

/** Separa una cadena hexadecimal limpia en grupos de tamaño fijo unidos con espacio. */
export function agruparHexadecimal(valorLimpio: string, tamanoGrupo = TAMANO_GRUPO_POR_OMISION): string {
  if (!valorLimpio || tamanoGrupo <= 0) return valorLimpio
  const grupos: string[] = []
  for (let indice = 0; indice < valorLimpio.length; indice += tamanoGrupo) {
    grupos.push(valorLimpio.slice(indice, indice + tamanoGrupo))
  }
  return grupos.join(' ')
}

function contarCaracteresHexadecimales(texto: string): number {
  let total = 0
  for (const caracter of texto) {
    if (PATRON_HEXADECIMAL_UNICO.test(caracter)) total += 1
  }
  return total
}

function calcularPosicionCursor(textoFormateado: string, cantidadHexAntes: number): number {
  if (cantidadHexAntes <= 0) return 0
  let encontrados = 0
  for (let indice = 0; indice < textoFormateado.length; indice += 1) {
    if (textoFormateado[indice] === ' ') continue
    encontrados += 1
    if (encontrados === cantidadHexAntes) return indice + 1
  }
  return textoFormateado.length
}

function asignarReferencia(referencia: Ref<HTMLInputElement> | undefined, nodo: HTMLInputElement | null) {
  if (!referencia) return
  if (typeof referencia === 'function') {
    referencia(nodo)
    return
  }
  referencia.current = nodo
}

function combinarDescripciones(...identificadores: Array<string | undefined>): string | undefined {
  const unicos = Array.from(new Set(identificadores.filter(Boolean)))
  return unicos.length > 0 ? unicos.join(' ') : undefined
}

function obtenerIndicePorSeparador(tecla: string, posicion: number, valorFormateado: string): number | null {
  if (tecla === 'Backspace' && posicion >= 2 && valorFormateado[posicion - 1] === ' ') {
    return posicion - 2
  }
  const hayCaracterTrasEspacio = posicion + 1 < valorFormateado.length
  if (tecla === 'Delete' && hayCaracterTrasEspacio && valorFormateado[posicion] === ' ') {
    return posicion + 1
  }
  return null
}

function calcularBorradoJuntoASeparador(
  evento: KeyboardEvent<HTMLInputElement>,
  valorFormateado: string,
  longitud: number,
  tamanoGrupo: number,
): { valorLimpio: string; posicionCursor: number } | null {
  if (evento.ctrlKey || evento.metaKey || evento.altKey) return null
  const entrada = evento.currentTarget
  if (entrada.selectionStart === null || entrada.selectionStart !== entrada.selectionEnd) return null

  const indiceABorrar = obtenerIndicePorSeparador(evento.key, entrada.selectionStart, valorFormateado)
  if (indiceABorrar === null) return null

  const textoRestante = valorFormateado.slice(0, indiceABorrar) + valorFormateado.slice(indiceABorrar + 1)
  const valorLimpio = limpiarHexadecimal(textoRestante, longitud)
  const hexAntes = contarCaracteresHexadecimales(valorFormateado.slice(0, indiceABorrar))
  const nuevoFormateado = agruparHexadecimal(valorLimpio, tamanoGrupo)
  return { valorLimpio, posicionCursor: calcularPosicionCursor(nuevoFormateado, hexAntes) }
}

export interface CampoHexadecimalProps extends Omit<
  ComponentProps<'input'>,
  'value' | 'onChange' | 'maxLength' | 'type' | 'ref'
> {
  /** Cantidad exacta de caracteres hexadecimales que exige el esquema del formulario. */
  longitud: number
  /** Cantidad de caracteres por grupo visual separado por espacio. */
  tamanoGrupo?: number
  /** Valor controlado (se normaliza a mayúsculas y se agrupa solo en pantalla). */
  value: string
  /** Emite únicamente caracteres hexadecimales en mayúsculas, sin espacios ni guiones. */
  onChange: (valor: string) => void
  /** Muestra el contador de caracteres faltantes o «Completa». */
  mostrarEstado?: boolean
  /** Referencia al elemento input real, útil para enfocarlo desde el formulario. */
  ref?: Ref<HTMLInputElement>
}

/**
 * Campo reutilizable para códigos hexadecimales de longitud fija (como huellas de certificados):
 * agrupa en bloques mientras se escribe, acepta pegado con espacios o guiones, preserva el cursor
 * al editar en medio y muestra el avance restante con texto e icono.
 */
export function CampoHexadecimal({
  longitud,
  tamanoGrupo = TAMANO_GRUPO_POR_OMISION,
  value,
  onChange,
  mostrarEstado = true,
  ref,
  id,
  className,
  onKeyDown,
  onPaste,
  'aria-describedby': descripcionExterna,
  ...props
}: CampoHexadecimalProps) {
  const { t } = useTranslation('patrones')
  const contextoCampo = useContext(FieldContext)
  const idGenerado = useId()
  const idEstado = `${id ?? idGenerado}-estado`

  const entradaRef = useRef<HTMLInputElement | null>(null)
  const cursorPendienteRef = useRef<number | null>(null)
  const [revisionCursor, setRevisionCursor] = useState(0)

  const valorLimpioActual = limpiarHexadecimal(value, longitud)
  const valorFormateado = agruparHexadecimal(valorLimpioActual, tamanoGrupo)
  const faltantes = Math.max(0, longitud - valorLimpioActual.length)
  const estaCompleta = faltantes === 0

  // Se aplica después del render de React para que el cursor no salte al final al reformatear.
  useLayoutEffect(() => {
    const posicion = cursorPendienteRef.current
    if (posicion === null) return
    cursorPendienteRef.current = null
    const entrada = entradaRef.current
    if (!entrada || document.activeElement !== entrada) return
    entrada.setSelectionRange(posicion, posicion)
  }, [valorFormateado, revisionCursor])

  function programarCursor(posicion: number, cambioValor: boolean) {
    cursorPendienteRef.current = posicion
    if (!cambioValor) {
      setRevisionCursor((actual) => actual + 1)
    }
  }

  function manejarCambio(evento: FormEvent<HTMLInputElement>) {
    const entrada = evento.currentTarget
    const valorCrudo = entrada.value
    const cursorCrudo = entrada.selectionStart ?? valorCrudo.length
    const crudoSinLimite = limpiarHexadecimal(valorCrudo)
    const hexAntes = contarCaracteresHexadecimales(valorCrudo.slice(0, cursorCrudo))

    // Si el campo ya está lleno y se inserta sin reemplazar, conservamos el contenido y evitamos perder el final.
    if (valorLimpioActual.length >= longitud && crudoSinLimite.length > longitud) {
      const excedente = crudoSinLimite.length - valorLimpioActual.length
      const posicionRestaurada = calcularPosicionCursor(valorFormateado, Math.max(0, hexAntes - excedente))
      programarCursor(posicionRestaurada, false)
      return
    }

    const nuevoLimpio = crudoSinLimite.slice(0, longitud)
    const nuevoFormateado = agruparHexadecimal(nuevoLimpio, tamanoGrupo)
    const nuevaPosicion = calcularPosicionCursor(nuevoFormateado, Math.min(hexAntes, nuevoLimpio.length))
    const cambioValor = nuevoLimpio !== valorLimpioActual

    programarCursor(nuevaPosicion, cambioValor)
    if (cambioValor) {
      onChange(nuevoLimpio)
    }
  }

  function manejarPegado(evento: ClipboardEvent<HTMLInputElement>) {
    onPaste?.(evento)
    if (evento.defaultPrevented) return

    const textoPegado = evento.clipboardData?.getData('text')
    if (textoPegado === undefined) return

    evento.preventDefault()
    const entrada = evento.currentTarget
    const inicio = entrada.selectionStart ?? valorFormateado.length
    const fin = entrada.selectionEnd ?? valorFormateado.length
    const prefijo = limpiarHexadecimal(valorFormateado.slice(0, inicio))
    const sufijo = limpiarHexadecimal(valorFormateado.slice(fin))
    // Se recorta lo pegado, no lo que ya estaba escrito después del cursor.
    const disponible = Math.max(0, longitud - prefijo.length - sufijo.length)
    const pegado = limpiarHexadecimal(textoPegado).slice(0, disponible)

    const nuevoLimpio = prefijo + pegado + sufijo
    const nuevoFormateado = agruparHexadecimal(nuevoLimpio, tamanoGrupo)
    const nuevaPosicion = calcularPosicionCursor(nuevoFormateado, prefijo.length + pegado.length)
    const cambioValor = nuevoLimpio !== valorLimpioActual

    programarCursor(nuevaPosicion, cambioValor)
    if (cambioValor) {
      onChange(nuevoLimpio)
    }
  }

  function manejarTecla(evento: KeyboardEvent<HTMLInputElement>) {
    onKeyDown?.(evento)
    if (evento.defaultPrevented) return

    const resultado = calcularBorradoJuntoASeparador(evento, valorFormateado, longitud, tamanoGrupo)
    if (!resultado) return

    evento.preventDefault()
    const cambioValor = resultado.valorLimpio !== valorLimpioActual
    programarCursor(resultado.posicionCursor, cambioValor)
    if (cambioValor) {
      onChange(resultado.valorLimpio)
    }
  }

  const descripcionCombinada = combinarDescripciones(
    contextoCampo?.descriptionId,
    descripcionExterna,
    mostrarEstado ? idEstado : undefined,
  )

  return (
    <div className="flex flex-col gap-1.5">
      <Input
        id={id}
        ref={(nodo) => {
          entradaRef.current = nodo
          asignarReferencia(ref, nodo)
        }}
        type="text"
        inputMode="text"
        autoComplete="off"
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        value={valorFormateado}
        onChange={manejarCambio}
        onPaste={manejarPegado}
        onKeyDown={manejarTecla}
        aria-describedby={descripcionCombinada}
        className={cn('cifras font-mono tracking-wider motion-reduce:transition-none max-sm:h-12', className)}
        {...props}
      />

      {mostrarEstado ? (
        <p
          id={idEstado}
          aria-live="polite"
          aria-atomic="true"
          className={cn(
            'flex items-center gap-1.5 text-xs transition-colors duration-(--mov-rapido) motion-reduce:transition-none',
            estaCompleta ? 'font-medium text-success-texto' : 'text-texto-tenue',
          )}
        >
          {estaCompleta ? (
            <>
              <CheckCircle2 className="size-3.5 shrink-0" aria-hidden />
              <span>{t('campoHexadecimal.completa')}</span>
            </>
          ) : (
            <span>{t('campoHexadecimal.faltan', { count: faltantes })}</span>
          )}
        </p>
      ) : null}
    </div>
  )
}
