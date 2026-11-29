// El recorrido guiado por la habitación (SPEC-018): lógica pura.
//
// El huésped avanza por puntos: primero la descripción de la habitación,
// después los pasos del recorrido de uno en uno y, al final, el cierre. Los
// textos con contenido (la descripción y cada paso) vienen del servidor tal
// cual. Lo que se compone aquí son mensajes de interfaz sobre pasos y
// etiquetas, con los nombres de las zonas que da la habitación, como hace la
// SPEC-014 con la puerta de otra habitación.

import type { Habitacion, PasoRecorrido, Zona } from "../contrato/tipos";
import type { EtiquetaQR } from "../qr/parsearEtiqueta";

/**
 * Dónde está el huésped: `DESCRIPCION` antes del primer paso, de 0 a n − 1 en
 * un paso, y n (el número de pasos) en el final.
 */
export type Posicion = number;

export const DESCRIPCION: Posicion = -1;

export const FRASE_PRINCIPIO = "Estás al principio del recorrido.";

/** Lo que se ve y se oye en un punto del recorrido. */
export interface Punto {
  /** El encabezado: «Cómo es la habitación», «Paso 2 de 4», «Fin del recorrido». */
  titulo: string;
  /** El texto que se ve debajo. */
  texto: string;
  /** Lo que se dice al llegar y con «Repetir». */
  dicho: string;
  /** Si el paso tiene un riesgo: se dice como urgente y se marca «Atención». */
  urgente: boolean;
  /** La zona que hay que encontrar en este paso, si la hay. */
  zona: Zona | null;
}

/** Los pasos en el orden en que se recorren. */
export function pasosOrdenados(habitacion: Habitacion): PasoRecorrido[] {
  return [...habitacion.recorrido].sort((a, b) => a.orden - b.orden);
}

/** El punto siguiente. Del final no se pasa. */
export function siguiente(posicion: Posicion, total: number): Posicion {
  return Math.min(posicion + 1, total);
}

/** El punto anterior. De la descripción no se pasa. */
export function anterior(posicion: Posicion): Posicion {
  return Math.max(posicion - 1, DESCRIPCION);
}

export function esFinal(posicion: Posicion, total: number): boolean {
  return posicion >= total;
}

/** Lo que se ve y se oye en `posicion`. */
export function punto(
  habitacion: Habitacion,
  pasos: PasoRecorrido[],
  posicion: Posicion,
): Punto {
  if (posicion <= DESCRIPCION) {
    return {
      titulo: "Cómo es la habitación",
      texto: habitacion.descripcion_audio,
      dicho: habitacion.descripcion_audio,
      urgente: false,
      zona: null,
    };
  }
  if (esFinal(posicion, pasos.length)) {
    return {
      titulo: "Fin del recorrido",
      texto: "Puedes empezar de nuevo o volver al inicio.",
      dicho: "Fin del recorrido. Puedes empezar de nuevo o volver al inicio.",
      urgente: false,
      zona: null,
    };
  }
  const paso = pasos[posicion];
  const titulo = `Paso ${posicion + 1} de ${pasos.length}`;
  return {
    titulo,
    texto: paso.texto,
    dicho: `${titulo}. ${paso.texto}`,
    urgente: paso.riesgo_id !== null,
    zona: habitacion.zonas.find((zona) => zona.id === paso.zona_id) ?? null,
  };
}

/** «la mesilla derecha», «el escritorio». */
function conArticulo(zona: Zona): string {
  return `${zona.articulo} ${zona.nombre}`;
}

/** «Esta es la mesilla derecha», «Este es el escritorio». */
function estaEs(zona: Zona): string {
  return `${zona.articulo === "la" ? "Esta es" : "Este es"} ${conArticulo(zona)}`;
}

/** Qué responder al escanear una etiqueta en un paso que busca `buscada`. */
export function respuestaEtiqueta(
  etiqueta: EtiquetaQR,
  habitacion: Habitacion,
  buscada: Zona,
): { correcta: boolean; frase: string } {
  const busca = `Busca ${conArticulo(buscada)}.`;
  // De otra habitación no se dice nada: ni cuál es ni qué zona.
  if (etiqueta.habitacion !== habitacion.id) {
    return {
      correcta: false,
      frase: `Esta etiqueta no es de tu habitación. ${busca}`,
    };
  }
  const zona =
    etiqueta.tipo === "zona"
      ? habitacion.zonas.find((z) => z.id === etiqueta.id)
      : undefined;
  if (!zona) {
    return {
      correcta: false,
      frase: `Esta etiqueta no es de una zona. ${busca}`,
    };
  }
  if (zona.id === buscada.id) {
    return { correcta: true, frase: `Correcto. ${estaEs(zona)}.` };
  }
  return { correcta: false, frase: `${estaEs(zona)}. ${busca}` };
}
