// Lógica pura de la revisión de las zonas de paso con foto (SPEC-021).
//
// La foto se analiza en el móvil y solo sube `{ despejado, obstaculos }`. Qué
// decir de un obstáculo lo decide el servidor (`PasoChecklist.instruccion`);
// aquí solo se filtra lo detectado y se comprueba la etiqueta escaneada.

import type {
  ClaseObstaculo,
  CuerpoPaso,
  Deteccion,
  Habitacion,
  PasoChecklist,
} from "../contrato/tipos";
import type { EtiquetaQR } from "../qr/parsearEtiqueta";
import { anuncioPaso } from "./confirmaciones";

/** Lo único que cuenta como obstáculo en un paso: el resto de lo detectado no. */
export const CLASES_OBSTACULO: readonly ClaseObstaculo[] = [
  "silla",
  "maleta",
  "mochila",
  "bolso",
];

export function esClaseObstaculo(clase: string): clase is ClaseObstaculo {
  return (CLASES_OBSTACULO as readonly string[]).includes(clase);
}

/**
 * Los obstáculos de la foto, cada uno una vez y en el orden del detector (de
 * más a menos confianza). Un mando o una botella en el suelo no cuentan.
 */
export function soloObstaculos(detecciones: Deteccion[]): ClaseObstaculo[] {
  const vistos: ClaseObstaculo[] = [];
  for (const { clase } of detecciones) {
    if (esClaseObstaculo(clase) && !vistos.includes(clase)) vistos.push(clase);
  }
  return vistos;
}

/** Lo que sube al servidor: el estado y la lista de obstáculos, nada de la foto. */
export function cuerpoPaso(obstaculos: ClaseObstaculo[]): CuerpoPaso {
  return { despejado: obstaculos.length === 0, obstaculos: [...obstaculos] };
}

export type ResultadoEtiquetaPaso =
  { valida: true } | { valida: false; motivo: string };

/**
 * Si la etiqueta escaneada es la de este paso. Si no, qué ha pasado y cómo
 * seguir: la de otra habitación, la de la puerta, la de una zona u otro paso.
 */
export function validarEtiquetaPaso(
  etiqueta: EtiquetaQR,
  habitacion: Habitacion,
  paso: PasoChecklist,
): ResultadoEtiquetaPaso {
  const escanea = `Escanea la del paso ${paso.nombre}`;
  if (etiqueta.habitacion !== habitacion.id) {
    return {
      valida: false,
      motivo: `Esta etiqueta es de la habitación ${etiqueta.habitacion}. ${escanea} de la habitación ${habitacion.id}.`,
    };
  }
  if (etiqueta.tipo === "puerta") {
    return {
      valida: false,
      motivo: `Es la etiqueta de la puerta, no de una zona de paso. ${escanea}.`,
    };
  }
  if (etiqueta.tipo === "zona") {
    return {
      valida: false,
      motivo: `Es la etiqueta de una zona, no de una zona de paso. ${escanea}.`,
    };
  }
  if (etiqueta.id !== paso.paso_id) {
    const otro = habitacion.pasos.find((p) => p.id === etiqueta.id);
    return {
      valida: false,
      motivo: otro
        ? `Es la etiqueta del paso ${otro.nombre}. ${escanea}.`
        : `Esa zona de paso no es de esta habitación. ${escanea}.`,
    };
  }
  return { valida: true };
}

/**
 * Lo que se anuncia tras la foto: con obstáculo, la instrucción del servidor
 * («Hay una silla en el paso… Apártala y repite la foto»); si no, el estado.
 */
export function anuncioFotoPaso(paso: PasoChecklist): string {
  return paso.instruccion ?? anuncioPaso(paso);
}

/** Si el detector falla, qué ha pasado y cómo seguir: a mano. */
export function fraseFalloDetector(mensaje: string | null): string {
  return `${mensaje ?? "No se ha podido analizar la foto."} Mira el paso y, si está despejado, pulsa «Despejado».`;
}
