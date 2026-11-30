// La lógica de «¿Qué hay aquí?» y «¿Dónde está…?» (SPEC-017).

import { describe, expect, it } from "vitest";

import { semilla } from "../api/semilla";
import type { Estado, ObjetoEstancia } from "../contrato/tipos";
import {
  agrupar,
  etiquetaDeBusqueda,
  FRASE_PASO,
  FRASE_ZONA_DESCONOCIDA,
  fraseAlLeer,
  fraseObjeto,
  fraseOtraHabitacion,
  rutaObjetosCon,
} from "./consulta";

const habitacion = semilla.habitaciones[0];

function objeto(
  clase: ObjetoEstancia["clase"],
  zona_id: string | null,
): ObjetoEstancia {
  return {
    id: `obj-${clase}`,
    clase,
    origen: "hotel",
    nivel: "importante",
    noche: false,
    zona_id,
    posicion: zona_id ? { lateral: "izquierda", fondo: "delante" } : null,
    cx: null,
    cy: null,
    texto: zona_id ? `${zona_id}, delante a la izquierda` : null,
    situacion: "en_su_sitio",
    nota: null,
    confirmado_en: null,
    confirmado_por: null,
  };
}

const ESTADO: Estado = {
  estancia_id: "est-demo",
  habitacion_id: "214",
  resumen_voz: "Habitación 214. Revisada hoy a las 11:42. Todo en su sitio.",
  ultima_intervencion: null,
  objetos: [objeto("mando", "mesilla-derecha")],
  frases_objeto: {
    "obj-mando":
      "El mando está en la mesilla derecha, delante a la izquierda. Confirmado hoy a las 11:42.",
  },
  frases_zona: {
    "mesilla-derecha": "Mesilla derecha: mando y botella.",
    "mesilla-izquierda": "Mesilla izquierda: no hay nada anotado.",
  },
};

describe("agrupar (criterio 1)", () => {
  it("pone las zonas dentro de su área y los objetos dentro de su zona, en el orden de la habitación", () => {
    const { areas, sinZona } = agrupar(habitacion, [
      objeto("mando", "mesilla-derecha"),
      objeto("vaso", "lavabo"),
      objeto("botella", "mesilla-derecha"),
    ]);

    expect(areas.map((area) => area.titulo)).toEqual(["Dormitorio", "Baño"]);
    expect(areas[0].zonas.map((grupo) => grupo.titulo)).toEqual([
      "Mesilla derecha",
      "Mesilla izquierda",
      "Escritorio",
    ]);
    expect(areas[0].zonas[0].objetos.map((o) => o.clase)).toEqual([
      "mando",
      "botella",
    ]);
    expect(areas[0].zonas[1].objetos).toEqual([]);
    expect(areas[1].zonas[0].objetos.map((o) => o.clase)).toEqual(["vaso"]);
    expect(sinZona).toEqual([]);
  });

  it("aparta los objetos sin zona o con una zona que no es de la habitación", () => {
    const { sinZona } = agrupar(habitacion, [
      objeto("libro", null),
      objeto("cepillo", "armario"),
    ]);

    expect(sinZona.map((o) => o.clase)).toEqual(["libro", "cepillo"]);
  });
});

describe("fraseObjeto (criterio 4)", () => {
  it("usa la frase del servidor", () => {
    expect(fraseObjeto(ESTADO, ESTADO.objetos[0])).toBe(
      "El mando está en la mesilla derecha, delante a la izquierda. Confirmado hoy a las 11:42.",
    );
  });

  it("si no llega, la ubicación del objeto", () => {
    expect(fraseObjeto(ESTADO, objeto("vaso", "lavabo"))).toBe(
      "lavabo, delante a la izquierda",
    );
  });
});

describe("fraseAlLeer", () => {
  it("criterio 2: una zona de su habitación dice lo que hay", () => {
    expect(
      fraseAlLeer(
        { habitacion: "214", tipo: "zona", id: "mesilla-derecha" },
        ESTADO,
      ),
    ).toBe("Mesilla derecha: mando y botella.");
  });

  it("criterio 3: una zona vacía lo dice", () => {
    expect(
      fraseAlLeer(
        { habitacion: "214", tipo: "zona", id: "mesilla-izquierda" },
        ESTADO,
      ),
    ).toBe("Mesilla izquierda: no hay nada anotado.");
  });

  it("criterio 7: una etiqueta de otra habitación no dice nada de ella", () => {
    const frase = fraseAlLeer(
      { habitacion: "216", tipo: "zona", id: "mesilla-derecha" },
      ESTADO,
    );

    expect(frase).toBe(
      "Esta etiqueta es de la habitación 216. Tu habitación es la 214.",
    );
    expect(frase).toBe(fraseOtraHabitacion("216", "214"));
    expect(frase).not.toContain("mando");
  });

  it("su puerta dice el resumen", () => {
    expect(
      fraseAlLeer({ habitacion: "214", tipo: "puerta", id: null }, ESTADO),
    ).toBe(ESTADO.resumen_voz);
  });

  it("una zona de paso o una zona que no existe lo dicen", () => {
    expect(
      fraseAlLeer({ habitacion: "214", tipo: "paso", id: "cama-bano" }, ESTADO),
    ).toBe(FRASE_PASO);
    expect(
      fraseAlLeer({ habitacion: "214", tipo: "zona", id: "armario" }, ESTADO),
    ).toBe(FRASE_ZONA_DESCONOCIDA);
  });
});

describe("llegar desde la cámara del sistema", () => {
  it("la ruta lleva la etiqueta y se recupera igual", () => {
    const ruta = rutaObjetosCon("/q/214/zona/mesilla-derecha");

    expect(ruta.startsWith("/huesped/objetos?etiqueta=")).toBe(true);
    expect(etiquetaDeBusqueda(ruta.slice(ruta.indexOf("?")))).toEqual({
      habitacion: "214",
      tipo: "zona",
      id: "mesilla-derecha",
    });
  });

  it("sin etiqueta o con una que no se entiende, nada", () => {
    expect(etiquetaDeBusqueda("")).toBeNull();
    expect(etiquetaDeBusqueda("?etiqueta=/otra/cosa")).toBeNull();
  });
});
