import { describe, expect, it } from "vitest";

import type {
  Ficha,
  Habitacion,
  Intervencion,
  Nivel,
  ObjetoEstancia,
  Zona,
} from "../contrato/tipos";
import {
  agruparPorZona,
  anuncioFicha,
  conMayuscula,
  contar,
  esReservado,
  imprescindiblesSinLocalizar,
  rutaIntervencion,
} from "./ficha";

const ZONAS: Zona[] = [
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
];

function objeto(
  id: string,
  nivel: Nivel,
  zona_id: string | null,
  origen: "hotel" | "personal" = "hotel",
): ObjetoEstancia {
  return {
    id,
    clase: "mando",
    origen,
    nivel,
    noche: false,
    zona_id,
    posicion: null,
    cx: null,
    cy: null,
    texto: null,
    situacion: "sin_confirmar",
    nota: null,
    confirmado_en: null,
    confirmado_por: null,
  };
}

/** Un objeto personal como le llega a mantenimiento (contrato, §7). */
function reservado(id: string, zona_id: string | null): ObjetoEstancia {
  return {
    id,
    origen: "personal",
    zona_id,
    situacion: "sin_confirmar",
  } as ObjetoEstancia;
}

function ficha(cambios: Partial<Ficha> = {}): Ficha {
  return {
    habitacion_id: "214",
    estancia_id: "est-demo",
    insignias: { imprescindibles: 0, pasos_despejados: 2, avisar_antes: true },
    objetos: [],
    pasos: [],
    no_tocar: [],
    intervencion_abierta: null,
    ...cambios,
  };
}

function intervencion(fase: Intervencion["fase"]): Intervencion {
  return {
    id: "int-1",
    estancia_id: "est-demo",
    rol: "limpieza",
    fase,
    zonas: ["mesilla-derecha"],
    zonas_capturadas: [],
    iniciada_en: "2026-12-04T11:00:00+01:00",
    cerrada_en: null,
  };
}

const ids = (objetos: ObjetoEstancia[]) => objetos.map((o) => o.id);

describe("agruparPorZona", () => {
  it("agrupa por zona en el orden de la habitación (criterio 3)", () => {
    const grupos = agruparPorZona(
      ficha({
        objetos: [
          objeto("vaso", "importante", "lavabo"),
          objeto("mando", "importante", "mesilla-derecha"),
          objeto("telefono", "importante", "escritorio"),
        ],
      }),
      ZONAS,
    );

    expect(grupos.map((g) => g.zona?.id)).toEqual([
      "mesilla-derecha",
      "escritorio",
      "lavabo",
    ]);
    expect(ids(grupos[0].objetos)).toEqual(["mando"]);
  });

  it("pone los imprescindibles primero dentro de cada zona (criterio 3)", () => {
    const [grupo] = agruparPorZona(
      ficha({
        objetos: [
          objeto("mando", "importante", "mesilla-derecha"),
          objeto("botella", "imprescindible", "mesilla-derecha", "personal"),
          objeto("libro", "importante", "mesilla-derecha", "personal"),
        ],
      }),
      ZONAS,
    );

    expect(ids(grupo.objetos)).toEqual(["botella", "mando", "libro"]);
  });

  it("no saca los secundarios (criterio 5)", () => {
    const grupos = agruparPorZona(
      ficha({
        objetos: [
          objeto("mando", "importante", "mesilla-derecha"),
          objeto("libro", "secundario", "mesilla-derecha", "personal"),
          objeto("vaso", "secundario", "lavabo"),
        ],
      }),
      ZONAS,
    );

    expect(grupos).toHaveLength(1);
    expect(ids(grupos[0].objetos)).toEqual(["mando"]);
  });

  it("marca las zonas de no_tocar y las saca aunque estén vacías (criterio 6)", () => {
    const grupos = agruparPorZona(
      ficha({
        objetos: [objeto("mando", "importante", "mesilla-derecha")],
        no_tocar: ["mesilla-izquierda"],
      }),
      ZONAS,
    );

    expect(
      grupos.map((g) => [g.zona?.id, g.noTocar, g.objetos.length]),
    ).toEqual([
      ["mesilla-derecha", false, 1],
      ["mesilla-izquierda", true, 0],
    ]);
  });

  it("deja los objetos personales sin clase después de los demás (criterio 6)", () => {
    const [grupo] = agruparPorZona(
      ficha({
        objetos: [
          reservado("personal-1", "mesilla-derecha"),
          objeto("mando", "importante", "mesilla-derecha"),
        ],
      }),
      ZONAS,
    );

    expect(ids(grupo.objetos)).toEqual(["mando", "personal-1"]);
  });

  it("junta al final lo que no tiene una zona de la habitación", () => {
    const grupos = agruparPorZona(
      ficha({
        objetos: [
          objeto("botella", "imprescindible", null, "personal"),
          objeto("mando", "importante", "mesilla-derecha"),
          objeto("raro", "importante", "terraza"),
        ],
      }),
      ZONAS,
    );

    expect(grupos.map((g) => g.zona?.id ?? null)).toEqual([
      "mesilla-derecha",
      null,
    ]);
    expect(ids(grupos[1].objetos)).toEqual(["botella", "raro"]);
  });

  it("sin objetos ni zonas «no tocar», no saca ningún grupo", () => {
    expect(agruparPorZona(ficha(), ZONAS)).toEqual([]);
  });
});

