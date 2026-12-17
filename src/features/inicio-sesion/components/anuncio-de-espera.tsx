/** Región viva para lectores de pantalla: siempre en el árbol y con texto solo mientras dura la espera. */
export function AnuncioDeEspera({ texto }: { texto: string | null }) {
  return (
    <span role="status" className="sr-only">
      {texto}
    </span>
  )
}
