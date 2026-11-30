// SPEC-013. Criterio 4: la estancia vinculada se recuerda al volver a abrir la
// app. Criterios 1, 3 y 6: adónde va el huésped según esté vinculado y haya
// aceptado o no.

import { beforeEach, describe, expect, it, vi } from "vitest";

import { guardarCodigoEstancia, leerCodigoEstancia } from "../api/sesion";
import type { Estancia } from "../contrato/tipos";
import {
  guardarMarca,
  guardarUltimoConocido,
  leerMarca,
  leerUltimoConocido,
} from "../huesped/memoria";
import {
  desvincularConMensaje,
  destinoHuesped,
  guardarEstanciaVinculada,
  leerEstanciaVinculada,
  limpiarCodigo,
  olvidarMensajePendiente,
  verMensajePendiente,
} from "./estanciaVinculada";

const SIN_CONSENTIMIENTO: Estancia = {
  id: "est-demo",
  habitacion_id: "214",
  desde: "2026-12-03",
  hasta: "2026-12-07",
  estado: "activa",
  consentimiento: null,
};

const ACEPTADA: Estancia = {
  ...SIN_CONSENTIMIENTO,
  consentimiento: {
    aceptado: true,
    guardar_perfil: false,
    fecha: "2026-12-03T10:00:00+00:00",
  },
};

const RECHAZADA: Estancia = {
  ...SIN_CONSENTIMIENTO,
  consentimiento: { ...ACEPTADA.consentimiento!, aceptado: false },
};

function vincularEnElDispositivo(estancia: Estancia) {
  guardarCodigoEstancia("214001");
  guardarEstanciaVinculada(estancia);
}

describe("estancia vinculada en el dispositivo", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });

  it("sin nada guardado, no hay estancia vinculada", () => {
    expect(leerEstanciaVinculada()).toBeNull();
  });

  it("se recuerda al volver a abrir la app", async () => {
    vincularEnElDispositivo(ACEPTADA);

    // Un módulo recién cargado es como abrir la app otra vez: solo queda localStorage.
    const sesion = await import("../api/sesion");
    expect(sesion.leerEstanciaVinculada()).toEqual(ACEPTADA);
    expect(sesion.leerCodigoEstancia()).toBe("214001");
  });

  it("devuelve el mismo objeto mientras no cambie, para useSyncExternalStore", () => {
    vincularEnElDispositivo(ACEPTADA);
    expect(leerEstanciaVinculada()).toBe(leerEstanciaVinculada());
  });

  it("sin el código no cuenta como vinculada: la API no dejaría hacer nada", () => {
    guardarEstanciaVinculada(ACEPTADA);
    expect(leerEstanciaVinculada()).toBeNull();
  });

  it("si lo guardado no parece una estancia, no está vinculada", () => {
    guardarCodigoEstancia("214001");
    localStorage.setItem("mi-sitio:estancia", "{roto");
    expect(leerEstanciaVinculada()).toBeNull();
    localStorage.setItem("mi-sitio:estancia", JSON.stringify({ id: 3 }));
    expect(leerEstanciaVinculada()).toBeNull();
  });

  it("desvincular borra la estancia y el código, y deja el mensaje", () => {
    vincularEnElDispositivo(ACEPTADA);

    desvincularConMensaje("Tus datos se han borrado.");

    expect(leerEstanciaVinculada()).toBeNull();
    expect(leerCodigoEstancia()).toBeNull();
    expect(localStorage.getItem("mi-sitio:estancia")).toBeNull();
    expect(verMensajePendiente()).toBe("Tus datos se han borrado.");
    olvidarMensajePendiente();
    expect(verMensajePendiente()).toBeNull();
  });
});

describe("olvidar lo del huésped al desvincular", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("borra la marca del último aviso oído y el último estado conocido (SPEC-014)", () => {
    vincularEnElDispositivo(ACEPTADA);
    guardarMarca("est-demo", "2026-12-03T10:42:00+00:00");
    guardarUltimoConocido({
      codigo: "214001",
      estancia_id: "est-demo",
      habitacion_id: "214",
      resumen_voz: "Habitación 214. Todo en su sitio.",
      avisos: [],
      hora: "2026-12-03T10:43:00+00:00",
    });

    desvincularConMensaje("Tus datos se han borrado.");

    expect(leerMarca("est-demo")).toBeNull();
    expect(leerUltimoConocido("214001")).toBeNull();
    expect(leerEstanciaVinculada()).toBeNull();
  });
});

describe("adónde va el huésped", () => {
  it("sin estancia vinculada, cualquier ruta del huésped lleva a vincular", () => {
    for (const ruta of [
      "/huesped",
      "/huesped/",
      "/huesped/privacidad",
      "/huesped/objetos",
    ]) {
      expect(destinoHuesped(ruta, null)).toBe("/huesped/vincular");
    }
    expect(destinoHuesped("/huesped/vincular", null)).toBeNull();
    expect(destinoHuesped("/huesped/checkout", null)).toBeNull();
  });

  it("al vincular la primera vez, lleva a privacidad", () => {
    expect(destinoHuesped("/huesped/vincular", SIN_CONSENTIMIENTO)).toBe(
      "/huesped/privacidad",
    );
    expect(
      destinoHuesped("/huesped/privacidad", SIN_CONSENTIMIENTO),
    ).toBeNull();
  });

  it("sin aceptar no se pasa al inicio ni a otra pantalla", () => {
    for (const estancia of [SIN_CONSENTIMIENTO, RECHAZADA]) {
      expect(destinoHuesped("/huesped", estancia)).toBe("/huesped/privacidad");
      expect(destinoHuesped("/huesped/objetos", estancia)).toBe(
        "/huesped/privacidad",
      );
    }
  });

  it("con el consentimiento dado, deja pasar y no vuelve a pedir el código", () => {
    expect(destinoHuesped("/huesped", ACEPTADA)).toBeNull();
    expect(destinoHuesped("/huesped/privacidad", ACEPTADA)).toBeNull();
    expect(destinoHuesped("/huesped/objetos", ACEPTADA)).toBeNull();
    expect(destinoHuesped("/huesped/vincular", ACEPTADA)).toBe("/huesped");
  });
});

describe("código pegado", () => {
  it("quita los espacios que llegan al pegarlo", () => {
    expect(limpiarCodigo(" 214 001\n")).toBe("214001");
    expect(limpiarCodigo("214001")).toBe("214001");
  });
});
