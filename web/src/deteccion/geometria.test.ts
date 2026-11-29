import { describe, expect, it } from "vitest";

import { cajaAFoto, calcularRelleno } from "./geometria";

describe("calcularRelleno", () => {
  it("una foto vertical del móvil ocupa todo el alto y se centra en horizontal", () => {
    const relleno = calcularRelleno(3000, 4000);

    expect(relleno.escala).toBeCloseTo(0.16);
    expect(relleno.anchoEscalado).toBe(480);
    expect(relleno.altoEscalado).toBe(640);
    expect(relleno.x).toBe(80);
    expect(relleno.y).toBe(0);
  });

  it("una foto horizontal ocupa todo el ancho y se centra en vertical", () => {
    const relleno = calcularRelleno(1920, 1080);

    expect(relleno.anchoEscalado).toBe(640);
    expect(relleno.altoEscalado).toBe(360);
    expect(relleno.x).toBe(0);
    expect(relleno.y).toBe(140);
  });

  it("una foto cuadrada no lleva relleno", () => {
    const relleno = calcularRelleno(1000, 1000);

    expect(relleno.x).toBe(0);
    expect(relleno.y).toBe(0);
    expect(relleno.escala).toBeCloseTo(0.64);
  });

  it("una foto sin tamaño es un error", () => {
    expect(() => calcularRelleno(0, 100)).toThrow(RangeError);
  });
});

describe("cajaAFoto", () => {
  it("devuelve la caja a píxeles de la foto original, quitando el relleno", () => {
    const relleno = calcularRelleno(3000, 4000); // escala 0,16 y 80 px a cada lado
    const caja = cajaAFoto({ x1: 80, y1: 0, x2: 560, y2: 640 }, relleno);

    expect(caja.x1).toBeCloseTo(0);
    expect(caja.y1).toBeCloseTo(0);
    expect(caja.x2).toBeCloseTo(3000);
    expect(caja.y2).toBeCloseTo(4000);
  });

  it("lo que está a la derecha en el cuadrado sigue a la derecha en la foto", () => {
    const relleno = calcularRelleno(3000, 4000);
    const caja = cajaAFoto({ x1: 460, y1: 300, x2: 540, y2: 340 }, relleno);
    const cx = (caja.x1 + caja.x2) / 2 / relleno.ancho;

    expect(cx).toBeGreaterThan(2 / 3);
  });

  it("recorta la parte de la caja que cae en el relleno", () => {
    const relleno = calcularRelleno(3000, 4000);
    const caja = cajaAFoto({ x1: 40, y1: -10, x2: 600, y2: 700 }, relleno);

    expect(caja).toEqual({ x1: 0, y1: 0, x2: 3000, y2: 4000 });
  });
});
