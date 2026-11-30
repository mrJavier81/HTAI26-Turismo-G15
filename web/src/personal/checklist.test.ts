// La lógica del checklist de la captura de salida (SPEC-011): estados con
// icono y palabra (criterio 6), anuncios (criterio 7), progreso (criterio 8) y
// el orden por zona con los imprescindibles primero.

import { describe, expect, it } from "vitest";

import type { ItemChecklist, Zona } from "../contrato/tipos";
import {
  agruparChecklist,
  altMiniatura,
  anuncioCaptura,
  cambios,
  ESTADO_ITEM,
  fraseCierre,
  fraseItem,
  fraseProgreso,
  hayQueRecolocar,
  resuelto,
  zonasPendientes,
  type EstadoItem,
} from "./checklist";

const mesilla: Zona = {
  id: "mesilla-derecha",
  nombre: "mesilla derecha",
  articulo: "la",
  area: "dormitorio",
};
const escritorio: Zona = {
  id: "escritorio",
  nombre: "escritorio",
  articulo: "el",
  area: "dormitorio",
};
const lavabo: Zona = {
  id: "lavabo",
  nombre: "lavabo",
  articulo: "el",
  area: "bano",
};
const zonas = [mesilla, escritorio, lavabo];

const ESTADOS: EstadoItem[] = [
  "pendiente",
  "ok",
  "movido",
  "falta",
  "hecho",
  "justificado",
];

