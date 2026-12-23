import { getRouteApi, Navigate, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'

import { useTranslation } from '@/lib/i18n'
import { safeRedirectTarget } from '@/utils/internal-path'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'

import { AnuncioDeEspera } from '../components/anuncio-de-espera'
import { ListaCodigosRecuperacion } from '../components/lista-codigos-recuperacion'
import { MarcoInicioSesion } from '../components/marco-inicio-sesion'
import { useCodigosRecuperacion } from '../hooks/use-codigos-recuperacion'

const ruta = getRouteApi('/codigos-recuperacion')

/**
 * Último paso del alta del 2FA: los códigos de recuperación, que solo se muestran una vez. «Entrar al sistema»
 * lleva a la ruta guardada o, sin ella, al inicio.
 *
 * Si no hay códigos (se recargó la página o se entró directo por la URL) no hay forma de
 * recuperarlos, así que se envía al inicio (`/`), sin usar la ruta guardada.
 */
export function PaginaCodigosRecuperacion() {
  const { t } = useTranslation('inicioSesion')
  const { volver } = ruta.useSearch()
  const navigate = useNavigate()
  const codigos = useCodigosRecuperacion()
  const [guardados, setGuardados] = useState(false)
  const [entrando, setEntrando] = useState(false)

  if (!codigos) return <Navigate to="/" replace />

  /** El botón gira y la casilla queda inactiva hasta que la navegación termina, no solo hasta que empieza. */
  async function entrar() {
    setEntrando(true)
    try {
      await navigate({ href: safeRedirectTarget(volver), replace: true })
    } finally {
      setEntrando(false)
    }
  }

  return (
    <MarcoInicioSesion
      titulo={t('codigosRecuperacion.titulo')}
      descripcion={t('codigosRecuperacion.descripcion')}
    >
      <div className="flex flex-col gap-4">
        <AnuncioDeEspera texto={entrando ? t('espera.entrando') : null} />
        <Alert tone="alert">{t('codigosRecuperacion.aviso')}</Alert>
        <ListaCodigosRecuperacion codigos={codigos} />
        <div className="flex items-start gap-2">
          <Checkbox
            id="codigos-guardados"
            checked={guardados}
            disabled={entrando}
            onCheckedChange={(valor) => setGuardados(valor === true)}
          />
          <Label htmlFor="codigos-guardados" className="leading-snug font-normal">
            {t('codigosRecuperacion.confirmacion')}
          </Label>
        </div>
        <Button
          type="button"
          className="w-full"
          disabled={!guardados}
          loading={entrando}
          onClick={() => void entrar()}
        >
          {t('codigosRecuperacion.continuar')}
        </Button>
      </div>
    </MarcoInicioSesion>
  )
}
