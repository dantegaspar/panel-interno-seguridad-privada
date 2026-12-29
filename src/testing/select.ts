import { screen } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'

/** Abre un Select de Radix y elige una opción por su texto visible. */
export async function elegirOpcion(user: UserEvent, selector: HTMLElement, opcion: string | RegExp) {
  await user.click(selector)
  await user.click(await screen.findByRole('option', { name: opcion }))
}
