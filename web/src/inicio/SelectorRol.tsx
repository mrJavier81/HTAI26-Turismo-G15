import { useLocation, useNavigate } from "react-router";

import { ROLES, guardarRol } from "../api/sesion";
import { Pantalla } from "../comun/Pantalla";
import { NOMBRE_ROL, inicioDe, useRol } from "../comun/roles";
import type { Rol } from "../contrato/tipos";
import { parsearRutaEtiqueta } from "../qr/parsearEtiqueta";

/**
 * La portada: sin login en la demo, se elige el rol. Se guarda en el
 * dispositivo y el cliente de la API lo manda en X-Rol.
 */
export function SelectorRol() {
  const navegar = useNavigate();
  const { state } = useLocation();
  const rolActual = useRol();

  function elegir(rol: Rol) {
    guardarRol(rol);
    const volverQr: unknown = state?.volverQr;
    if (typeof volverQr === "string" && parsearRutaEtiqueta(volverQr)) {
      navegar(volverQr, { replace: true });
      return;
    }
    navegar(inicioDe(rol));
  }

  return (
    <Pantalla titulo="¿Con qué rol entras?">
      <p>
        Es una demo sin contraseñas. El rol que elijas se queda guardado en este
        dispositivo hasta que lo cambies.
      </p>
      {rolActual && <p>Ahora entras como: {NOMBRE_ROL[rolActual]}.</p>}
      <ul className="lista-botones">
        {ROLES.map((rol) => (
          <li key={rol}>
            <button type="button" onClick={() => elegir(rol)}>
              {NOMBRE_ROL[rol]}
            </button>
          </li>
        ))}
      </ul>
    </Pantalla>
  );
}
