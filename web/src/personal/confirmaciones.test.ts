// La lógica de las confirmaciones y el cierre (SPEC-012): los cinco motivos y
// cuáles piden zona (criterio 2), los importantes que necesitan motivo
// (criterio 6) y lo que se anuncia.

import { describe, expect, it } from "vitest";

import type {
  Aviso,
  Checklist,
  ItemChecklist,
  Motivo,
  PasoChecklist,
  Zona,
} from "../contrato/tipos";
import {
  anuncioBloqueos,
  anuncioCerrada,
  anuncioConfirmacion,
  anuncioPaso,
  anuncioSinMotivo,
  cuerpoCerrar,
  errorSinMotivo,
  ESTADO_PASO,
  MOTIVOS,
  MOTIVOS_PENDIENTE,
  palabraEstado,
  palabraPaso,
  pasoSinDespejar,
  pidenMotivo,
  preguntaMotivo,
  sinMotivo,
  zonaNueva,
  zonasNuevas,
} from "./confirmaciones";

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

function checklist(
  items: ItemChecklist[],
  requiereMotivo: string[] = [],
): Checklist {
  return {
    intervencion: {
      id: "int-1",
      estancia_id: "est-demo",
      rol: "limpieza",
      fase: "salida",
      zonas: zonas.map((zona) => zona.id),
      zonas_capturadas: [],
      iniciada_en: "2026-12-03T10:00:00+00:00",
      cerrada_en: null,
    },
    items,
    pasos: [],
    puede_cerrar: false,
    bloqueos: [],
    requiere_motivo: requiereMotivo,
  };
}

describe("cambio justificado", () => {
  it("son los cinco motivos de la spec, con su texto y su icono", () => {
    expect(MOTIVOS.map(({ motivo, texto }) => [motivo, texto])).toEqual([
      ["retirado_para_lavar", "Retirado para lavar"],
      ["colgado_guardado", "Colgado o guardado"],
      ["apartado_del_paso", "Apartado del paso"],
      ["en_reparacion", "En reparación"],
      ["sustituido", "Sustituido"],
    ]);
    const iconos = MOTIVOS.map((datos) => datos.icono);
    expect(iconos.every((icono) => icono.length > 0)).toBe(true);
    expect(new Set(iconos).size).toBe(MOTIVOS.length);
  });

  it("«Apartado del paso» pide la zona nueva; «Colgado o guardado» la deja elegir (criterio 2)", () => {
    const pide = Object.fromEntries(
      MOTIVOS.map(({ motivo, zona }) => [motivo, zona]),
    ) as Record<Motivo, string>;

    expect(pide).toEqual({
      retirado_para_lavar: "no",
      colgado_guardado: "opcional",
      apartado_del_paso: "si",
      en_reparacion: "no",
      sustituido: "no",
    });
  });

  it("la zona nueva se elige entre las demás zonas de la habitación", () => {
    expect(
      zonasNuevas(item("mando", mesilla.id), zonas).map((z) => z.id),
    ).toEqual(["escritorio", "lavabo"]);
  });

  it("el estado lleva su motivo: «Justificado: retirado para lavar» (criterio 2)", () => {
    expect(
      palabraEstado(
        item("vaso", lavabo.id, {
          estado: "justificado",
          motivo: "retirado_para_lavar",
        }),
      ),
    ).toBe("Justificado: retirado para lavar");
    expect(palabraEstado(item("vaso", lavabo.id, { estado: "hecho" }))).toBe(
      "Confirmado a mano",
    );
    expect(palabraEstado(item("vaso", lavabo.id, { estado: "falta" }))).toBe(
      "Falta",
    );
  });

  it("la zona nueva solo cuenta en un ítem justificado", () => {
    const apartado = item("libro", mesilla.id, {
      estado: "justificado",
      motivo: "apartado_del_paso",
      nueva_zona_id: "escritorio",
    });
    expect(zonaNueva(apartado, zonas)).toBe(escritorio);
    expect(zonaNueva({ ...apartado, nueva_zona_id: null }, zonas)).toBeNull();
    expect(zonaNueva({ ...apartado, estado: "hecho" }, zonas)).toBeNull();
  });
});

describe("zonas de paso", () => {
  it("cada estado tiene su icono y su palabra", () => {
    expect(Object.values(ESTADO_PASO).map(({ palabra }) => palabra)).toEqual([
      "Pendiente",
      "Despejado",
      "Con obstáculo",
    ]);
    expect(
      new Set(Object.values(ESTADO_PASO).map(({ icono }) => icono)).size,
    ).toBe(3);
  });

  it("con obstáculo, dice cuál si se sabe", () => {
    expect(palabraPaso(paso({ estado: "despejado" }))).toBe("Despejado");
    expect(palabraPaso(paso({ estado: "obstaculo" }))).toBe("Con obstáculo");
    expect(
      palabraPaso(
        paso({ estado: "obstaculo", obstaculos: ["maleta", "silla"] }),
      ),
    ).toBe("Con obstáculo: maleta y silla");
  });

  it("solo la despejada se queda sin botón", () => {
    expect(pasoSinDespejar(paso())).toBe(true);
    expect(pasoSinDespejar(paso({ estado: "obstaculo" }))).toBe(true);
    expect(pasoSinDespejar(paso({ estado: "despejado" }))).toBe(false);
  });
});

