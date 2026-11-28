// De la salida del modelo a la lista de detecciones del contrato.
//
// El modelo exportado sin supresión de cajas devuelve un tensor [1, 4 + 80, N]:
// para cada una de las N propuestas, el centro y el tamaño de la caja (en el
// cuadrado de entrada) y la puntuación de cada clase de COCO. Aquí se elige la
// mejor clase de cada propuesta, se descarta lo que no es nuestro o no llega al
// umbral, y se fusionan las cajas solapadas para que cada objeto salga una vez.

import type { Deteccion } from "../contrato/tipos";
import { claseDeIndiceCoco, type ClaseDetectable } from "./clases";
import { cajaAFoto, type Caja, type Relleno } from "./geometria";
import { aTercio } from "./tercios";

/** Umbral de confianza por defecto (SPEC-007). */
export const UMBRAL_POR_DEFECTO = 0.35;

/** Una propuesta del modelo que ha pasado el umbral, en el cuadrado de entrada. */
export interface Candidata {
  clase: ClaseDetectable;
  confianza: number;
  caja: Caja;
}

/** Una detección con su caja, para pintarla. La caja va de 0 a 1, como `cx` y `cy`. */
export interface DeteccionConCaja extends Deteccion {
  caja: { x: number; y: number; ancho: number; alto: number };
}

/**
 * Lee el tensor de salida, de forma [1, 4 + clases, N], y devuelve las
 * propuestas cuya mejor clase es una de las nuestras y pasa el umbral.
 */
export function leerSalida(
  datos: ArrayLike<number>,
  dims: readonly number[],
  umbral: number,
): Candidata[] {
  const [lote, filas, n] = dims;
  if (
    dims.length !== 3 ||
    lote !== 1 ||
    filas < 5 ||
    datos.length !== filas * n
  ) {
    throw new Error(
      `Salida del modelo inesperada: [${dims.join(", ")}]. Se esperaba [1, 84, N].`,
    );
  }

  const candidatas: Candidata[] = [];
  for (let i = 0; i < n; i++) {
    // Como en Ultralytics: la mejor de todas las clases, y luego se filtra.
    let mejor = -1;
    let confianza = -Infinity;
    for (let c = 4; c < filas; c++) {
      const valor = datos[c * n + i];
      if (valor > confianza) {
        confianza = valor;
        mejor = c - 4;
      }
    }
    if (confianza < umbral) continue;
    const clase = claseDeIndiceCoco(mejor);
    if (clase === null) continue;

    const cx = datos[i];
    const cy = datos[n + i];
    const w = datos[2 * n + i];
    const h = datos[3 * n + i];
    candidatas.push({
      clase,
      confianza,
      caja: { x1: cx - w / 2, y1: cy - h / 2, x2: cx + w / 2, y2: cy + h / 2 },
    });
  }
  return candidatas;
}

const area = (c: Caja) => Math.max(0, c.x2 - c.x1) * Math.max(0, c.y2 - c.y1);

function interseccion(a: Caja, b: Caja): number {
  const ancho = Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1);
  const alto = Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1);
  return ancho > 0 && alto > 0 ? ancho * alto : 0;
}

/** Intersección sobre unión: 0 si no se tocan, 1 si son la misma caja. */
export function iou(a: Caja, b: Caja): number {
  const comun = interseccion(a, b);
  const union = area(a) + area(b) - comun;
  return union > 0 ? comun / union : 0;
}

/** Qué parte de la caja más pequeña queda dentro de la otra. */
function inclusion(a: Caja, b: Caja): number {
  const menor = Math.min(area(a), area(b));
  return menor > 0 ? interseccion(a, b) / menor : 0;
}

export interface OpcionesFusion {
  /** Dos cajas de la misma clase con este solape o más son el mismo objeto. */
  iouMismaClase: number;
  /** Si una caja queda dentro de otra de su clase en esta proporción, es el mismo objeto. */
  inclusionMismaClase: number;
  /** Dos cajas de clases distintas con este solape o más son el mismo objeto visto dos veces. */
  iouOtraClase: number;
}

export const FUSION_POR_DEFECTO: OpcionesFusion = {
  iouMismaClase: 0.45,
  inclusionMismaClase: 0.8,
  iouOtraClase: 0.7,
};

/**
 * Fusiona las cajas solapadas (SPEC-007, criterio 4): de cada grupo que es el
 * mismo objeto se queda la de más confianza. Devuelve de más a menos confianza.
 */
export function fusionar(
  candidatas: readonly Candidata[],
  opciones: OpcionesFusion = FUSION_POR_DEFECTO,
): Candidata[] {
  const ordenadas = [...candidatas].sort((a, b) => b.confianza - a.confianza);
  const elegidas: Candidata[] = [];
  for (const candidata of ordenadas) {
    const repetida = elegidas.some((elegida) => {
      if (elegida.clase === candidata.clase) {
        return (
          iou(elegida.caja, candidata.caja) >= opciones.iouMismaClase ||
          inclusion(elegida.caja, candidata.caja) >=
            opciones.inclusionMismaClase
        );
      }
      return iou(elegida.caja, candidata.caja) >= opciones.iouOtraClase;
    });
    if (!repetida) elegidas.push(candidata);
  }
  return elegidas;
}

/** Pasa las candidatas a detecciones del contrato, con la caja en la foto original. */
export function aDetecciones(
  candidatas: readonly Candidata[],
  relleno: Relleno,
): DeteccionConCaja[] {
  return candidatas.map(({ clase, confianza, caja }) => {
    const enFoto = cajaAFoto(caja, relleno);
    const cx = (enFoto.x1 + enFoto.x2) / 2 / relleno.ancho;
    const cy = (enFoto.y1 + enFoto.y2) / 2 / relleno.alto;
    return {
      clase,
      confianza,
      posicion: aTercio(cx, cy),
      cx,
      cy,
      caja: {
        x: enFoto.x1 / relleno.ancho,
        y: enFoto.y1 / relleno.alto,
        ancho: (enFoto.x2 - enFoto.x1) / relleno.ancho,
        alto: (enFoto.y2 - enFoto.y1) / relleno.alto,
      },
    };
  });
}

/** Todo el camino: tensor de salida → detecciones fusionadas, de más a menos confianza. */
export function procesarSalida(
  datos: ArrayLike<number>,
  dims: readonly number[],
  relleno: Relleno,
  umbral = UMBRAL_POR_DEFECTO,
): DeteccionConCaja[] {
  return aDetecciones(fusionar(leerSalida(datos, dims, umbral)), relleno);
}
