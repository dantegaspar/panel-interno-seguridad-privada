/**
 * Hoja lateral (shadcn "Sheet"): un panel que entra desde un borde para revisar o editar sin salir de la pantalla.
 * Es el mismo primitivo que el diálogo y comparte su contenido (`SheetContent` en dialog.tsx, que devuelve el foco
 * al cerrar); aquí solo se le dan los nombres de shadcn.
 */
export {
  Dialog as Sheet,
  DialogClose as SheetClose,
  DialogDescription as SheetDescription,
  DialogFooter as SheetFooter,
  DialogHeader as SheetHeader,
  DialogTitle as SheetTitle,
  DialogTrigger as SheetTrigger,
  SheetContent,
} from './dialog'
