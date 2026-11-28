import { Link, NavLink, Outlet } from "react-router";

import { RegionAnuncios } from "../voz/RegionAnuncios";
import { RUTA_PRIVACIDAD, useEstanciaVinculada } from "./estanciaVinculada";
import { NOMBRE_ROL, useRol } from "./roles";

/** Lo que comparten todas las pantallas: cabecera, <main> y la región de anuncios. */
export function Marco() {
  const rol = useRol();
  const estancia = useEstanciaVinculada();

  return (
    <>
      <header className="cabecera">
        <p className="marca">Mi Sitio</p>
        <nav aria-label="General" className="cabecera-nav">
          {rol && <p>Entras como: {NOMBRE_ROL[rol]}</p>}
          {/* Privacidad, siempre en el mismo sitio para el huésped (SPEC-013, WCAG 3.2.6) */}
          {rol === "huesped" && estancia && (
            <NavLink to={RUTA_PRIVACIDAD}>Privacidad y tus datos</NavLink>
          )}
          <Link to="/">Cambiar de rol</Link>
        </nav>
      </header>
      <main className="contenido">
        <Outlet />
      </main>
      <RegionAnuncios />
    </>
  );
}
