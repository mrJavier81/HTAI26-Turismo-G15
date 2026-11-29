import { Navigate, useLocation } from "react-router";

import { inicioDe, useRol } from "../comun/roles";
import { rutaObjetosCon } from "../huesped/consulta";
import { parsearRutaEtiqueta, type EtiquetaQR } from "./parsearEtiqueta";

interface Props {
  tipo: EtiquetaQR["tipo"];
}

/** Entrada desde un QR leído con la cámara del sistema. */
export function EntradaQr({ tipo }: Props) {
  const { pathname } = useLocation();
  const rol = useRol();
  const etiqueta = parsearRutaEtiqueta(pathname);

  if (!etiqueta || etiqueta.tipo !== tipo) return <Navigate to="/" replace />;

  if (!rol) {
    return <Navigate to="/" replace state={{ volverQr: pathname }} />;
  }

  if (rol === "limpieza" || rol === "mantenimiento") {
    return (
      <Navigate to={`/personal/habitacion/${etiqueta.habitacion}`} replace />
    );
  }

  // El huésped que escanea una zona oye qué hay en ella (SPEC-017).
  if (rol === "huesped" && etiqueta.tipo === "zona") {
    return <Navigate to={rutaObjetosCon(pathname)} replace />;
  }

  return (
    <Navigate to={rol === "huesped" ? "/huesped" : inicioDe(rol)} replace />
  );
}
