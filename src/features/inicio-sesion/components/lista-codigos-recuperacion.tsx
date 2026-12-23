import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'

import { useTranslation } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { copiarAlPortapapeles } from '@/components/patterns/copiar'

/** Nombre del archivo que se descarga con los códigos. */
const NOMBRE_ARCHIVO = 'codigos-recuperacion-sistema-interno.txt'

/** Descarga un archivo de texto generado en el navegador; los códigos nunca salen de él. */
function descargarTexto(nombre: string, contenido: string) {
  const url = URL.createObjectURL(new Blob([contenido], { type: 'text/plain;charset=utf-8' }))
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombre
  enlace.click()
  URL.revokeObjectURL(url)
}

interface ListaCodigosRecuperacionProps {
  /** Los códigos tal como los entrega el backend, uno por elemento. */
  codigos: string[]
}

/** Rejilla con los códigos de recuperación y las acciones para guardarlos (copiar y descargar). */
export function ListaCodigosRecuperacion({ codigos }: ListaCodigosRecuperacionProps) {
  const { t } = useTranslation('inicioSesion')
  const texto = codigos.join('\n')

  async function copiar() {
    try {
      await copiarAlPortapapeles(texto)
      toast.success(t('codigosRecuperacion.copiados'))
    } catch {
      toast.error(t('codigosRecuperacion.errorCopiar'))
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <ul
        aria-label={t('codigosRecuperacion.lista')}
        className="grid grid-cols-2 gap-2 rounded-lg border border-borde bg-fondo p-3 font-mono text-sm tabular-nums"
      >
        {codigos.map((codigo) => (
          <li key={codigo} className="text-center text-texto select-all">
            {codigo}
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Button type="button" variant="secondary" className="flex-1" onClick={() => void copiar()}>
          <Copy aria-hidden /> {t('codigosRecuperacion.copiar')}
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="flex-1"
          onClick={() => descargarTexto(NOMBRE_ARCHIVO, texto)}
        >
          <Download aria-hidden /> {t('codigosRecuperacion.descargar')}
        </Button>
      </div>
    </div>
  )
}
