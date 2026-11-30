// La lógica de mantenimiento (SPEC-022): elegir las zonas (criterio 1), las
// dos acciones (criterios 5 y 6) y que limpieza no cambia (criterio 9).

import { describe, expect, it } from "vitest";

import type { ItemChecklist, Zona } from "../contrato/tipos";
import { anuncioConfirmacion, MOTIVOS, palabraEstado } from "./confirmaciones";
import {
  admiteAccionesDeMantenimiento,
  cuerpoIntervencion,
  cuerpoNoDisponible,
  cuerpoSustituido,
  eligeZonas,
  LARGO_NOTA,
  motivosDe,
} from "./mantenimiento";

const zonas: Zona[] = [
  {
    id: "mesilla-derecha",
    nombre: "mesilla derecha",
    articulo: "la",
    area: "dormitorio",
  },
  {
    id: "escritorio",
    nombre: "escritorio",
    articulo: "el",
    area: "dormitorio",
  },
  { id: "lavabo", nombre: "lavabo", articulo: "el", area: "bano" },
];

function item(cambio: Partial<ItemChecklist> = {}): ItemChecklist {
  return {
    objeto_id: "obj-telefono",
    clase: "telefono",
    origen: "hotel",
    nivel: "importante",
    esperado: {
      zona_id: "escritorio",
      posicion: { lateral: "izquierda", fondo: "centro" },
      texto: "escritorio, a la izquierda",
    },
    estado: "pendiente",
    visto: null,
    instruccion: null,
    motivo: null,
    nueva_zona_id: null,
    nota: null,
    ...cambio,
  };
}

describe("elegir las zonas (criterio 1)", () => {
  it("solo mantenimiento elige zonas", () => {
    expect(eligeZonas("mantenimiento")).toBe(true);
    expect(eligeZonas("limpieza")).toBe(false);
    expect(eligeZonas("recepcion")).toBe(false);
    expect(eligeZonas(null)).toBe(false);
  });

  it("manda las zonas elegidas en el orden de la habitación", () => {
    const elegidas = new Set(["lavabo", "mesilla-derecha"]);

    expect(cuerpoIntervencion(elegidas, zonas)).toEqual({
      zonas: ["mesilla-derecha", "lavabo"],
    });
  });

  it("no manda una zona que la habitación no tiene", () => {
    expect(cuerpoIntervencion(new Set(["sofa", "lavabo"]), zonas)).toEqual({
      zonas: ["lavabo"],
    });
  });
});

describe("las dos acciones de mantenimiento", () => {
  it("«Sustituido» es un justificado con motivo sustituido y sin zona (criterio 5)", () => {
    expect(cuerpoSustituido(item())).toEqual({
      objeto_id: "obj-telefono",
      tipo: "justificado",
      motivo: "sustituido",
      nueva_zona_id: null,
    });
  });

  it("«No disponible» es un justificado con motivo en_reparacion y su nota (criterio 6)", () => {
    expect(cuerpoNoDisponible(item(), "  vuelve mañana ")).toEqual({
      objeto_id: "obj-telefono",
      tipo: "justificado",
      motivo: "en_reparacion",
      nueva_zona_id: null,
      nota: "vuelve mañana",
    });
  });

  it("la nota es opcional: vacía no se manda", () => {
    expect(cuerpoNoDisponible(item(), "   ").nota).toBeNull();
  });

  it("la nota no pasa de lo que admite el contrato", () => {
    const nota = cuerpoNoDisponible(item(), "x".repeat(200)).nota;

    expect(nota).toHaveLength(LARGO_NOTA);
  });

  it.each(["pendiente", "ok", "movido", "falta"] as const)(
    "las lleva un objeto del hotel en estado %s",
    (estado) => {
      expect(
        admiteAccionesDeMantenimiento(item({ estado }), "mantenimiento"),
      ).toBe(true);
    },
  );

  it.each(["hecho", "justificado"] as const)(
    "no las lleva un objeto ya confirmado a mano (%s)",
    (estado) => {
      expect(
        admiteAccionesDeMantenimiento(item({ estado }), "mantenimiento"),
      ).toBe(false);
    },
  );

  it("no las lleva un objeto personal", () => {
    expect(
      admiteAccionesDeMantenimiento(
        item({ origen: "personal" }),
        "mantenimiento",
      ),
    ).toBe(false);
  });

  it("en mantenimiento, «Cambio justificado» no repite sus dos acciones", () => {
    expect(motivosDe("mantenimiento").map((datos) => datos.motivo)).toEqual([
      "retirado_para_lavar",
      "colgado_guardado",
      "apartado_del_paso",
    ]);
  });

  it("mantenimiento llama «no disponible» a lo que retira", () => {
    const retirado = item({
      estado: "justificado",
      motivo: "en_reparacion",
      nota: "vuelve mañana",
    });

    expect(palabraEstado(retirado, "mantenimiento")).toBe(
      "Justificado: no disponible",
    );
    expect(anuncioConfirmacion(retirado, [retirado], "mantenimiento")).toBe(
      "Teléfono: justificado, no disponible. 1 de 1 en su sitio.",
    );
  });
});

describe("limpieza no cambia (criterio 9)", () => {
  it("no lleva las acciones de mantenimiento en ningún estado", () => {
    for (const estado of ["pendiente", "ok", "movido", "falta"] as const) {
      expect(admiteAccionesDeMantenimiento(item({ estado }), "limpieza")).toBe(
        false,
      );
    }
  });

  it("conserva los cinco motivos de «Cambio justificado»", () => {
    expect(motivosDe("limpieza")).toBe(MOTIVOS);
    expect(MOTIVOS).toHaveLength(5);
  });

  it("sigue llamando «en reparación» a su motivo", () => {
    const retirado = item({ estado: "justificado", motivo: "en_reparacion" });

    expect(palabraEstado(retirado)).toBe("Justificado: en reparación");
    expect(palabraEstado(retirado, "limpieza")).toBe(
      "Justificado: en reparación",
    );
  });
});
