// SPEC-019: la lógica del perfil desde casa y el alias en el dispositivo.

import { beforeEach, describe, expect, it } from "vitest";

import type { ObjetoEstancia, Perfil } from "../contrato/tipos";
import { guardarAlias, leerAlias } from "./alias";
import { olvidarHuesped } from "./memoria";
import {
  alternar,
  anadirObjeto,
  cambiarObjeto,
  clasesQueFaltan,
  origenDe,
  POSICIONES,
  posicionDeClave,
  quitarObjeto,
  resumen,
} from "./perfil";

const VACIO: Perfil = {
  objetos: [],
  pasos_despejados: [],
  preferencias: { avisar_antes: false, no_tocar: [] },
};

function delHotel(clase: ObjetoEstancia["clase"]): ObjetoEstancia {
  return {
    id: `obj-${clase}`,
    clase,
    origen: "hotel",
    nivel: "importante",
    noche: false,
    zona_id: "escritorio",
    posicion: { lateral: "centro", fondo: "centro" },
    cx: null,
    cy: null,
    texto: null,
    situacion: "sin_confirmar",
    nota: null,
    confirmado_en: null,
    confirmado_por: null,
  };
}

describe("posiciones (criterio 5)", () => {
  it("son nueve, con nombre, de detrás a delante", () => {
    expect(POSICIONES.map((o) => o.nombre)).toEqual([
      "Detrás a la izquierda",
      "Detrás, en el centro",
      "Detrás a la derecha",
      "A la izquierda",
      "En el centro",
      "A la derecha",
      "Delante a la izquierda",
      "Delante, en el centro",
      "Delante a la derecha",
    ]);
    expect(new Set(POSICIONES.map((o) => o.clave)).size).toBe(9);
  });

  it("cada clave vuelve a su posición", () => {
    for (const opcion of POSICIONES) {
      expect(posicionDeClave(opcion.clave)).toEqual(opcion.posicion);
    }
    expect(posicionDeClave("arriba")).toBeNull();
  });
});

describe("objetos del perfil", () => {
  it("el origen es hotel si la habitación ya trae esa clase", () => {
    const objetos = [
      delHotel("mando"),
      { ...delHotel("botella"), origen: "personal" as const },
    ];

    expect(origenDe("mando", objetos)).toBe("hotel");
    expect(origenDe("botella", objetos)).toBe("personal");
    expect(origenDe("libro", objetos)).toBe("personal");
  });

  it("añade una clase que falta, importante y «donde lo deje», y no la repite", () => {
    const perfil = anadirObjeto(VACIO, "botella", "personal");

    expect(perfil.objetos).toEqual([
      {
        clase: "botella",
        origen: "personal",
        nivel: "importante",
        noche: false,
        zona_id: null,
        posicion: null,
      },
    ]);
    expect(anadirObjeto(perfil, "botella", "personal")).toBe(perfil);
    expect(clasesQueFaltan(perfil)).toEqual([
      "mando",
      "telefono",
      "vaso",
      "cepillo",
      "libro",
    ]);
    expect(quitarObjeto(perfil, "botella").objetos).toEqual([]);
  });

  it("zona y posición van juntas: al elegir zona se propone el centro", () => {
    let perfil = anadirObjeto(VACIO, "botella", "personal");

    // Sin zona, la posición no se guarda.
    perfil = cambiarObjeto(perfil, "botella", {
      campo: "posicion",
      valor: { lateral: "derecha", fondo: "delante" },
    });
    expect(perfil.objetos[0].posicion).toBeNull();

    perfil = cambiarObjeto(perfil, "botella", {
      campo: "zona",
      valor: "mesilla-derecha",
    });
    expect(perfil.objetos[0]).toMatchObject({
      zona_id: "mesilla-derecha",
      posicion: { lateral: "centro", fondo: "centro" },
    });

    perfil = cambiarObjeto(perfil, "botella", {
      campo: "posicion",
      valor: { lateral: "derecha", fondo: "delante" },
    });
    perfil = cambiarObjeto(perfil, "botella", {
      campo: "zona",
      valor: "escritorio",
    });
    expect(perfil.objetos[0].posicion).toEqual({
      lateral: "derecha",
      fondo: "delante",
    });

    perfil = cambiarObjeto(perfil, "botella", { campo: "zona", valor: null });
    expect(perfil.objetos[0]).toMatchObject({ zona_id: null, posicion: null });
  });

  it("cambia nivel y noche solo del objeto de esa clase", () => {
    let perfil = anadirObjeto(VACIO, "botella", "personal");
    perfil = anadirObjeto(perfil, "cepillo", "personal");

    perfil = cambiarObjeto(perfil, "cepillo", {
      campo: "nivel",
      valor: "imprescindible",
    });
    perfil = cambiarObjeto(perfil, "cepillo", { campo: "noche", valor: true });

    expect(perfil.objetos[0]).toMatchObject({
      nivel: "importante",
      noche: false,
    });
    expect(perfil.objetos[1]).toMatchObject({
      nivel: "imprescindible",
      noche: true,
    });
  });

  it("alternar añade sin repetir y quita", () => {
    expect(alternar(["a"], "b", true)).toEqual(["a", "b"]);
    expect(alternar(["a", "b"], "b", true)).toEqual(["a", "b"]);
    expect(alternar(["a", "b"], "a", false)).toEqual(["b"]);
  });
});

describe("resumen (criterio 7)", () => {
  it("cuenta objetos, imprescindibles, zonas despejadas y avisar antes", () => {
    let perfil: Perfil = {
      ...VACIO,
      pasos_despejados: ["entrada-cama", "cama-bano"],
      preferencias: { avisar_antes: true, no_tocar: ["escritorio"] },
    };
    for (const clase of [
      "mando",
      "telefono",
      "botella",
      "vaso",
      "cepillo",
      "libro",
    ] as const) {
      perfil = anadirObjeto(perfil, clase, "personal");
    }
    perfil = cambiarObjeto(perfil, "botella", {
      campo: "nivel",
      valor: "imprescindible",
    });

    expect(resumen(perfil)).toEqual({
      objetos: 6,
      imprescindibles: 1,
      pasos_despejados: 2,
      avisar_antes: true,
      no_tocar: 1,
    });
  });
});

describe("alias en el dispositivo (criterio 6)", () => {
  beforeEach(() => localStorage.clear());

  it("se guarda por clase y sigue ahí al volver a leerlo", () => {
    guardarAlias("botella", "mi medicación");

    expect(leerAlias()).toEqual({ botella: "mi medicación" });
  });

  it("vacío, se borra", () => {
    guardarAlias("botella", "mi medicación");
    guardarAlias("botella", "  ");

    expect(leerAlias()).toEqual({});
    expect(localStorage.getItem("mi-sitio:alias")).toBeNull();
  });

  it("se olvida al borrar los datos o desvincular", () => {
    guardarAlias("libro", "la novela");

    olvidarHuesped();

    expect(leerAlias()).toEqual({});
  });

  it("si lo guardado está roto, empieza de cero", () => {
    localStorage.setItem("mi-sitio:alias", "{roto");

    expect(leerAlias()).toEqual({});
  });
});
