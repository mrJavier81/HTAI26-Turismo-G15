import { describe, expect, it } from "vitest";

import { rgbaAEntrada } from "./entrada";

describe("rgbaAEntrada", () => {
  it("separa los canales, descarta el alfa y lleva los valores a 0–1", () => {
    // 2 × 2 píxeles: rojo, verde, azul y blanco.
    const rgba = [
      255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 255, 128,
    ];

    // prettier-ignore
    expect(Array.from(rgbaAEntrada(rgba, 2))).toEqual([
      1, 0, 0, 1, // rojo
      0, 1, 0, 1, // verde
      0, 0, 1, 1, // azul
    ]);
  });

  it("rechaza unos píxeles que no son de ese tamaño", () => {
    expect(() => rgbaAEntrada(new Uint8ClampedArray(12), 2)).toThrow(
      RangeError,
    );
  });
});
