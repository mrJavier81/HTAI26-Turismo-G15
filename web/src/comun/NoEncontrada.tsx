import { Link } from "react-router";

import { Pantalla } from "./Pantalla";

export function NoEncontrada() {
  return (
    <Pantalla titulo="Página no encontrada">
      <p>
        Esta dirección no existe en Mi Sitio. Puede que el enlace esté mal
        escrito.
      </p>
      <p>
        <Link className="enlace-suelto" to="/">
          Volver al inicio
        </Link>
      </p>
    </Pantalla>
  );
}
