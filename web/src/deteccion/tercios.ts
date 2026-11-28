// Posición por tercios (specs/CONTRATO.md, §4).
//
// La foto se hace de frente a la zona y se divide en 3 × 3. `cx` y `cy` son el
// centro de la caja del objeto, de 0 a 1, con el origen arriba a la izquierda.
// Lo de arriba de la foto está lejos (detrás) y lo de abajo, cerca (delante).

import type { Posicion } from "../contrato/tipos";

const UN_TERCIO = 1 / 3;
const DOS_TERCIOS = 2 / 3;

/** El tercio en el que cae el centro (`cx`, `cy`) de una caja. */
export function aTercio(cx: number, cy: number): Posicion {
  const lateral: Posicion["lateral"] =
    cx < UN_TERCIO ? "izquierda" : cx < DOS_TERCIOS ? "centro" : "derecha";
  const fondo: Posicion["fondo"] =
    cy < UN_TERCIO ? "detras" : cy < DOS_TERCIOS ? "centro" : "delante";
  return { lateral, fondo };
}
