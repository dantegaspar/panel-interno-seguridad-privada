import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("No existe el elemento #root");

createRoot(rootElement).render(
  <StrictMode>
    <h1>Sistema interno</h1>
  </StrictMode>,
);
