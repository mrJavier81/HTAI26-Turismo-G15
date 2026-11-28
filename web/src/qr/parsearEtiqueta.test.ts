import { describe, expect, it } from "vitest";

import { parsearEtiqueta } from "./parsearEtiqueta";

describe("parsearEtiqueta", () => {
  it.each([
    ["https://demo.example/q/214/puerta", "214", "puerta", null],
    [
      "https://otro.example/q/214/zona/mesilla-derecha",
      "214",
      "zona",
      "mesilla-derecha",
    ],
    ["https://otro.example/q/214/paso/cama-bano", "214", "paso", "cama-bano"],
    ["https://otro.example/q/315/puerta", "315", "puerta", null],
    ["http://localhost:5173/q/214/puerta", "214", "puerta", null],
  ])("lee %s", (texto, habitacion, tipo, id) => {
    expect(parsearEtiqueta(texto)).toEqual({ habitacion, tipo, id });
  });

  it.each([
    "texto cualquiera",
    "/q/214/puerta",
    "http://demo.example/q/214/puerta",
    "https://demo.example/q/abc/puerta",
    "https://demo.example/q/214/zona",
    "https://demo.example/q/214/puerta/extra",
    "https://demo.example/q/214/paso/cama/bano",
    "https://demo.example/q/214/otro/id",
  ])("rechaza %s", (texto) => {
    expect(parsearEtiqueta(texto)).toBeNull();
  });
});
