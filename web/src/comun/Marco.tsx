import { useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router";

import { limpiarAnuncios } from "../voz/anunciar";
import { RegionAnuncios } from "../voz/RegionAnuncios";
import { NOMBRE_ROL, useRol } from "./roles";

/** Lo que comparten todas las pantallas: cabecera, <main> y la región de anuncios. */
export function Marco() {
  const rol = useRol();
  const { pathname } = useLocation();

  // La región de anuncios es la misma en toda la app: sin esto, lo último
  // anunciado en una pantalla seguiría escrito en la siguiente (SPEC-015).
  useEffect(() => {
    limpiarAnuncios();
  }, [pathname]);

  return (
    <>
      <header className="cabecera">
        <p className="marca">Mi Sitio</p>
        <nav aria-label="General" className="cabecera-nav">
          {rol && <p>Entras como: {NOMBRE_ROL[rol]}</p>}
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
