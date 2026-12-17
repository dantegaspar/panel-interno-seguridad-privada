import { ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'

import { useTranslation } from '@/lib/i18n'
import { useDocumentTitle } from '@/components/motion/tab-title'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

/** Pantalla centrada para ingresar, verificar y elegir fraccionamiento. */
export function MarcoInicioSesion({
  titulo,
  descripcion,
  children,
}: {
  titulo: string
  descripcion?: ReactNode
  children: ReactNode
}) {
  const { t } = useTranslation('shell')
  useDocumentTitle(titulo)
  return (
    <div className="flex min-h-dvh items-center justify-center bg-fondo p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center justify-center gap-2">
          <span className="flex size-10 items-center justify-center rounded-xl bg-marca text-sobre-marca">
            <ShieldCheck className="size-6" aria-hidden />
          </span>
          <span className="text-lg font-semibold">{t('producto')}</span>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>{titulo}</CardTitle>
            {descripcion ? <CardDescription>{descripcion}</CardDescription> : null}
          </CardHeader>
          <CardContent>{children}</CardContent>
        </Card>
      </div>
    </div>
  )
}
