// Lógica pura de las capturas del personal (SPEC-010). La reutiliza la captura
// de salida (SPEC-011).
//
// La frase de posición es la única que compone la web: sirve para enseñar lo
// detectado antes de mandarlo. Las frases para el huésped las da el servidor.

import type {
  ClaseObjeto,
  Deteccion,
  Habitacion,
  Posicion,
  Zona,
} from "../contrato/tipos";
import type { EtiquetaQR } from "../qr/parsearEtiqueta";
import { NOMBRE_CLASE } from "./clases";

/** Una detección de uno de los seis objetos: lo que cuenta en una captura. */
export type DeteccionObjeto = Deteccion & { clase: ClaseObjeto };

export const CLASES_OBJETO: readonly ClaseObjeto[] = [
  "mando",
  "telefono",
  "botella",
  "vaso",
  "cepillo",
  "libro",
];

/** El nombre de cada clase en minúscula, para meterlo en una frase: «mando y botella». */
export const NOMBRE_OBJETO = Object.fromEntries(
  Object.entries(NOMBRE_CLASE).map(([clase, nombre]) => [
    clase,
    nombre.toLowerCase(),
  ]),
) as Record<ClaseObjeto, string>;

export const ARTICULO_OBJETO: Record<ClaseObjeto, "el" | "la"> = {
  mando: "el",
  telefono: "el",
  botella: "la",
  vaso: "el",
  cepillo: "el",
  libro: "el",
};

export function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// --- Posición por tercios: contrato, §4 ---

const TEXTO_POSICION: Record<
  Posicion["fondo"],
  Record<Posicion["lateral"], string>
> = {
  detras: {
    izquierda: "detrás a la izquierda",
    centro: "detrás, en el centro",
    derecha: "detrás a la derecha",
  },
  centro: {
    izquierda: "a la izquierda",
    centro: "en el centro",
    derecha: "a la derecha",
  },
  delante: {
    izquierda: "delante a la izquierda",
    centro: "delante, en el centro",
    derecha: "delante a la derecha",
  },
};

/** «delante a la izquierda». */
export function textoPosicion(posicion: Posicion): string {
  return TEXTO_POSICION[posicion.fondo][posicion.lateral];
}

// --- Cuadrícula de 3 × 3 para añadir un objeto a mano ---

export interface Casilla {
  posicion: Posicion;
  /** El centro de la casilla en la foto, de 0 a 1. */
  cx: number;
  cy: number;
  texto: string;
}

const FONDOS: readonly Posicion["fondo"][] = ["detras", "centro", "delante"];
const LATERALES: readonly Posicion["lateral"][] = [
  "izquierda",
  "centro",
  "derecha",
];
const CENTROS = [1 / 6, 1 / 2, 5 / 6];

/**
 * Las nueve casillas en orden de lectura, como en la foto: la fila de arriba
 * es lo del fondo (detrás) y la de abajo, lo más cercano (delante).
 */
export const CASILLAS: readonly Casilla[] = FONDOS.flatMap((fondo, fila) =>
  LATERALES.map((lateral, columna) => {
    const posicion = { lateral, fondo };
    return {
      posicion,
      cx: CENTROS[columna],
      cy: CENTROS[fila],
      texto: textoPosicion(posicion),
    };
  }),
);

// --- Lista de lo visto en una zona ---

/**
 * Solo los seis objetos y uno por clase, el de más confianza (contrato:
 * un objeto por clase y zona). Los obstáculos no cuentan en la entrada.
 */
export function soloObjetos(detecciones: Deteccion[]): DeteccionObjeto[] {
  const mejores = new Map<ClaseObjeto, DeteccionObjeto>();
  for (const deteccion of detecciones) {
    if (!esClaseObjeto(deteccion.clase)) continue;
    const actual = mejores.get(deteccion.clase);
    if (!actual || deteccion.confianza > actual.confianza) {
      mejores.set(deteccion.clase, deteccion as DeteccionObjeto);
    }
  }
  return [...mejores.values()];
}

export function esClaseObjeto(clase: string): clase is ClaseObjeto {
  return (CLASES_OBJETO as readonly string[]).includes(clase);
}

