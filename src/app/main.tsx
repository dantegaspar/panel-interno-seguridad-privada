import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

import './styles.css'

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('No existe el elemento #root')

// Prueba temporal de estilos y componentes: la fase 5 la sustituye por el router.
createRoot(rootElement).render(
  <StrictMode>
    <main className="flex min-h-dvh items-center justify-center bg-fondo p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Sistema interno</CardTitle>
        </CardHeader>
        <CardContent>
          <Button className="w-full">Continuar</Button>
        </CardContent>
      </Card>
    </main>
  </StrictMode>,
)
