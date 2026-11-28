import { beforeEach, describe, expect, it } from "vitest";

import type { Aviso } from "../contrato/tipos";
import {
  avisosSinOir,
  esDeSuHabitacion,
  fraseOtraPuerta,
  fraseSinRed,
  horaCorta,
  instante,
  marcaTrasOir,
  masRecientesPrimero,
  textoAlEscanear,
  unirAvisos,
} from "./inicio";
import {
  guardarMarca,
  guardarUltimoConocido,
  leerMarca,
  leerUltimoConocido,
  olvidarHuesped,
  type UltimoConocido,
} from "./memoria";

function aviso(id: string, fecha: string, texto = `Aviso ${id}`): Aviso {
  return {
    id,
    estancia_id: "est-demo",
    fecha,
    tipo: "intervencion_cerrada",
    texto,
    se_puede_deshacer: false,
  };
}

const a1 = aviso("a1", "2026-12-03T09:00:00.123456+00:00");
const a2 = aviso("a2", "2026-12-03T10:42:00.654321+00:00");
const a3 = aviso("a3", "2026-12-03T12:05:00+01:00");

describe("avisos", () => {
  it("lee las fechas de la API, con microsegundos", () => {
    expect(instante(a1.fecha)).toBe(Date.UTC(2026, 11, 3, 9, 0, 0, 123));
  });

  it("enseña del más reciente al más antiguo", () => {
    expect(masRecientesPrimero([a1, a3, a2]).map((a) => a.id)).toEqual([
      "a3",
      "a2",
      "a1",
    ]);
  });

  it("junta los que llegan sin repetir ninguno", () => {
    expect(unirAvisos([a1, a2], [a2, a3]).map((a) => a.id)).toEqual([
      "a1",
      "a2",
      "a3",
    ]);
  });

  it("sin marca, ninguno se ha oído", () => {
    expect(avisosSinOir([a2, a1], null).map((a) => a.id)).toEqual(["a1", "a2"]);
  });

  it("con marca, solo los posteriores (criterio 10)", () => {
    expect(avisosSinOir([a1, a2, a3], a2.fecha).map((a) => a.id)).toEqual([
      "a3",
    ]);
  });

  it("la marca avanza al más reciente oído y nunca retrocede", () => {
    expect(marcaTrasOir(null, [a2, a1])).toBe(a2.fecha);
    expect(marcaTrasOir(a3.fecha, [a1])).toBe(a3.fecha);
    expect(marcaTrasOir(a1.fecha, [])).toBe(a1.fecha);
  });
});

describe("escanear", () => {
  it("cualquier etiqueta de su habitación es suya", () => {
    expect(
      esDeSuHabitacion({ habitacion: "214", tipo: "puerta", id: null }, "214"),
    ).toBe(true);
    expect(
      esDeSuHabitacion(
        { habitacion: "214", tipo: "zona", id: "escritorio" },
        "214",
      ),
    ).toBe(true);
    expect(
      esDeSuHabitacion({ habitacion: "216", tipo: "puerta", id: null }, "214"),
    ).toBe(false);
  });

  it("en otra puerta dice cuál es y cuál es la suya (criterio 5)", () => {
    expect(fraseOtraPuerta("216", "214")).toBe(
      "Esta es la 216. Tu habitación es la 214.",
    );
  });

  it("en su puerta, el resumen y después los avisos sin oír (criterio 4)", () => {
    expect(
      textoAlEscanear("Habitación 214. Revisada hoy a las 11:42.", [
        aviso("b", "2026-12-03T12:00:00+00:00", "Segundo."),
        aviso("a", "2026-12-03T11:00:00+00:00", "Primero."),
      ]),
    ).toBe("Habitación 214. Revisada hoy a las 11:42. Primero. Segundo.");
  });

  it("sin avisos nuevos, solo el resumen", () => {
    expect(textoAlEscanear("Habitación 214. Preparada.", [])).toBe(
      "Habitación 214. Preparada.",
    );
  });
});

describe("horas", () => {
  const ahora = new Date("2026-12-03T15:00:00+01:00");

  it("de hoy, solo la hora", () => {
    expect(horaCorta(a2.fecha, ahora, "Europe/Madrid")).toBe("11:42");
  });

  it("de otro día, también el día", () => {
    expect(horaCorta("2026-12-02T08:05:00+00:00", ahora, "Europe/Madrid")).toBe(
      "2 dic, 09:05",
    );
  });

  it("sin red, dice desde cuándo es lo que se ve (criterio 8)", () => {
    expect(fraseSinRed(null)).toBe(
      "No hay conexión con el servidor. Se vuelve a intentar cada 10 segundos.",
    );
    expect(fraseSinRed(new Date().toISOString())).toMatch(
      /^No hay conexión con el servidor\. Último estado conocido: \d{2}:\d{2}\.$/,
    );
  });
});

describe("memoria del dispositivo", () => {
  beforeEach(() => localStorage.clear());

  const ultimo: UltimoConocido = {
    codigo: "214001",
    estancia_id: "est-demo",
    habitacion_id: "214",
    resumen_voz: "Habitación 214. Preparada.",
    avisos: [a1],
    hora: "2026-12-03T10:00:00.000Z",
  };

  it("la marca va con su estancia", () => {
    guardarMarca("est-demo", a2.fecha);

    expect(leerMarca("est-demo")).toBe(a2.fecha);
    expect(leerMarca("est-vuelta")).toBeNull();
  });

  it("el último estado conocido solo vale con el mismo código", () => {
    guardarUltimoConocido(ultimo);

    expect(leerUltimoConocido("214001")).toEqual(ultimo);
    expect(leerUltimoConocido("214002")).toBeNull();
  });

  it("si lo guardado está roto, no lo usa", () => {
    localStorage.setItem("mi-sitio:ultimo-estado", "{roto");
    localStorage.setItem("mi-sitio:aviso-oido", '{"estancia_id":"est-demo"}');

    expect(leerUltimoConocido("214001")).toBeNull();
    expect(leerMarca("est-demo")).toBeNull();
  });

  it("olvidarHuesped borra la marca y el último estado", () => {
    guardarMarca("est-demo", a2.fecha);
    guardarUltimoConocido(ultimo);

    olvidarHuesped();

    expect(leerMarca("est-demo")).toBeNull();
    expect(leerUltimoConocido("214001")).toBeNull();
  });
});
