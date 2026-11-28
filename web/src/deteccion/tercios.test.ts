import { describe, expect, it } from "vitest";

import type { Posicion } from "../contrato/tipos";
import { aTercio } from "./tercios";

describe("aTercio", () => {
  const casillas: [number, number, Posicion][] = [
    [0.1, 0.1, { lateral: "izquierda", fondo: "detras" }],
    [0.5, 0.1, { lateral: "centro", fondo: "detras" }],
    [0.9, 0.1, { lateral: "derecha", fondo: "detras" }],
    [0.1, 0.5, { lateral: "izquierda", fondo: "centro" }],
    [0.5, 0.5, { lateral: "centro", fondo: "centro" }],
    [0.9, 0.5, { lateral: "derecha", fondo: "centro" }],
    [0.1, 0.9, { lateral: "izquierda", fondo: "delante" }],
    [0.5, 0.9, { lateral: "centro", fondo: "delante" }],
    [0.9, 0.9, { lateral: "derecha", fondo: "delante" }],
  ];

  it.each(casillas)("(%s, %s) cae en su casilla", (cx, cy, esperada) => {
    expect(aTercio(cx, cy)).toEqual(esperada);
  });

  it("1/3 ya es el tercio del centro, en los dos ejes", () => {
    expect(aTercio(1 / 3, 1 / 3)).toEqual({
      lateral: "centro",
      fondo: "centro",
    });
  });

  it("2/3 ya es el último tercio, en los dos ejes", () => {
    expect(aTercio(2 / 3, 2 / 3)).toEqual({
      lateral: "derecha",
      fondo: "delante",
    });
  });

  it("justo antes de 1/3 sigue en el primer tercio", () => {
    const casi = 1 / 3 - 1e-9;
    expect(aTercio(casi, casi)).toEqual({
      lateral: "izquierda",
      fondo: "detras",
    });
  });

  it("justo antes de 2/3 sigue en el tercio del centro", () => {
    const casi = 2 / 3 - 1e-9;
    expect(aTercio(casi, casi)).toEqual({ lateral: "centro", fondo: "centro" });
  });

  it("los bordes de la foto, 0 y 1, caen dentro", () => {
    expect(aTercio(0, 0)).toEqual({ lateral: "izquierda", fondo: "detras" });
    expect(aTercio(1, 1)).toEqual({ lateral: "derecha", fondo: "delante" });
  });
});
