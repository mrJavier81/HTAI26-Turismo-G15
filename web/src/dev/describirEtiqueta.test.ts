import { describe, expect, it } from "vitest";

import { describirEtiqueta } from "./describirEtiqueta";

describe("describirEtiqueta", () => {
  it("nombra la puerta", () => {
    expect(
      describirEtiqueta({ habitacion: "214", tipo: "puerta", id: null }),
    ).toBe("Habitación 214, puerta");
  });

  it("usa el nombre de la zona y del paso de la semilla", () => {
    expect(
      describirEtiqueta({
        habitacion: "214",
        tipo: "zona",
        id: "mesilla-derecha",
      }),
    ).toBe("Habitación 214, zona mesilla derecha");
    expect(
      describirEtiqueta({ habitacion: "214", tipo: "paso", id: "cama-bano" }),
    ).toBe("Habitación 214, paso de la cama al baño");
  });

  it("con una habitación que no está en la semilla, dice el id", () => {
    expect(
      describirEtiqueta({ habitacion: "999", tipo: "zona", id: "armario" }),
    ).toBe("Habitación 999, zona armario");
  });
});
