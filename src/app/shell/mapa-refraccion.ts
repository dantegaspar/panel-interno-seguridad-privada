/**
 * Mapa de refracción del vidrio líquido (técnica de https://kube.io/blog/liquid-glass-css-svg/). El panel se modela
 * como una losa de vidrio con el canto redondeado: plana al centro y, en una franja junto al borde (el bisel), con
 * una superficie convexa tipo «squircle». La luz que baja hacia el fondo se dobla al entrar al vidrio (ley de Snell)
 * y llega a otro punto: en el bisel, lo de atrás se ve corrido hacia el centro; en la parte plana no se mueve.
 *
 * El resultado se codifica como imagen para `feDisplacementMap`: rojo = corrimiento horizontal, verde = vertical,
 * 128 = sin corrimiento. La escala del filtro convierte ese valor en píxeles.
 */

/** Muestras del perfil entre el borde y el final del bisel. */
const MUESTRAS = 127
/** Índice de refracción del vidrio (el aire es 1). */
const INDICE_VIDRIO = 1.5

/** Altura del canto (0 en el borde, 1 donde empieza la parte plana): squircle convexo, transición suave. */
export function alturaCanto(x: number) {
  return (1 - (1 - x) ** 4) ** 0.25
}

/**
 * Corrimiento, en píxeles, de lo que se ve a través del canto, de afuera (índice 0) hacia adentro. La luz baja
 * vertical, entra por la superficie inclinada, se dobla hacia la normal y recorre el grosor que queda debajo.
 */
export function perfilCorrimiento(bisel: number, grosor: number, indice = INDICE_VIDRIO) {
  const perfil: number[] = []
  const paso = 0.001
  for (let i = 0; i <= MUESTRAS; i++) {
    const x = i / MUESTRAS
    const antes = Math.max(0, x - paso)
    const despues = Math.min(1, x + paso)
    const pendiente = (((alturaCanto(despues) - alturaCanto(antes)) / (despues - antes)) * grosor) / bisel
    const incidencia = Math.atan(pendiente)
    const refractado = Math.asin(Math.sin(incidencia) / indice)
    perfil.push(alturaCanto(x) * grosor * Math.tan(incidencia - refractado))
  }
  return perfil
}

export interface OpcionesMapa {
  ancho: number
  alto: number
  /** Radio de las esquinas del panel, en px. */
  radio: number
  /** Ancho de la franja curva junto al borde, en px. */
  bisel: number
  /** Qué tan grueso es el vidrio: más grueso, más se dobla lo de atrás. */
  grosor: number
}

/**
 * El mapa de un rectángulo redondeado, en RGBA, y la escala de `feDisplacementMap` que lo convierte en el
 * corrimiento real. Cada píxel del bisel apunta hacia adentro: perpendicular al lado más cercano y, en las esquinas,
 * girando de un lado al otro.
 */
export function mapaRefraccion({ ancho, alto, radio, bisel, grosor }: OpcionesMapa) {
  const datos = new Uint8ClampedArray(ancho * alto * 4)
  const perfil = perfilCorrimiento(bisel, grosor)
  const maximo = Math.max(...perfil) || 1
  const radioReal = Math.min(radio, ancho / 2, alto / 2)
  const medioAncho = ancho / 2
  const medioAlto = alto / 2
  // Si el bisel es más ancho que el radio, la dirección gira en toda la zona donde se cruzan los biseles de dos
  // lados, como si la esquina tuviera el radio del bisel. Con la del lado más cercano quedaría un corte en diagonal.
  const giro = Math.max(bisel - radioReal, 0)
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const i = (y * ancho + x) * 4
      datos[i] = 128
      datos[i + 1] = 128
      datos[i + 2] = 128
      datos[i + 3] = 255
      const dx = x + 0.5 - medioAncho
      const dy = y + 0.5 - medioAlto
      // Distancia al borde del rectángulo redondeado (positiva adentro).
      const qx = Math.abs(dx) - (medioAncho - radioReal)
      const qy = Math.abs(dy) - (medioAlto - radioReal)
      const fuera = Math.hypot(Math.max(qx, 0), Math.max(qy, 0))
      const distancia = radioReal - fuera - Math.min(Math.max(qx, qy), 0)
      if (distancia <= 0 || distancia >= bisel) continue
      // La normal hacia afuera: junto a un lado recto solo cuenta ese lado; en la esquina, los dos.
      const haciaX = Math.max(qx + giro, 0)
      const haciaY = Math.max(qy + giro, 0)
      const largo = Math.hypot(haciaX, haciaY) || 1
      const nx = haciaX / largo
      const ny = haciaY / largo
      const magnitud = perfil[Math.round((distancia / bisel) * MUESTRAS)]! / maximo
      // Hacia adentro: lo que se ve en el canto viene de más cerca del centro.
      datos[i] = 128 - Math.sign(dx) * nx * magnitud * 127
      datos[i + 1] = 128 - Math.sign(dy) * ny * magnitud * 127
    }
  }
  // `feDisplacementMap` corre `escala × (valor/255 − 0.5)`: con 127 de amplitud, el doble del máximo da el máximo.
  return { datos, escala: maximo * 2 }
}