describe("importantes sin resolver", () => {
  const mando = item("mando", mesilla.id, { estado: "falta" });
  const vaso = item("vaso", lavabo.id);
  const telefono = item("telefono", escritorio.id, { estado: "ok" });
  const lista = checklist([mando, telefono, vaso], ["obj-vaso", "obj-mando"]);

  it("la lista corta es la de la spec", () => {
    expect(MOTIVOS_PENDIENTE).toEqual([
      "No lo encuentro",
      "El huésped se lo ha llevado",
      "Otro",
    ]);
  });

  it("piden motivo los que dice el servidor, en el orden del checklist (criterio 6)", () => {
    expect(pidenMotivo(lista).map((i) => i.clase)).toEqual(["mando", "vaso"]);
    expect(pidenMotivo(checklist([mando, vaso]))).toEqual([]);
  });

  it("dice a cuáles les falta el motivo", () => {
    expect(sinMotivo(lista, {}).map((i) => i.clase)).toEqual(["mando", "vaso"]);
    expect(
      sinMotivo(lista, { "obj-mando": "No lo encuentro" }).map((i) => i.clase),
    ).toEqual(["vaso"]);
    expect(
      sinMotivo(lista, { "obj-mando": "Otro", "obj-vaso": "Otro" }),
    ).toEqual([]);
  });

  it("al cerrar solo se mandan los motivos de lo que sigue sin resolver", () => {
    expect(
      cuerpoCerrar(lista, {
        "obj-mando": "No lo encuentro",
        "obj-vaso": "El huésped se lo ha llevado",
        // Se eligió motivo y después se resolvió con «Hecho».
        "obj-telefono": "Otro",
      }),
    ).toEqual({
      motivos: {
        "obj-mando": "No lo encuentro",
        "obj-vaso": "El huésped se lo ha llevado",
      },
    });
    expect(cuerpoCerrar(checklist([telefono]), {})).toEqual({ motivos: {} });
  });

  it("la pregunta y el error nombran el objeto y dicen cómo arreglarlo", () => {
    expect(preguntaMotivo(mando)).toBe(
      "Mando: ¿por qué se queda sin resolver?",
    );
    expect(errorSinMotivo(item("botella", mesilla.id))).toBe(
      "Elige por qué la botella se queda sin resolver, o resuélvelo arriba con «Hecho» o «Cambio justificado».",
    );
  });
});

describe("anuncios", () => {
  it("tras una confirmación: el objeto, su estado y el progreso", () => {
    const botella = item("botella", mesilla.id, { estado: "hecho" });
    const vaso = item("vaso", lavabo.id, {
      estado: "justificado",
      motivo: "retirado_para_lavar",
    });
    const items = [botella, vaso, item("mando", mesilla.id)];

    expect(anuncioConfirmacion(botella, items)).toBe(
      "Botella: confirmado a mano. 2 de 3 en su sitio.",
    );
    expect(anuncioConfirmacion(vaso, items)).toBe(
      "Vaso: justificado, retirado para lavar. 2 de 3 en su sitio.",
    );
  });

  it("tras despejar una zona de paso", () => {
    expect(anuncioPaso(paso({ estado: "despejado" }))).toBe(
      "De la cama al baño: despejado.",
    );
  });

  it("los bloqueos se anuncian con las frases del servidor, sin tocarlas (criterio 4)", () => {
    expect(
      anuncioBloqueos([
        "Falta confirmar la botella (imprescindible).",
        "Falta confirmar la zona de paso de la cama al baño.",
      ]),
    ).toBe(
      "Todavía no se puede cerrar la habitación. Falta confirmar la botella (imprescindible). Falta confirmar la zona de paso de la cama al baño.",
    );
  });

  it("sin motivo, dice de qué objetos falta", () => {
    expect(
      anuncioSinMotivo([item("mando", mesilla.id), item("vaso", lavabo.id)]),
    ).toBe(
      "Todavía no se puede cerrar la habitación. Falta elegir un motivo: mando y vaso.",
    );
  });

  it("al cerrar, el aviso del servidor va literal (criterio 7)", () => {
    const aviso: Aviso = {
      id: "av-1",
      estancia_id: "est-demo",
      fecha: "2026-12-03T10:42:00+00:00",
      tipo: "intervencion_cerrada",
      texto:
        "Limpieza terminada a las 11:42. Todo en su sitio salvo: el vaso se ha retirado para lavar.",
      se_puede_deshacer: false,
    };
    expect(anuncioCerrada(aviso)).toBe(
      "Aviso enviado al huésped. Limpieza terminada a las 11:42. Todo en su sitio salvo: el vaso se ha retirado para lavar.",
    );
  });
});
