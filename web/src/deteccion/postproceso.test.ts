import { describe, expect, it } from "vitest";

import { NOMBRES_COCO, type NombreCoco } from "./clases";
import { calcularRelleno } from "./geometria";
import {
  fusionar,
  iou,
  leerSalida,
  procesarSalida,
  type Candidata,
} from "./postproceso";

interface Propuesta {
  /** Centro y tamaño en el cuadrado de 640. */
  cx: number;
  cy: number;
  w: number;
  h: number;
  puntuaciones: Partial<Record<NombreCoco, number>>;
}

/** Monta un tensor [1, 84, N] como el del modelo. */
function tensor(propuestas: Propuesta[]): {
  datos: Float32Array;
  dims: number[];
} {
  const n = propuestas.length;
  const filas = 4 + NOMBRES_COCO.length;
  const datos = new Float32Array(filas * n);
  propuestas.forEach((p, i) => {
    datos[i] = p.cx;
    datos[n + i] = p.cy;
    datos[2 * n + i] = p.w;
    datos[3 * n + i] = p.h;
    for (const [nombre, valor] of Object.entries(p.puntuaciones)) {
      const c = NOMBRES_COCO.indexOf(nombre as NombreCoco);
      datos[(4 + c) * n + i] = valor;
    }
  });
  return { datos, dims: [1, filas, n] };
}

const candidata = (
  clase: Candidata["clase"],
  confianza: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): Candidata => ({ clase, confianza, caja: { x1, y1, x2, y2 } });

describe("leerSalida", () => {
  it("se queda con la mejor clase de cada propuesta y pasa la caja a esquinas", () => {
    const { datos, dims } = tensor([
      {
        cx: 100,
        cy: 200,
        w: 40,
        h: 20,
        puntuaciones: { remote: 0.8, "cell phone": 0.3 },
      },
    ]);

    expect(leerSalida(datos, dims, 0.35)).toEqual([
      {
        clase: "mando",
        confianza: expect.closeTo(0.8),
        caja: { x1: 80, y1: 190, x2: 120, y2: 210 },
      },
    ]);
  });

  it("descarta lo que no llega al umbral", () => {
    const { datos, dims } = tensor([
      { cx: 100, cy: 100, w: 10, h: 10, puntuaciones: { bottle: 0.34 } },
      { cx: 300, cy: 100, w: 10, h: 10, puntuaciones: { bottle: 0.36 } },
    ]);

    const resultado = leerSalida(datos, dims, 0.35);
    expect(resultado).toHaveLength(1);
    expect(resultado[0].caja.x1).toBe(295);
  });

  it("el umbral se puede cambiar", () => {
    const { datos, dims } = tensor([
      { cx: 100, cy: 100, w: 10, h: 10, puntuaciones: { cup: 0.5 } },
    ]);

    expect(leerSalida(datos, dims, 0.6)).toHaveLength(0);
    expect(leerSalida(datos, dims, 0.4)).toHaveLength(1);
  });

  it("no devuelve personas ni portátiles (criterio 3)", () => {
    const { datos, dims } = tensor([
      { cx: 320, cy: 320, w: 300, h: 600, puntuaciones: { person: 0.95 } },
      { cx: 200, cy: 400, w: 200, h: 120, puntuaciones: { laptop: 0.9 } },
    ]);

    expect(leerSalida(datos, dims, 0.35)).toEqual([]);
  });

  it("si la mejor clase no es nuestra, no la cambia por otra que sí lo sea", () => {
    const { datos, dims } = tensor([
      {
        cx: 200,
        cy: 400,
        w: 200,
        h: 120,
        puntuaciones: { laptop: 0.9, book: 0.4 },
      },
    ]);

    expect(leerSalida(datos, dims, 0.35)).toEqual([]);
  });

  it("rechaza una salida con otra forma", () => {
    expect(() => leerSalida(new Float32Array(6), [1, 300, 6], 0.35)).toThrow(
      /inesperada/,
    );
  });
});

