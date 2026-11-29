// Escalado con relleno («letterbox»): la entrada del modelo es cuadrada.
//
// La foto se escala, sin deformarla, hasta que su lado mayor mide `lado`, y se
// centra en el cuadrado rellenando lo que sobra. Las cajas que da el modelo
// están en ese cuadrado; `cajaAFoto` las devuelve a píxeles de la foto original.

/** Cómo se ha colocado la foto dentro del cuadrado de entrada. */
export interface Relleno {
  /** Lado del cuadrado de entrada del modelo, en píxeles. */
  lado: number;
  /** Tamaño de la foto original, en píxeles. */
  ancho: number;
  alto: number;
  /** Factor de escala de la foto al cuadrado. */
  escala: number;
  /** Tamaño de la foto ya escalada, dentro del cuadrado. */
  anchoEscalado: number;
  altoEscalado: number;
  /** Margen a la izquierda y arriba de la foto escalada. */
  x: number;
  y: number;
}

/** Una caja por sus esquinas, en píxeles. */
export interface Caja {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** Calcula el escalado y el relleno para una foto de `ancho` × `alto`. */
export function calcularRelleno(
  ancho: number,
  alto: number,
  lado = 640,
): Relleno {
  if (ancho <= 0 || alto <= 0) {
    throw new RangeError("La foto no tiene tamaño.");
  }
  const escala = Math.min(lado / ancho, lado / alto);
  const anchoEscalado = Math.round(ancho * escala);
  const altoEscalado = Math.round(alto * escala);
  return {
    lado,
    ancho,
    alto,
    escala,
    anchoEscalado,
    altoEscalado,
    x: Math.floor((lado - anchoEscalado) / 2),
    y: Math.floor((lado - altoEscalado) / 2),
  };
}

const entre = (valor: number, min: number, max: number) =>
  Math.min(Math.max(valor, min), max);

/** Pasa una caja del cuadrado del modelo a píxeles de la foto, recortada a sus bordes. */
export function cajaAFoto(caja: Caja, relleno: Relleno): Caja {
  const { escala, x, y, ancho, alto } = relleno;
  return {
    x1: entre((caja.x1 - x) / escala, 0, ancho),
    y1: entre((caja.y1 - y) / escala, 0, alto),
    x2: entre((caja.x2 - x) / escala, 0, ancho),
    y2: entre((caja.y2 - y) / escala, 0, alto),
  };
}
