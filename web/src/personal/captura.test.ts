import { describe, expect, it } from "vitest";

import type { Deteccion, Habitacion } from "../contrato/tipos";
import { aTercio } from "../deteccion/tercios";
import {
  anadirManual,
  CASILLAS,
  cuerpoCaptura,
  fraseFaltan,
  fraseResultado,
  quitar,
  soloObjetos,
  textoDeteccion,
  textoPosicion,
  validarEtiqueta,
  zonasQueFaltan,
  type DeteccionObjeto,
} from "./captura";

const habitacion = {
  id: "214",
  zonas: [
    {
      id: "mesilla-derecha",
      nombre: "mesilla derecha",
      articulo: "la",
      area: "dormitorio",
    },
    {
      id: "mesilla-izquierda",
      nombre: "mesilla izquierda",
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
  ],
} as Habitacion;
const todas = habitacion.zonas.map((z) => z.id);
const mesilla = habitacion.zonas[0];

function deteccion(
  clase: Deteccion["clase"],
  confianza = 0.8,
  cx = 0.2,
  cy = 0.8,
): Deteccion {
  return { clase, confianza, posicion: aTercio(cx, cy), cx, cy };
}

describe("textoPosicion", () => {
  it("sigue la tabla del contrato, §4", () => {
    expect(textoPosicion({ lateral: "izquierda", fondo: "delante" })).toBe(
      "delante a la izquierda",
    );
    expect(textoPosicion({ lateral: "centro", fondo: "detras" })).toBe(
      "detrás, en el centro",
    );
    expect(textoPosicion({ lateral: "centro", fondo: "centro" })).toBe(
      "en el centro",
    );
    expect(textoPosicion({ lateral: "derecha", fondo: "centro" })).toBe(
      "a la derecha",
    );
  });
});

describe("CASILLAS", () => {
  it("son nueve, en orden de lectura, con su centro en su tercio", () => {
    expect(CASILLAS).toHaveLength(9);
    expect(CASILLAS[0].texto).toBe("detrás a la izquierda");
    expect(CASILLAS[4].texto).toBe("en el centro");
    expect(CASILLAS[8].texto).toBe("delante a la derecha");
    for (const casilla of CASILLAS) {
      expect(aTercio(casilla.cx, casilla.cy)).toEqual(casilla.posicion);
    }
  });
});

describe("soloObjetos", () => {
  it("quita los obstáculos y deja una detección por clase, la de más confianza", () => {
    const lista = soloObjetos([
      deteccion("mando", 0.5),
      deteccion("silla", 0.9),
      deteccion("mando", 0.7, 0.8, 0.2),
      deteccion("botella", 0.6),
    ]);
    expect(lista.map((d) => [d.clase, d.confianza])).toEqual([
      ["mando", 0.7],
      ["botella", 0.6],
    ]);
  });
});

describe("añadir y quitar", () => {
  it("añade con confianza 1 en el centro de la casilla", () => {
    const lista = anadirManual([], "vaso", CASILLAS[6]);
    expect(lista).toEqual([
      {
        clase: "vaso",
        confianza: 1,
        posicion: { lateral: "izquierda", fondo: "delante" },
        cx: 1 / 6,
        cy: 5 / 6,
      },
    ]);
  });

  it("si la clase ya estaba, la sustituye", () => {
    const inicial = soloObjetos([deteccion("mando"), deteccion("botella")]);
    const lista = anadirManual(inicial, "mando", CASILLAS[2]);
    expect(lista.map((d) => d.clase)).toEqual(["botella", "mando"]);
    expect(lista[1].posicion).toEqual({ lateral: "derecha", fondo: "detras" });
  });

  it("quita solo la clase indicada", () => {
    const inicial = soloObjetos([deteccion("mando"), deteccion("botella")]);
    expect(quitar(inicial, "mando").map((d) => d.clase)).toEqual(["botella"]);
  });
});

describe("cuerpoCaptura", () => {
  it("solo lleva los campos del contrato", () => {
    const conExtra = {
      ...deteccion("libro"),
      caja: { x: 0, y: 0, ancho: 1, alto: 1 },
      foto: "data:image/jpeg;base64,AAAA",
    } as DeteccionObjeto;
    const cuerpo = cuerpoCaptura([conExtra]);
    expect(Object.keys(cuerpo)).toEqual(["detecciones"]);
    expect(Object.keys(cuerpo.detecciones[0]).sort()).toEqual(
      ["clase", "confianza", "cx", "cy", "posicion"].sort(),
    );
    expect(JSON.stringify(cuerpo)).not.toContain("image");
  });
});

describe("frases", () => {
  it("dice la zona y lo que se ha visto", () => {
    expect(
      fraseResultado(mesilla, [deteccion("mando"), deteccion("botella")]),
    ).toBe("Mesilla derecha: mando y botella.");
    expect(
      fraseResultado(mesilla, [
        deteccion("mando"),
        deteccion("botella"),
        deteccion("cepillo"),
      ]),
    ).toBe("Mesilla derecha: mando, botella y cepillo de dientes.");
  });

  it("si no hay nada, lo dice", () => {
    expect(fraseResultado(mesilla, [deteccion("maleta")])).toBe(
      "Mesilla derecha: sin objetos.",
    );
  });

  it("describe una detección con su posición", () => {
    expect(textoDeteccion(soloObjetos([deteccion("telefono")])[0])).toBe(
      "Teléfono: delante a la izquierda",
    );
  });
});

describe("validarEtiqueta", () => {
  it("acepta una zona de la intervención", () => {
    const r = validarEtiqueta(
      { habitacion: "214", tipo: "zona", id: "mesilla-derecha" },
      habitacion,
      todas,
    );
    expect(r).toEqual({ valida: true, zona: mesilla });
  });

  it("rechaza otra habitación", () => {
    const r = validarEtiqueta(
      { habitacion: "215", tipo: "zona", id: "mesilla-derecha" },
      habitacion,
      todas,
    );
    expect(r.valida).toBe(false);
    if (!r.valida) expect(r.motivo).toContain("habitación 215");
  });

  it("rechaza la puerta y las zonas de paso", () => {
    for (const etiqueta of [
      { habitacion: "214", tipo: "puerta", id: null } as const,
      { habitacion: "214", tipo: "paso", id: "cama-bano" } as const,
    ]) {
      const r = validarEtiqueta(etiqueta, habitacion, todas);
      expect(r.valida).toBe(false);
    }
  });

  it("rechaza una zona que no existe o que no es de la intervención", () => {
    expect(
      validarEtiqueta(
        { habitacion: "214", tipo: "zona", id: "armario" },
        habitacion,
        todas,
      ).valida,
    ).toBe(false);
    expect(
      validarEtiqueta(
        { habitacion: "214", tipo: "zona", id: "lavabo" },
        habitacion,
        ["mesilla-derecha"],
      ).valida,
    ).toBe(false);
  });
});

describe("zonasQueFaltan", () => {
  it("lista las pendientes en el orden de la habitación", () => {
    const faltan = zonasQueFaltan(habitacion, todas, [
      "mesilla-izquierda",
      "mesilla-derecha",
    ]);
    expect(faltan.map((z) => z.id)).toEqual(["escritorio", "lavabo"]);
    expect(fraseFaltan(faltan)).toBe(
      "Faltan por capturar: escritorio y lavabo.",
    );
    expect(fraseFaltan(faltan.slice(1))).toBe("Falta por capturar: lavabo.");
    expect(fraseFaltan([])).toBe("Todas las zonas están capturadas.");
  });

  it("no cuenta las zonas que no son de la intervención", () => {
    expect(zonasQueFaltan(habitacion, ["lavabo"], ["lavabo"])).toEqual([]);
  });
});