/** Añade un objeto a mano en una casilla. Si ya estaba esa clase, la sustituye. */
export function anadirManual(
  lista: DeteccionObjeto[],
  clase: ClaseObjeto,
  casilla: Casilla,
): DeteccionObjeto[] {
  const nueva: DeteccionObjeto = {
    clase,
    confianza: 1,
    posicion: { ...casilla.posicion },
    cx: casilla.cx,
    cy: casilla.cy,
  };
  return [...lista.filter((d) => d.clase !== clase), nueva];
}

/** Quita una detección que es un error. */
export function quitar(
  lista: DeteccionObjeto[],
  clase: ClaseObjeto,
): DeteccionObjeto[] {
  return lista.filter((d) => d.clase !== clase);
}

/**
 * El cuerpo de `PUT …/entrada/{zona_id}`: solo los campos del contrato. La
 * API rechaza cualquier otro, y así nada más que el JSON sale del móvil.
 */
export function cuerpoCaptura(lista: Deteccion[]): {
  detecciones: Deteccion[];
} {
  return {
    detecciones: lista.map(({ clase, confianza, posicion, cx, cy }) => ({
      clase,
      confianza,
      posicion: { lateral: posicion.lateral, fondo: posicion.fondo },
      cx,
      cy,
    })),
  };
}

// --- Frases ---

/** «mando, botella y vaso». */
export function enumerar(partes: string[]): string {
  if (partes.length <= 1) return partes.join("");
  return `${partes.slice(0, -1).join(", ")} y ${partes[partes.length - 1]}`;
}

/** «Mesilla derecha: mando y botella.» o «Mesilla derecha: sin objetos.» */
export function fraseResultado(zona: Zona, lista: Deteccion[]): string {
  const nombres = soloObjetos(lista).map((d) => NOMBRE_OBJETO[d.clase]);
  const visto = nombres.length ? enumerar(nombres) : "sin objetos";
  return `${capitalizar(zona.nombre)}: ${visto}.`;
}

/** «Botella: delante a la izquierda». */
export function textoDeteccion(deteccion: DeteccionObjeto): string {
  return `${capitalizar(NOMBRE_OBJETO[deteccion.clase])}: ${textoPosicion(deteccion.posicion)}`;
}

// --- Etiquetas ---

export type ResultadoEtiqueta =
  { valida: true; zona: Zona } | { valida: false; motivo: string };

/** Comprueba que la etiqueta leída es una zona de esta intervención. */
export function validarEtiqueta(
  etiqueta: EtiquetaQR,
  habitacion: Habitacion,
  zonasIntervencion: readonly string[],
): ResultadoEtiqueta {
  if (etiqueta.habitacion !== habitacion.id) {
    return {
      valida: false,
      motivo: `Esta etiqueta es de la habitación ${etiqueta.habitacion}. Escanea una zona de la habitación ${habitacion.id}.`,
    };
  }
  if (etiqueta.tipo === "puerta") {
    return {
      valida: false,
      motivo:
        "Es la etiqueta de la puerta. Escanea la etiqueta de la zona que vas a fotografiar.",
    };
  }
  if (etiqueta.tipo === "paso") {
    return {
      valida: false,
      motivo:
        "Es la etiqueta de una zona de paso, que se revisa al terminar. Escanea la etiqueta de una zona, como una mesilla o el lavabo.",
    };
  }
  const zona = habitacion.zonas.find((z) => z.id === etiqueta.id);
  if (!zona || !zonasIntervencion.includes(zona.id)) {
    return {
      valida: false,
      motivo:
        "Esa zona no es de esta intervención. Escanea otra o elígela de la lista.",
    };
  }
  return { valida: true, zona };
}

// --- Progreso ---

/** Las zonas de la intervención que aún no se han capturado, en el orden de la habitación. */
export function zonasQueFaltan(
  habitacion: Habitacion,
  zonasIntervencion: readonly string[],
  capturadas: readonly string[],
): Zona[] {
  return habitacion.zonas.filter(
    (z) => zonasIntervencion.includes(z.id) && !capturadas.includes(z.id),
  );
}

/** «Faltan por capturar: escritorio y lavabo.» */
export function fraseFaltan(faltan: Zona[]): string {
  if (!faltan.length) return "Todas las zonas están capturadas.";
  const verbo = faltan.length === 1 ? "Falta" : "Faltan";
  return `${verbo} por capturar: ${enumerar(faltan.map((z) => z.nombre))}.`;
}
