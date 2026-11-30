// SPEC-013, criterio 5: lo que la pantalla de privacidad tiene que decir como
// mínimo. «Escuchar» lee estas mismas frases.

import { describe, expect, it } from "vitest";

import { SECCIONES_PRIVACIDAD, trozosParaLeer } from "./textoPrivacidad";

const todo = SECCIONES_PRIVACIDAD.flatMap((s) => s.frases).join(" ");

describe("texto de privacidad", () => {
  it("dice que no se guarda el tipo de discapacidad ni ningún dato de salud", () => {
    expect(todo).toContain("No guardamos el tipo de discapacidad.");
    expect(todo).toContain("Tampoco ningún dato de salud.");
  });

  it("dice que las fotos de la habitación no salen del móvil del personal", () => {
    expect(todo).toContain(
      "Las fotos de la habitación no salen del móvil del personal.",
    );
  });

  it("dice que limpieza y mantenimiento no ven su nombre", () => {
    expect(todo).toContain("Limpieza y mantenimiento no ven tu nombre.");
  });

  it("dice que sus datos se borran en el check-out, salvo que elija guardarlos", () => {
    expect(todo).toContain("Al finalizar la estancia se borran tus datos.");
    expect(todo).toContain(
      "En ese momento puedes elegir conservar las ubicaciones de tus objetos para otra visita.",
    );
  });

  it("cuenta qué guardamos, qué no, quién lo ve y cuánto tiempo", () => {
    expect(SECCIONES_PRIVACIDAD.map((s) => s.titulo)).toEqual([
      "Qué guardamos",
      "Qué no guardamos",
      "Quién lo ve",
      "Cuánto tiempo",
    ]);
  });

  it("«Escuchar» lo lee entero, título a título y frase a frase", () => {
    const trozos = trozosParaLeer();
    expect(trozos[0]).toBe("Qué guardamos.");
    expect(trozos).toHaveLength(
      SECCIONES_PRIVACIDAD.reduce((n, s) => n + 1 + s.frases.length, 0),
    );
    for (const s of SECCIONES_PRIVACIDAD) {
      for (const frase of s.frases) expect(trozos).toContain(frase);
    }
  });
});
