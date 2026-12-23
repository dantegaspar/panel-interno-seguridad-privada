import { QrCode } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'

import { useTranslation } from '@/lib/i18n'

interface MarcadorQrProps {
  /** URI `otpauth://...` con el secreto; mientras no llega, se muestra un marcador de carga. */
  valor?: string
}

/**
 * Dibuja en el navegador el código QR del alta del 2FA a partir del `otpauthUri`.
 *
 * El QR nunca se genera con un servicio externo porque el URI contiene el secreto.
 * El fondo es blanco fijo, también en modo oscuro: algunas aplicaciones de
 * autenticación no leen un QR con los colores invertidos.
 */
export function MarcadorQr({ valor }: MarcadorQrProps) {
  const { t } = useTranslation('inicioSesion')
  if (!valor) {
    return (
      <div
        role="img"
        aria-label={t('altaDobleFactor.qr')}
        className="mx-auto flex size-44 items-center justify-center rounded-xl border border-dashed border-borde-fuerte bg-fondo"
      >
        <QrCode className="size-16 text-texto-tenue motion-safe:animate-pulse" aria-hidden />
      </div>
    )
  }
  return (
    <div className="mx-auto rounded-xl bg-white p-3">
      <QRCodeSVG value={valor} size={176} role="img" aria-label={t('altaDobleFactor.qr')} />
    </div>
  )
}
