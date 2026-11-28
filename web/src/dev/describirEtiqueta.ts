import { semilla } from "../api/semilla";
import type { EtiquetaQR } from "../qr/parsearEtiqueta";

/** Qué etiqueta es, con los nombres de la semilla si la habitación existe. */
export function describirEtiqueta(etiqueta: EtiquetaQR): string {
  const base = `Habitación ${etiqueta.habitacion}`;
  if (etiqueta.tipo === "puerta") return `${base}, puerta`;
  const habitacion = semilla.habitaciones.find(
    (h) => h.id === etiqueta.habitacion,
  );
  const lugares =
    etiqueta.tipo === "zona" ? habitacion?.zonas : habitacion?.pasos;
  const nombre =
    lugares?.find((lugar) => lugar.id === etiqueta.id)?.nombre ?? etiqueta.id;
  return `${base}, ${etiqueta.tipo} ${nombre}`;
}
