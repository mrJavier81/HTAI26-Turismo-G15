import { useSyncExternalStore } from "react";

import { leerCodigoEstancia, leerRol, suscribir } from "../api/sesion";
import type { Rol } from "../contrato/tipos";

/** Cómo se llama cada rol en la interfaz. */
export const NOMBRE_ROL: Record<Rol, string> = {
  huesped: "Huésped",
  recepcion: "Recepción",
  limpieza: "Limpieza",
  mantenimiento: "Mantenimiento",
};

/** La pantalla de inicio de cada rol. */
export function inicioDe(rol: Rol): string {
  switch (rol) {
    case "huesped":
      return leerCodigoEstancia() ? "/huesped" : "/huesped/vincular";
    case "recepcion":
      return "/gestion";
    case "limpieza":
    case "mantenimiento":
      return "/personal";
  }
}

/** El rol guardado en el dispositivo. La pantalla se repinta cuando cambia. */
export function useRol(): Rol | null {
  return useSyncExternalStore(suscribir, leerRol);
}
