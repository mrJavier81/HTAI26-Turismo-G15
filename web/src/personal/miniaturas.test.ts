// jsdom no tiene IndexedDB: se prueba el respaldo en memoria, que sigue las
// mismas reglas.

import { describe, expect, it } from "vitest";

import {
  borrarCapturas,
  guardarCaptura,
  leerCaptura,
  leerCapturas,
  leerHabitacionDe,
  recordarHabitacion,
  type CapturaLocal,
} from "./miniaturas";

function captura(
  intervencion_id: string,
  zona_id: string,
  fase: CapturaLocal["fase"] = "entrada",
): CapturaLocal {
  return {
    intervencion_id,
    fase,
    zona_id,
    miniatura: null,
    detecciones: [],
    guardada_en: "2026-11-28T10:00:00+01:00",
  };
}

describe("almacén local de capturas", () => {
  it("guarda, lee y sustituye la captura de una zona", async () => {
    await guardarCaptura(captura("int-a", "lavabo"));
    const nueva = {
      ...captura("int-a", "lavabo"),
      detecciones: [
        {
          clase: "vaso" as const,
          confianza: 1,
          posicion: { lateral: "derecha" as const, fondo: "detras" as const },
          cx: 5 / 6,
          cy: 1 / 6,
        },
      ],
    };
    await guardarCaptura(nueva);
    expect(await leerCaptura("int-a", "entrada", "lavabo")).toEqual(nueva);
    expect(await leerCapturas("int-a")).toHaveLength(1);
  });

  it("separa por fase y por intervención, y borra solo la indicada", async () => {
    await guardarCaptura(captura("int-b", "escritorio"));
    await guardarCaptura(captura("int-b", "escritorio", "salida"));
    await guardarCaptura(captura("int-c", "escritorio"));

    expect(await leerCapturas("int-b")).toHaveLength(2);
    expect(await leerCapturas("int-b", "salida")).toHaveLength(1);

    await borrarCapturas("int-b");
    expect(await leerCapturas("int-b")).toEqual([]);
    expect(await leerCaptura("int-c", "entrada", "escritorio")).not.toBeNull();
  });

  it("devuelve null si no hay captura", async () => {
    expect(await leerCaptura("int-z", "entrada", "lavabo")).toBeNull();
  });
});

describe("habitación de cada intervención", () => {
  it("se recuerda", () => {
    expect(leerHabitacionDe("int-x")).toBeNull();
    recordarHabitacion("int-x", "214");
    expect(leerHabitacionDe("int-x")).toBe("214");
  });
});
