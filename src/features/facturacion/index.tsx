import { ConfiguracionForm } from "./components/configuracion-form";
import layout from "@/styles/stack.module.css";

export function Facturacion() {
  return (
    <div className={layout.stack}>
      <ConfiguracionForm />
    </div>
  );
}
