import { RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { initI18n } from '@/lib/i18n'

import { createApp } from './create-app'
import { AppProviders } from './providers'
import './styles.css'

function bootstrap() {
  initI18n()
  const { queryClient, router } = createApp()

  const rootElement = document.getElementById('root')
  if (!rootElement) throw new Error('No existe el elemento #root')

  createRoot(rootElement).render(
    <StrictMode>
      <AppProviders queryClient={queryClient}>
        <RouterProvider router={router} />
      </AppProviders>
    </StrictMode>,
  )
}

bootstrap()
