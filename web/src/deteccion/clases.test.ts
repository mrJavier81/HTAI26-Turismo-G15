import { describe, expect, it } from "vitest";

import {
  COCO_A_CLASE,
  NOMBRES_COCO,
  claseDeIndiceCoco,
  type NombreCoco,
} from "./clases";

const indice = (nombre: NombreCoco) => NOMBRES_COCO.indexOf(nombre);

describe("clases de COCO", () => {
  it("son las 80 de COCO, con los índices que da el modelo", () => {
    expect(NOMBRES_COCO).toHaveLength(80);
    expect(indice("person")).toBe(0);
    expect(indice("remote")).toBe(65);
    expect(indice("cell phone")).toBe(67);
    expect(indice("toothbrush")).toBe(79);
  });

  it("traduce las diez de la spec a nuestras clases", () => {
    expect(claseDeIndiceCoco(indice("remote"))).toBe("mando");
    expect(claseDeIndiceCoco(indice("cell phone"))).toBe("telefono");
    expect(claseDeIndiceCoco(indice("bottle"))).toBe("botella");
    expect(claseDeIndiceCoco(indice("cup"))).toBe("vaso");
    expect(claseDeIndiceCoco(indice("toothbrush"))).toBe("cepillo");
    expect(claseDeIndiceCoco(indice("book"))).toBe("libro");
    expect(claseDeIndiceCoco(indice("chair"))).toBe("silla");
    expect(claseDeIndiceCoco(indice("suitcase"))).toBe("maleta");
    expect(claseDeIndiceCoco(indice("backpack"))).toBe("mochila");
    expect(claseDeIndiceCoco(indice("handbag"))).toBe("bolso");
  });

  it("deja fuera a las personas, los portátiles y el resto", () => {
    expect(claseDeIndiceCoco(indice("person"))).toBeNull();
    expect(claseDeIndiceCoco(indice("laptop"))).toBeNull();
    expect(claseDeIndiceCoco(indice("wine glass"))).toBeNull();
    const usadas = NOMBRES_COCO.filter((_, i) => claseDeIndiceCoco(i) !== null);
    expect(usadas).toHaveLength(10);
  });

  it("todas las claves de la tabla existen en COCO", () => {
    for (const nombre of Object.keys(COCO_A_CLASE)) {
      expect(NOMBRES_COCO).toContain(nombre);
    }
  });

  it("un índice fuera de rango no es ninguna clase", () => {
    expect(claseDeIndiceCoco(-1)).toBeNull();
    expect(claseDeIndiceCoco(80)).toBeNull();
  });
});