describe("esReservado", () => {
  it("es reservado el objeto personal que llega sin clase", () => {
    expect(esReservado(reservado("personal-1", "lavabo"))).toBe(true);
    expect(esReservado(objeto("botella", "imprescindible", "lavabo"))).toBe(
      false,
    );
  });
});

describe("imprescindiblesSinLocalizar", () => {
  it("antes de la captura de entrada, cuenta los de la insignia que no salen", () => {
    const sinCaptura = ficha({
      insignias: {
        imprescindibles: 1,
        pasos_despejados: 2,
        avisar_antes: true,
      },
      objetos: [objeto("mando", "importante", "mesilla-derecha")],
    });

    expect(imprescindiblesSinLocalizar(sinCaptura)).toBe(1);
  });

  it("cuando la captura los ve, ya no falta ninguno", () => {
    const conCaptura = ficha({
      insignias: {
        imprescindibles: 1,
        pasos_despejados: 2,
        avisar_antes: true,
      },
      objetos: [objeto("botella", "imprescindible", "mesilla-derecha")],
    });

    expect(imprescindiblesSinLocalizar(conCaptura)).toBe(0);
  });

  it("para mantenimiento, los personales sin clase cuentan como localizados", () => {
    const mantenimiento = ficha({
      insignias: {
        imprescindibles: 1,
        pasos_despejados: 2,
        avisar_antes: true,
      },
      objetos: [reservado("personal-1", "mesilla-derecha")],
    });

    expect(imprescindiblesSinLocalizar(mantenimiento)).toBe(0);
  });
});

describe("rutaIntervencion", () => {
  it("lleva a la entrada o a la salida según la fase (criterio 8)", () => {
    expect(rutaIntervencion(intervencion("entrada"))).toBe(
      "/personal/intervencion/int-1/entrada",
    );
    expect(rutaIntervencion(intervencion("salida"))).toBe(
      "/personal/intervencion/int-1/salida",
    );
  });

  it("una intervención cerrada no lleva a ninguna parte", () => {
    expect(rutaIntervencion(intervencion("cerrada"))).toBeNull();
  });
});

describe("anuncioFicha", () => {
  const habitacion = { id: "214", nombre: "Habitación 214" } as Habitacion;
  const resumen = {
    imprescindibles: 1,
    pasos_despejados: 2,
    avisar_antes: true,
  };

  it("dice la habitación y el mismo resumen que se ve arriba", () => {
    expect(anuncioFicha(habitacion, ficha({ insignias: resumen }))).toBe(
      "Ficha de la habitación 214: 1 imprescindible, 2 zonas de paso, avisar antes de entrar.",
    );
  });

  it("sin «avisar antes», no lo dice", () => {
    expect(
      anuncioFicha(
        habitacion,
        ficha({ insignias: { ...resumen, avisar_antes: false } }),
      ),
    ).toBe("Ficha de la habitación 214: 1 imprescindible, 2 zonas de paso.");
  });

  it("avisa de la intervención abierta y de su fase", () => {
    expect(
      anuncioFicha(
        habitacion,
        ficha({
          insignias: resumen,
          intervencion_abierta: intervencion("salida"),
        }),
      ),
    ).toMatch(/ Hay una intervención abierta, en la captura de salida\.$/);
  });

  it("sin estancia activa, dice que no tiene Mi Sitio", () => {
    expect(anuncioFicha(habitacion, ficha({ estancia_id: null }))).toBe(
      "Habitación 214. Esta habitación no tiene Mi Sitio.",
    );
  });

  it("si se llega leyendo un QR, empieza por «Etiqueta leída.»", () => {
    expect(anuncioFicha(habitacion, ficha({ insignias: resumen }), true)).toBe(
      "Etiqueta leída. Ficha de la habitación 214: 1 imprescindible, 2 zonas de paso, avisar antes de entrar.",
    );
    expect(anuncioFicha(habitacion, ficha({ estancia_id: null }), true)).toBe(
      "Etiqueta leída. Habitación 214. Esta habitación no tiene Mi Sitio.",
    );
  });
});

describe("conMayuscula", () => {
  it("pone en mayúscula solo la primera letra", () => {
    expect(conMayuscula("mesilla derecha")).toBe("Mesilla derecha");
    expect(conMayuscula("")).toBe("");
  });
});

describe("contar", () => {
  it("usa el singular solo con uno", () => {
    expect(contar(1, "imprescindible", "imprescindibles")).toBe(
      "1 imprescindible",
    );
    expect(contar(0, "imprescindible", "imprescindibles")).toBe(
      "0 imprescindibles",
    );
    expect(contar(2, "zona de paso", "zonas de paso")).toBe("2 zonas de paso");
  });
});
