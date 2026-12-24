import { QRCodeSVG } from 'qrcode.react'

interface QrVinculacionProps {
  valor: string
  etiqueta: string
}

/**
 * Dibuja en el navegador el código QR para vincular una tablet de caseta.
 * El fondo blanco fijo asegura la lectura incluso en modo oscuro.
 */
export function QrVinculacion({ valor, etiqueta }: QrVinculacionProps) {
  return (
    <div className="mx-auto w-fit rounded-xl bg-white p-3">
      <QRCodeSVG value={valor} size={176} role="img" aria-label={etiqueta} />
    </div>
  )
}
