import { Link, Outlet } from "react-router";

import { RegionAnuncios } from "../voz/RegionAnuncios";
import { NOMBRE_ROL, useRol } from "./roles";

/** Lo que comparten todas las pantallas: cabecera, <main> y la región de anuncios. */
export function Marco() {
  const rol = useRol();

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
