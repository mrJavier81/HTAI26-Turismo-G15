// Nombre e icono de cada clase de objeto para las pantallas del personal.
// Los reutilizan la ficha (SPEC-009), las capturas (SPEC-010 y SPEC-011) y el
// cierre (SPEC-012).
//
// El icono es una ayuda visual: siempre va con el nombre escrito al lado, así
// que se oculta al lector de pantalla para que no lo lea dos veces.

import type { ClaseObjeto } from "../contrato/tipos";

export const NOMBRE_CLASE: Record<ClaseObjeto, string> = {
  mando: "Mando",
  telefono: "Teléfono",
  botella: "Botella",
  vaso: "Vaso",
  cepillo: "Cepillo de dientes",
  libro: "Libro",
};

export const ICONO_CLASE: Record<ClaseObjeto, string> = {
  mando: "📺",
  telefono: "☎️",
  botella: "🧴",
  vaso: "🥛",
  cepillo: "🪥",
  libro: "📖",
};

/** Un objeto personal que llega sin clase: mantenimiento no puede saber qué es. */
export const NOMBRE_RESERVADO = "Objeto personal · no tocar";
export const ICONO_RESERVADO = "🔒";

export const ICONO_IMPRESCINDIBLE = "❗";
export const ICONO_NO_TOCAR = "🚫";
