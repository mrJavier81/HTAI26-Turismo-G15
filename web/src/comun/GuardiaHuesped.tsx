import { useEffect } from "react";
import { Navigate, Outlet, useLocation } from "react-router";

import { guardarRol, leerRol } from "../api/sesion";
import { callar, olvidarUltimo } from "../voz/decir";
import { destinoHuesped, useEstanciaVinculada } from "./estanciaVinculada";

/**
 * Envuelve las rutas /huesped/… (SPEC-013). Sin estancia vinculada manda a
 * vincular y, sin consentimiento, a privacidad.
 *
 * Fija además el rol huésped: quien llega con el enlace de su reserva no pasa
 * por la portada, y sin X-Rol la API no le deja vincular.
 */
export function GuardiaHuesped() {
  const { pathname } = useLocation();
  const estancia = useEstanciaVinculada();

  useEffect(() => {
    if (leerRol() !== "huesped") guardarRol("huesped");
  }, []);

  // Al salir de las pantallas del huésped («Cambiar de rol»), la voz de la app
  // se calla y olvida lo último dicho: «Repetir el último aviso» no lo repite
  // a quien entre después (SPEC-015).
  useEffect(
    () => () => {
      callar();
      olvidarUltimo();
    },
    [],
  );

  const destino = destinoHuesped(pathname, estancia);
  if (destino) return <Navigate to={destino} replace />;
  return <Outlet />;
}