function item(
  clase: ItemChecklist["clase"],
  zonaId: string,
  cambio: Partial<ItemChecklist> = {},
): ItemChecklist {
  return {
    objeto_id: `obj-${clase}`,
    clase,
    origen: "hotel",
    nivel: "importante",
    esperado: {
      zona_id: zonaId,
      posicion: { lateral: "izquierda", fondo: "delante" },
      texto: "delante a la izquierda",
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

const INSTRUCCION_MANDO =
  "Mando: está en el escritorio. Va en la mesilla derecha, delante a la izquierda.";

describe("estados del checklist", () => {
  it("cada estado tiene su icono y su palabra, y ninguno se repite (criterio 6)", () => {
    const iconos = ESTADOS.map((estado) => ESTADO_ITEM[estado].icono);
    const palabras = ESTADOS.map((estado) => ESTADO_ITEM[estado].palabra);

    expect(palabras).toEqual([
      "Pendiente",
      "En su sitio",
      "Movido",
      "Falta",
      "Confirmado a mano",
      "Justificado",
    ]);
    expect(iconos.every((icono) => icono.length > 0)).toBe(true);
    expect(new Set(iconos).size).toBe(ESTADOS.length);
  });

  it("solo hay que recolocar lo movido y lo que falta", () => {
    expect(
      ESTADOS.filter((estado) =>
        hayQueRecolocar(item("mando", mesilla.id, { estado })),
      ),
    ).toEqual(["movido", "falta"]);
  });
});

describe("progreso", () => {
  it("cuenta «en su sitio», «confirmado a mano» y «justificado» (criterio 8)", () => {
    expect(
      ESTADOS.filter((estado) =>
        resuelto(item("mando", mesilla.id, { estado })),
      ),
    ).toEqual(["ok", "hecho", "justificado"]);

    const items = [
      item("mando", mesilla.id, { estado: "ok" }),
      item("botella", mesilla.id, { estado: "hecho" }),
      item("telefono", escritorio.id, { estado: "justificado" }),
      item("vaso", lavabo.id, { estado: "movido" }),
      item("cepillo", lavabo.id, { estado: "falta" }),
      item("libro", escritorio.id),
    ];
    expect(fraseProgreso(items)).toBe("3 de 6 en su sitio");
  });

  it("recién fijada la referencia, nada está en su sitio", () => {
    expect(
      fraseProgreso([item("mando", mesilla.id), item("vaso", lavabo.id)]),
    ).toBe("0 de 2 en su sitio");
  });

  it("solo falta capturar las zonas con algún ítem pendiente", () => {
    const items = [
      item("vaso", lavabo.id),
      item("mando", mesilla.id, { estado: "ok" }),
      item("botella", mesilla.id, { estado: "movido" }),
    ];
    // El escritorio no tiene objetos que seguir: no hace falta su foto.
    expect(zonasPendientes(items, zonas).map((z) => z.id)).toEqual(["lavabo"]);
  });

  it("antes del cierre dice qué queda", () => {
    const resto =
      "Lo que no puedas dejar en su sitio se resuelve en el cierre.";
    expect(
      fraseCierre([item("mando", mesilla.id), item("vaso", lavabo.id)], zonas),
    ).toBe(`Faltan por capturar: mesilla derecha y lavabo. ${resto}`);
    expect(
      fraseCierre([item("mando", mesilla.id, { estado: "falta" })], zonas),
    ).toBe(resto);
    expect(
      fraseCierre(
        [
          item("mando", mesilla.id, { estado: "ok" }),
          item("vaso", lavabo.id, { estado: "justificado" }),
        ],
        zonas,
      ),
    ).toBe("Todo está en su sitio.");
  });
});

describe("orden del checklist", () => {
  it("agrupa por la zona esperada, en el orden de la habitación", () => {
    const grupos = agruparChecklist(
      [
        item("vaso", lavabo.id),
        item("mando", mesilla.id),
        item("telefono", escritorio.id),
      ],
      zonas,
    );
    expect(grupos.map((g) => g.zona?.id)).toEqual([
      "mesilla-derecha",
      "escritorio",
      "lavabo",
    ]);
  });

  it("dentro de la zona, los imprescindibles van primero", () => {
    const [grupo] = agruparChecklist(
      [
        item("mando", mesilla.id),
        item("libro", mesilla.id),
        item("botella", mesilla.id, { nivel: "imprescindible" }),
      ],
      zonas,
    );
    expect(grupo.items.map((i) => i.clase)).toEqual([
      "botella",
      "mando",
      "libro",
    ]);
  });

  it("un objeto movido a otra zona sigue en la zona donde debe estar", () => {
    const grupos = agruparChecklist(
      [
        item("mando", mesilla.id, {
          estado: "movido",
          visto: {
            zona_id: escritorio.id,
            posicion: { lateral: "centro", fondo: "centro" },
            texto: "escritorio, en el centro",
          },
        }),
      ],
      zonas,
    );
    expect(grupos.map((g) => g.zona?.id)).toEqual(["mesilla-derecha"]);
  });

  it("las zonas sin ítems no salen, y lo de una zona desconocida va al final", () => {
    const grupos = agruparChecklist(
      [item("vaso", "terraza"), item("mando", mesilla.id)],
      zonas,
    );
    expect(grupos.map((g) => g.zona?.id ?? null)).toEqual([
      "mesilla-derecha",
      null,
    ]);
  });
});

describe("anuncios", () => {
  it("un ítem en su sitio se dice con su nombre y su estado (criterio 7)", () => {
    expect(fraseItem(item("mando", mesilla.id, { estado: "ok" }))).toBe(
      "Mando: en su sitio.",
    );
    expect(fraseItem(item("cepillo", lavabo.id, { estado: "hecho" }))).toBe(
      "Cepillo de dientes: confirmado a mano.",
    );
  });

  it("de lo movido y lo que falta se dice la instrucción del servidor", () => {
    expect(
      fraseItem(
        item("mando", mesilla.id, {
          estado: "movido",
          instruccion: INSTRUCCION_MANDO,
        }),
      ),
    ).toBe(INSTRUCCION_MANDO);
    // Sin instrucción, al menos el estado.
    expect(fraseItem(item("vaso", lavabo.id, { estado: "falta" }))).toBe(
      "Vaso: falta.",
    );
  });

  it("solo cambian los ítems con otro estado u otra instrucción", () => {
    const antes = [
      item("mando", mesilla.id, {
        estado: "movido",
        instruccion: "Mando: está a la derecha. Va delante a la izquierda.",
      }),
      item("botella", mesilla.id),
      item("vaso", lavabo.id, { estado: "ok" }),
    ];
    const despues = [
      item("mando", mesilla.id, {
        estado: "movido",
        instruccion: INSTRUCCION_MANDO,
      }),
      item("botella", mesilla.id, { estado: "ok" }),
      item("vaso", lavabo.id, { estado: "ok" }),
    ];
    expect(cambios(antes, despues).map((i) => i.clase)).toEqual([
      "mando",
      "botella",
    ]);
  });

  it("tras capturar una zona, anuncia cada cambio y el progreso (criterio 7)", () => {
    const antes = [
      item("mando", mesilla.id),
      item("botella", mesilla.id),
      item("vaso", lavabo.id),
    ];
    const despues = [
      item("mando", mesilla.id, {
        estado: "movido",
        instruccion: INSTRUCCION_MANDO,
      }),
      item("botella", mesilla.id, { estado: "ok" }),
      item("vaso", lavabo.id),
    ];
    expect(anuncioCaptura(mesilla, antes, despues)).toBe(
      `${INSTRUCCION_MANDO} Botella: en su sitio. 1 de 3 en su sitio.`,
    );
  });

  it("anuncia primero los imprescindibles, como en la pantalla", () => {
    const antes = [
      item("mando", mesilla.id),
      item("botella", mesilla.id, { nivel: "imprescindible" }),
    ];
    const despues = [
      item("mando", mesilla.id, { estado: "ok" }),
      item("botella", mesilla.id, { nivel: "imprescindible", estado: "ok" }),
    ];
    expect(anuncioCaptura(mesilla, antes, despues)).toBe(
      "Botella: en su sitio. Mando: en su sitio. 2 de 2 en su sitio.",
    );
  });

  it("al recolocar y repetir la foto, anuncia «Mando: en su sitio»", () => {
    const antes = [
      item("mando", mesilla.id, {
        estado: "movido",
        instruccion: INSTRUCCION_MANDO,
      }),
    ];
    const despues = [item("mando", mesilla.id, { estado: "ok" })];
    expect(anuncioCaptura(mesilla, antes, despues)).toBe(
      "Mando: en su sitio. 1 de 1 en su sitio.",
    );
  });

  it("si la foto no cambia nada, también lo dice", () => {
    const items = [item("mando", mesilla.id, { estado: "ok" })];
    expect(anuncioCaptura(mesilla, items, items)).toBe(
      "Mesilla derecha: sin cambios. 1 de 1 en su sitio.",
    );
  });
});

describe("miniatura de entrada", () => {
  it("el texto alternativo dice de qué zona es", () => {
    expect(altMiniatura(mesilla)).toBe("Foto de entrada de la mesilla derecha");
    expect(altMiniatura(escritorio)).toBe("Foto de entrada del escritorio");
  });
});
