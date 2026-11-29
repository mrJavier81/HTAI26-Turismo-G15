// De los píxeles de un canvas a la entrada del modelo.
//
// El canvas da los píxeles en RGBA, fila a fila (0 a 255). El modelo quiere un
// tensor [1, 3, lado, lado]: primero todo el rojo, luego el verde y luego el
// azul, de 0 a 1.

/** Convierte los píxeles RGBA de un cuadrado de `lado` × `lado` en la entrada del modelo. */
export function rgbaAEntrada(
  rgba: ArrayLike<number>,
  lado: number,
): Float32Array {
  const pixeles = lado * lado;
  if (rgba.length !== pixeles * 4) {
    throw new RangeError(
      `Se esperaban ${pixeles * 4} valores RGBA y hay ${rgba.length}.`,
    );
  }
  const entrada = new Float32Array(3 * pixeles);
  for (let i = 0; i < pixeles; i++) {
    entrada[i] = rgba[i * 4] / 255;
    entrada[pixeles + i] = rgba[i * 4 + 1] / 255;
    entrada[2 * pixeles + i] = rgba[i * 4 + 2] / 255;
  }
  return entrada;
}
