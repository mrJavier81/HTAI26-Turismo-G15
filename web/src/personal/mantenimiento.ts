// Lo propio de mantenimiento (SPEC-022), sin pantalla: elegir las zonas en
// las que se va a trabajar y las dos acciones de más en los objetos del hotel.
//
// «Sustituido» y «No disponible» son confirmaciones `justificado`, con los
// motivos `sustituido` y `en_reparacion`. La nota de «No disponible» es lo
// único que escribe el personal y oye el huésped: la frase la compone el
// servidor.

import type {
  ConfirmacionJustificado,
  CuerpoIntervencion,
  Intervencion,
  ItemChecklist,
  Motivo,
  Rol,
  Zona,
} from "../contrato/tipos";
import { MOTIVOS, type DatosMotivo } from "./confirmaciones";

type RolIntervencion = Intervencion["rol"];

// --- Elegir las zonas ---

/** Mantenimiento elige las zonas al empezar; limpieza las cubre todas. */
export function eligeZonas(rol: Rol | null): boolean {
  return rol === "mantenimiento";
}

export const PREGUNTA_ZONAS = "¿En qué zonas vas a trabajar?";

/** Qué ha pasado y cómo arreglarlo: va unido a las casillas. */
export const ERROR_SIN_ZONAS =
  "No has elegido ninguna zona. Marca al menos una y vuelve a pulsar «Empezar».";

/** El cuerpo del `POST`: las zonas elegidas, en el orden de la habitación. */
export function cuerpoIntervencion(
  elegidas: ReadonlySet<string>,
  zonas: Zona[],
): CuerpoIntervencion {
  return {
    zonas: zonas.filter((zona) => elegidas.has(zona.id)).map((zona) => zona.id),
  };
}

// --- Las dos acciones ---

/** Lo que admite el contrato para la nota. */
export const LARGO_NOTA = 80;

export const SUSTITUIDO = { texto: "Sustituido", icono: "🔄" } as const;
export const NO_DISPONIBLE = { texto: "No disponible", icono: "🔧" } as const;

const DE_MANTENIMIENTO: readonly Motivo[] = ["sustituido", "en_reparacion"];

/**
 * Si el ítem lleva «Sustituido» y «No disponible».
 *
 * Solo en una intervención de mantenimiento y en objetos del hotel. También
 * cuando la foto lo ha visto en su sitio: el objeto que se ve puede ser el que
 * se acaba de cambiar, y eso solo lo sabe quien lo ha cambiado. Con una
 * confirmación a mano ya no: esa es la que cuenta.
 */
export function admiteAccionesDeMantenimiento(
  item: ItemChecklist,
  rol: RolIntervencion,
): boolean {
  return (
    rol === "mantenimiento" &&
    item.origen === "hotel" &&
    item.estado !== "hecho" &&
    item.estado !== "justificado"
  );
}

/** «Sustituido»: el objeto es otro y está en el mismo sitio. */
export function cuerpoSustituido(item: ItemChecklist): ConfirmacionJustificado {
  return {
    objeto_id: item.objeto_id,
    tipo: "justificado",
    motivo: "sustituido",
    nueva_zona_id: null,
  };
}

/** «No disponible»: se retira para repararlo. La nota vacía no se manda. */
export function cuerpoNoDisponible(
  item: ItemChecklist,
  nota: string,
): ConfirmacionJustificado {
  return {
    objeto_id: item.objeto_id,
    tipo: "justificado",
    motivo: "en_reparacion",
    nueva_zona_id: null,
    nota: nota.trim().slice(0, LARGO_NOTA) || null,
  };
}

/**
 * Los motivos de «Cambio justificado». Limpieza tiene los cinco; mantenimiento
 * tiene «Sustituido» y «No disponible» en sus botones, así que aquí no salen.
 */
export function motivosDe(rol: RolIntervencion): readonly DatosMotivo[] {
  if (rol !== "mantenimiento") return MOTIVOS;
  return MOTIVOS.filter((datos) => !DE_MANTENIMIENTO.includes(datos.motivo));
}
