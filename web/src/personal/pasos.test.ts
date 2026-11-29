// La lógica de las zonas de paso con foto (SPEC-021): qué cuenta como
// obstáculo, qué sube al servidor (criterio 7), qué etiqueta vale (criterio 6)
// y qué se anuncia (criterios 1 y 3).

import { describe, expect, it } from "vitest";

import type { Deteccion, Habitacion, PasoChecklist } from "../contrato/tipos";
import { semilla } from "../api/semilla";
import {
  anuncioFotoPaso,
  cuerpoPaso,
  fraseFalloDetector,
  soloObstaculos,
  validarEtiquetaPaso,
} from "./pasos";

function det(clase: Deteccion["clase"], confianza = 0.9): Deteccion {
  return {
    clase,
    confianza,
    posicion: { fondo: "centro", lateral: "centro" },
    cx: 0.5,
    cy: 0.5,
  };
}

function paso(cambio: Partial<PasoChecklist> = {}): PasoChecklist {
  return {
    paso_id: "cama-bano",
    nombre: "de la cama al baño",
    estado: "pendiente",
    obstaculos: [],
    instruccion: null,
    ...cambio,
  };
}

const habitacion: Habitacion = semilla.habitaciones.find(
  (h) => h.id === "214",
)!;

describe("soloObstaculos", () => {
  it("se queda con silla, maleta, mochila y bolso, en el orden del detector", () => {
    expect(
      soloObstaculos([
        det("maleta", 0.9),
        det("mando", 0.8),
        det("silla", 0.7),
        det("botella", 0.6),
        det("bolso", 0.5),
        det("mochila", 0.4),
      ]),
    ).toEqual(["maleta", "silla", "bolso", "mochila"]);
  });

  it("cada obstáculo, una vez", () => {
    expect(soloObstaculos([det("silla"), det("silla", 0.5)])).toEqual([
      "silla",
    ]);
  });

  it("sin obstáculos, la lista vacía", () => {
    expect(soloObstaculos([])).toEqual([]);
    expect(soloObstaculos([det("libro")])).toEqual([]);
  });
});

describe("cuerpoPaso (criterio 7)", () => {
  it("con una silla, sube solo el estado y la lista", () => {
    const cuerpo = cuerpoPaso(["silla"]);
    expect(cuerpo).toEqual({ despejado: false, obstaculos: ["silla"] });
    expect(Object.keys(cuerpo).sort()).toEqual(["despejado", "obstaculos"]);
  });

  it("sin obstáculos, despejado", () => {
    expect(cuerpoPaso([])).toEqual({ despejado: true, obstaculos: [] });
  });
});

describe("validarEtiquetaPaso (criterio 6)", () => {
  const cama = paso();

  it("la etiqueta de este paso vale", () => {
    expect(
      validarEtiquetaPaso(
        { habitacion: "214", tipo: "paso", id: "cama-bano" },
        habitacion,
        cama,
      ),
    ).toEqual({ valida: true });
  });

  it.each([
    [
      "otra habitación",
      { habitacion: "215", tipo: "paso", id: "cama-bano" } as const,
      "Esta etiqueta es de la habitación 215. Escanea la del paso de la cama al baño de la habitación 214.",
    ],
    [
      "una zona",
      { habitacion: "214", tipo: "zona", id: "escritorio" } as const,
      "Es la etiqueta de una zona, no de una zona de paso. Escanea la del paso de la cama al baño.",
    ],
    [
      "la puerta",
      { habitacion: "214", tipo: "puerta", id: null } as const,
      "Es la etiqueta de la puerta, no de una zona de paso. Escanea la del paso de la cama al baño.",
    ],
    [
      "otro paso",
      { habitacion: "214", tipo: "paso", id: "entrada-cama" } as const,
      "Es la etiqueta del paso de la entrada a la cama. Escanea la del paso de la cama al baño.",
    ],
    [
      "un paso que no existe",
      { habitacion: "214", tipo: "paso", id: "pasillo" } as const,
      "Esa zona de paso no es de esta habitación. Escanea la del paso de la cama al baño.",
    ],
  ])("la de %s no vale, y dice por qué", (_, etiqueta, motivo) => {
    expect(validarEtiquetaPaso(etiqueta, habitacion, cama)).toEqual({
      valida: false,
      motivo,
    });
  });
});

describe("anuncioFotoPaso (criterios 1 y 3)", () => {
  it("con obstáculo, la instrucción del servidor, tal cual", () => {
    const instruccion =
      "Hay una silla en el paso de la cama al baño. Apártala y repite la foto.";
    expect(
      anuncioFotoPaso(
        paso({ estado: "obstaculo", obstaculos: ["silla"], instruccion }),
      ),
    ).toBe(instruccion);
  });

  it("despejado, el estado", () => {
    expect(anuncioFotoPaso(paso({ estado: "despejado" }))).toBe(
      "De la cama al baño: despejado.",
    );
  });
});

describe("fraseFalloDetector (criterio 5)", () => {
  it("dice qué ha pasado y que queda «Despejado» a mano", () => {
    expect(fraseFalloDetector("No se ha podido cargar el detector.")).toBe(
      "No se ha podido cargar el detector. Mira el paso y, si está despejado, pulsa «Despejado».",
    );
    expect(fraseFalloDetector(null)).toBe(
      "No se ha podido analizar la foto. Mira el paso y, si está despejado, pulsa «Despejado».",
    );
  });
});