describe("fusionar (criterio 4)", () => {
  it("dos cajas casi iguales de la misma clase son un solo objeto: queda la de más confianza", () => {
    const resultado = fusionar([
      candidata("vaso", 0.6, 100, 100, 200, 200),
      candidata("vaso", 0.9, 105, 102, 205, 198),
    ]);

    expect(resultado).toHaveLength(1);
    expect(resultado[0].confianza).toBe(0.9);
  });

  it("una caja de su clase dentro de otra más grande es el mismo objeto", () => {
    const resultado = fusionar([
      candidata("libro", 0.8, 100, 100, 300, 400),
      candidata("libro", 0.5, 120, 120, 200, 200),
    ]);

    expect(resultado).toHaveLength(1);
    expect(resultado[0].confianza).toBe(0.8);
  });

  it("el mismo objeto visto como dos clases sale una vez, con la más probable", () => {
    const resultado = fusionar([
      candidata("vaso", 0.5, 100, 100, 200, 300),
      candidata("botella", 0.7, 102, 98, 198, 302),
    ]);

    expect(resultado).toEqual([candidata("botella", 0.7, 102, 98, 198, 302)]);
  });

  it("dos objetos distintos que se tocan un poco se quedan los dos", () => {
    const resultado = fusionar([
      candidata("vaso", 0.8, 100, 100, 200, 200),
      candidata("vaso", 0.7, 180, 100, 280, 200),
      candidata("botella", 0.6, 150, 50, 250, 250),
    ]);

    expect(resultado).toHaveLength(3);
  });

  it("devuelve de más a menos confianza", () => {
    const resultado = fusionar([
      candidata("mando", 0.4, 0, 0, 10, 10),
      candidata("libro", 0.9, 100, 100, 110, 110),
      candidata("vaso", 0.6, 200, 200, 210, 210),
    ]);

    expect(resultado.map((c) => c.confianza)).toEqual([0.9, 0.6, 0.4]);
  });
});

describe("iou", () => {
  it("vale 1 para la misma caja y 0 si no se tocan", () => {
    const caja = { x1: 0, y1: 0, x2: 10, y2: 10 };
    expect(iou(caja, caja)).toBe(1);
    expect(iou(caja, { x1: 20, y1: 20, x2: 30, y2: 30 })).toBe(0);
  });

  it("vale 1/3 para dos cuadrados iguales que se solapan a la mitad", () => {
    expect(
      iou({ x1: 0, y1: 0, x2: 10, y2: 10 }, { x1: 5, y1: 0, x2: 15, y2: 10 }),
    ).toBeCloseTo(1 / 3);
  });
});

describe("procesarSalida", () => {
  it("en una foto vertical, un mando a la derecha y delante sale a la derecha y delante", () => {
    // Foto de 3000 × 4000: en el cuadrado ocupa de x = 80 a x = 560.
    const relleno = calcularRelleno(3000, 4000);
    const { datos, dims } = tensor([
      { cx: 500, cy: 560, w: 60, h: 30, puntuaciones: { remote: 0.9 } },
      { cx: 502, cy: 561, w: 58, h: 30, puntuaciones: { remote: 0.6 } },
    ]);

    const [deteccion, ...resto] = procesarSalida(datos, dims, relleno);

    expect(resto).toHaveLength(0);
    expect(deteccion.clase).toBe("mando");
    expect(deteccion.cx).toBeCloseTo((500 - 80) / 480);
    expect(deteccion.cy).toBeCloseTo(560 / 640);
    expect(deteccion.posicion).toEqual({
      lateral: "derecha",
      fondo: "delante",
    });
    expect(deteccion.caja.ancho).toBeCloseTo(60 / 480);
    expect(deteccion.caja.alto).toBeCloseTo(30 / 640);
  });
});
