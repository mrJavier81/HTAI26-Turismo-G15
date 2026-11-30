// La lógica del recorrido guiado (SPEC-018), con la habitación 214 de la semilla.

import { describe, expect, it } from "vitest";

import { semilla } from "../api/semilla";
import type { Habitacion } from "../contrato/tipos";
import {
  anterior,
  DESCRIPCION,
  esFinal,
  pasosOrdenados,
  punto,
  respuestaEtiqueta,
  siguiente,
} from "./recorridoGuiado";

const habitacion: Habitacion = semilla.habitaciones[0];
const pasos = pasosOrdenados(habitacion);
const mesillaDerecha = habitacion.zonas.find(
  (z) => z.id === "mesilla-derecha",
)!;
const lavabo = habitacion.zonas.find((z) => z.id === "lavabo")!;

describe("pasosOrdenados", () => {
  it("ordena por `orden`, aunque lleguen desordenados", () => {
    const revuelta = {
      ...habitacion,
      recorrido: [...habitacion.recorrido].reverse(),
    };
    expect(pasosOrdenados(revuelta).map((p) => p.orden)).toEqual([
      1, 2, 3, 4, 5, 6,
    ]);
  });
});

describe("avanzar y retroceder (criterios 2 y 7)", () => {
  it("de la descripción pasa al primer paso y del último al final", () => {
    expect(siguiente(DESCRIPCION, 4)).toBe(0);
    expect(siguiente(3, 4)).toBe(4);
    expect(esFinal(4, 4)).toBe(true);
  });

  it("del final no pasa", () => {
    expect(siguiente(4, 4)).toBe(4);
  });

  it("de la descripción no retrocede", () => {
    expect(anterior(0)).toBe(DESCRIPCION);
    expect(anterior(DESCRIPCION)).toBe(DESCRIPCION);
  });
});

describe("punto", () => {
  it("empieza por la descripción de la habitación (criterio 1)", () => {
    const inicio = punto(habitacion, pasos, DESCRIPCION);
    expect(inicio.titulo).toBe("Cómo es la habitación");
    expect(inicio.dicho).toBe(habitacion.descripcion_audio);
    expect(inicio.urgente).toBe(false);
  });

  it("dice el progreso y el texto del paso (criterio 2)", () => {
    const segundo = punto(habitacion, pasos, 1);
    expect(segundo.titulo).toBe("Paso 2 de 6");
    // El texto viene de la semilla tal cual: se cambia allí si no encaja.
    expect(segundo.dicho).toBe(`Paso 2 de 6. ${pasos[1].texto}`);
    expect(segundo.urgente).toBe(false);
    expect(segundo.zona).toBeNull();
  });

  it("un paso con riesgo es urgente (criterio 4)", () => {
    expect(punto(habitacion, pasos, 0).urgente).toBe(true);
    expect(punto(habitacion, pasos, 4).urgente).toBe(true);
    expect(punto(habitacion, pasos, 5).urgente).toBe(true);
  });

  it("no repite el riesgo: se dice el texto del paso tal cual", () => {
    const ducha = punto(habitacion, pasos, 5);
    expect(ducha.dicho).toBe(`Paso 6 de 6. ${pasos[5].texto}`);
  });

  it("un paso con zona trae la zona que hay que encontrar (criterio 5)", () => {
    expect(punto(habitacion, pasos, 2).zona).toEqual(mesillaDerecha);
    expect(punto(habitacion, pasos, 3).zona?.id).toBe("mesilla-izquierda");
  });

  it("tras el último paso, el final (criterio 8)", () => {
    const fin = punto(habitacion, pasos, 6);
    expect(fin.titulo).toBe("Fin del recorrido");
    expect(fin.dicho).toMatch(/^Fin del recorrido\./);
  });
});

describe("respuestaEtiqueta", () => {
  it("la zona correcta (criterio 5)", () => {
    expect(
      respuestaEtiqueta(
        { habitacion: "214", tipo: "zona", id: "mesilla-derecha" },
        habitacion,
        mesillaDerecha,
      ),
    ).toEqual({
      correcta: true,
      frase: "Correcto. Esta es la mesilla derecha.",
    });
  });

  it("otra zona dice cuál es y cuál hay que buscar (criterio 6)", () => {
    expect(
      respuestaEtiqueta(
        { habitacion: "214", tipo: "zona", id: "mesilla-izquierda" },
        habitacion,
        mesillaDerecha,
      ).frase,
    ).toBe("Esta es la mesilla izquierda. Busca la mesilla derecha.");
  });

  it("concuerda con el artículo de la zona", () => {
    expect(
      respuestaEtiqueta(
        { habitacion: "214", tipo: "zona", id: "escritorio" },
        habitacion,
        lavabo,
      ).frase,
    ).toBe("Este es el escritorio. Busca el lavabo.");
  });

  it("una etiqueta que no es de zona lo dice", () => {
    for (const etiqueta of [
      { habitacion: "214", tipo: "puerta", id: null } as const,
      { habitacion: "214", tipo: "paso", id: "cama-bano" } as const,
      { habitacion: "214", tipo: "zona", id: "no-existe" } as const,
    ]) {
      expect(respuestaEtiqueta(etiqueta, habitacion, mesillaDerecha)).toEqual({
        correcta: false,
        frase: "Esta etiqueta no es de una zona. Busca la mesilla derecha.",
      });
    }
  });

  it("de otra habitación no revela nada", () => {
    const { frase } = respuestaEtiqueta(
      { habitacion: "216", tipo: "zona", id: "mesilla-derecha" },
      habitacion,
      mesillaDerecha,
    );
    expect(frase).toBe(
      "Esta etiqueta no es de tu habitación. Busca la mesilla derecha.",
    );
    expect(frase).not.toContain("216");
  });
});
