// La lógica de /huesped/perfil (SPEC-019): qué objetos se pueden añadir, de
// dónde son, las nueve posiciones con nombre y lo que recibe el hotel.
//
// Son funciones puras: no tocan la red ni el dispositivo.

import type {
  ClaseObjeto,
  Nivel,
  ObjetoEstancia,
  ObjetoPerfil,
  Perfil,
  Posicion,
} from "../contrato/tipos";
import { textoPosicion } from "../personal/captura";

/** Las seis clases, en el orden del contrato. */
export const CLASES: readonly ClaseObjeto[] = [
  "mando",
  "telefono",
  "botella",
  "vaso",
  "cepillo",
  "libro",
];

export const NIVELES: readonly { valor: Nivel; nombre: string }[] = [
  { valor: "imprescindible", nombre: "Imprescindible" },
  { valor: "importante", nombre: "Importante" },
  { valor: "secundario", nombre: "Secundario" },
];

/** La posición que se propone al elegir una zona: se ve y se puede cambiar. */
export const POSICION_AL_ELEGIR_ZONA: Posicion = {
  lateral: "centro",
  fondo: "centro",
};

// --- Las nueve posiciones (contrato, §4), de detrás a delante ---

const FONDOS: readonly Posicion["fondo"][] = ["detras", "centro", "delante"];
const LATERALES: readonly Posicion["lateral"][] = [
  "izquierda",
  "centro",
  "derecha",
];

export interface OpcionPosicion {
  /** Valor del <option>: «delante-izquierda». */
  clave: string;
  posicion: Posicion;
  /** «Delante a la izquierda». */
  nombre: string;
}

export function claveDePosicion(posicion: Posicion): string {
  return `${posicion.fondo}-${posicion.lateral}`;
}

export const POSICIONES: readonly OpcionPosicion[] = FONDOS.flatMap((fondo) =>
  LATERALES.map((lateral) => {
    const posicion = { lateral, fondo };
    const texto = textoPosicion(posicion);
    return {
      clave: claveDePosicion(posicion),
      posicion,
      nombre: texto.charAt(0).toUpperCase() + texto.slice(1),
    };
  }),
);

export function posicionDeClave(clave: string): Posicion | null {
  const opcion = POSICIONES.find((o) => o.clave === clave);
  return opcion ? { ...opcion.posicion } : null;
}

// --- Objetos del perfil ---

/**
 * `hotel` si la habitación ya trae un objeto de esa clase; si no, `personal`.
 * Lo dicen los objetos del estado de la estancia.
 */
export function origenDe(
  clase: ClaseObjeto,
  objetos: readonly ObjetoEstancia[],
): ObjetoPerfil["origen"] {
  return objetos.some((o) => o.clase === clase && o.origen === "hotel")
    ? "hotel"
    : "personal";
}

/** Las clases que el perfil aún no trae, en el orden del contrato. */
export function clasesQueFaltan(perfil: Perfil): ClaseObjeto[] {
  const tiene = new Set(perfil.objetos.map((o) => o.clase));
  return CLASES.filter((clase) => !tiene.has(clase));
}

/** Añade la clase al final, importante, sin noche y «donde lo deje». */
export function anadirObjeto(
  perfil: Perfil,
  clase: ClaseObjeto,
  origen: ObjetoPerfil["origen"],
): Perfil {
  if (perfil.objetos.some((o) => o.clase === clase)) return perfil;
  const nuevo: ObjetoPerfil = {
    clase,
    origen,
    nivel: "importante",
    noche: false,
    zona_id: null,
    posicion: null,
  };
  return { ...perfil, objetos: [...perfil.objetos, nuevo] };
}

export function quitarObjeto(perfil: Perfil, clase: ClaseObjeto): Perfil {
  return {
    ...perfil,
    objetos: perfil.objetos.filter((o) => o.clase !== clase),
  };
}

export type CambioObjeto =
  | { campo: "nivel"; valor: Nivel }
  | { campo: "noche"; valor: boolean }
  | { campo: "zona"; valor: string | null }
  | { campo: "posicion"; valor: Posicion };

/**
 * Cambia un campo de un objeto. Zona y posición van juntas: sin zona no hay
 * posición, y al elegir zona, si no había posición, se propone el centro.
 */
export function cambiarObjeto(
  perfil: Perfil,
  clase: ClaseObjeto,
  cambio: CambioObjeto,
): Perfil {
  return {
    ...perfil,
    objetos: perfil.objetos.map((objeto) => {
      if (objeto.clase !== clase) return objeto;
      switch (cambio.campo) {
        case "nivel":
          return { ...objeto, nivel: cambio.valor };
        case "noche":
          return { ...objeto, noche: cambio.valor };
        case "zona":
          return cambio.valor === null
            ? { ...objeto, zona_id: null, posicion: null }
            : {
                ...objeto,
                zona_id: cambio.valor,
                posicion: objeto.posicion ?? { ...POSICION_AL_ELEGIR_ZONA },
              };
        case "posicion":
          return objeto.zona_id === null
            ? objeto
            : { ...objeto, posicion: { ...cambio.valor } };
      }
    }),
  };
}

/** Añade o quita un id de una lista, sin repetir y sin cambiar el orden del resto. */
export function alternar(
  lista: readonly string[],
  id: string,
  marcado: boolean,
): string[] {
  const sin = lista.filter((x) => x !== id);
  return marcado ? [...sin, id] : sin;
}

// --- Lo que recibe el hotel ---

export interface Resumen {
  objetos: number;
  imprescindibles: number;
  pasos_despejados: number;
  avisar_antes: boolean;
  no_tocar: number;
}

export function resumen(perfil: Perfil): Resumen {
  return {
    objetos: perfil.objetos.length,
    imprescindibles: perfil.objetos.filter((o) => o.nivel === "imprescindible")
      .length,
    pasos_despejados: perfil.pasos_despejados.length,
    avisar_antes: perfil.preferencias.avisar_antes,
    no_tocar: perfil.preferencias.no_tocar.length,
  };
}
