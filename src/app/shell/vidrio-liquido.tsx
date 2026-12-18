import { useEffect, useId, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'

import { mapaRefraccion, type OpcionesMapa } from './mapa-refraccion'

type OpcionesVidrio = Omit<OpcionesMapa, 'ancho' | 'alto'>

interface Mapa {
  url: string
  ancho: number
  alto: number
  escala: number
}

/**
 * Solo Chromium aplica un filtro SVG en `backdrop-filter`. En los demás, o si el sistema pide menos transparencia,
 * el vidrio queda con su base en CSS: esmerilado, sin refracción.
 */
function refraccionDisponible() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false
  const marcas = (navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData
    ?.brands
  const chromium = marcas?.some((marca) => marca.brand === 'Chromium') ?? false
  return chromium && !window.matchMedia('(prefers-reduced-transparency: reduce)').matches
}

function pintarMapa(opciones: OpcionesMapa): Mapa | null {
  const lienzo = document.createElement('canvas')
  lienzo.width = opciones.ancho
  lienzo.height = opciones.alto
  const contexto = lienzo.getContext('2d')
  if (!contexto) return null
  const { datos, escala } = mapaRefraccion(opciones)
  contexto.putImageData(new ImageData(datos, opciones.ancho, opciones.alto), 0, 0)
  return { url: lienzo.toDataURL(), ancho: opciones.ancho, alto: opciones.alto, escala }
}

/**
 * Refracción de vidrio líquido para un panel (técnica de kube.io): un filtro SVG que corre lo de atrás en el canto
 * del panel, como lo haría una losa de vidrio con la orilla redondeada. El mapa depende del tamaño del panel, así que
 * se vuelve a pintar cuando cambia (por ejemplo, al plegar el menú), una vez por cuadro como máximo.
 *
 * Devuelve el filtro, que se monta dentro del panel, y los atributos del panel: la variable `--vidrio-liquido`, que
 * `styles.css` pone en su `backdrop-filter` después del desenfoque, y `data-liquido`, con el que el vidrio se aclara
 * para que lo doblado se reconozca. Mientras no hay mapa no hay ninguno de los dos y el vidrio queda igual que en un
 * navegador sin refracción.
 */
export function useVidrioLiquido(panel: RefObject<HTMLElement | null>, opciones: OpcionesVidrio) {
  const id = `vidrio-${useId().replaceAll(':', '')}`
  const [mapa, setMapa] = useState<Mapa | null>(null)
  const { radio, bisel, grosor } = opciones

  useEffect(() => {
    const elemento = panel.current
    if (!elemento || !refraccionDisponible() || typeof ResizeObserver === 'undefined') return
    let cuadro = 0
    let tamano = ''
    const medir = () => {
      cancelAnimationFrame(cuadro)
      cuadro = requestAnimationFrame(() => {
        const ancho = Math.round(elemento.offsetWidth)
        const alto = Math.round(elemento.offsetHeight)
        if (ancho < 1 || alto < 1 || `${ancho}x${alto}` === tamano) return
        tamano = `${ancho}x${alto}`
        setMapa(pintarMapa({ ancho, alto, radio, bisel, grosor }))
      })
    }
    medir()
    const observador = new ResizeObserver(medir)
    observador.observe(elemento)
    return () => {
      cancelAnimationFrame(cuadro)
      observador.disconnect()
    }
  }, [panel, radio, bisel, grosor])

  const filtro: ReactNode = mapa ? (
    <svg aria-hidden width="0" height="0" className="pointer-events-none absolute">
      <filter
        id={id}
        filterUnits="userSpaceOnUse"
        primitiveUnits="userSpaceOnUse"
        x="0"
        y="0"
        width={mapa.ancho}
        height={mapa.alto}
        colorInterpolationFilters="sRGB"
      >
        <feImage
          href={mapa.url}
          x="0"
          y="0"
          width={mapa.ancho}
          height={mapa.alto}
          preserveAspectRatio="none"
          result="mapa"
        />
        <feDisplacementMap
          in="SourceGraphic"
          in2="mapa"
          scale={mapa.escala}
          xChannelSelector="R"
          yChannelSelector="G"
        />
      </filter>
    </svg>
  ) : null

  const atributos = mapa
    ? { 'data-liquido': '', style: { '--vidrio-liquido': `url(#${id})` } as CSSProperties }
    : {}

  return { filtro, atributos }
}
