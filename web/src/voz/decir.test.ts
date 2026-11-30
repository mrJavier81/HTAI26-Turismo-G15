// Criterios 1, 2 y 7 de SPEC-014: la voz de la app.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { registrarRegion, registrarRegionUrgente } from "./anunciar";
import { callar, decir, olvidarUltimo, repetir } from "./decir";
import {
  guardarPreferenciaVoz,
  leerPreferenciaVoz,
  vozActivada,
} from "./preferencia";

class FraseFalsa {
  text: string;
  rate = 1;
  lang = "";
  voice: { lang: string } | null = null;
  constructor(texto: string) {
    this.text = texto;
  }
}

const sintesis = {
  speak: vi.fn<(frase: FraseFalsa) => void>(),
  cancel: vi.fn(),
  getVoices: vi.fn(() => [
    { lang: "en-US", name: "Samantha" },
    { lang: "es-MX", name: "Paulina" },
    { lang: "es_ES", name: "Mónica" },
  ]),
};

describe("decir", () => {
  let educada: HTMLDivElement;
  let urgente: HTMLDivElement;

  beforeEach(() => {
    localStorage.clear();
    olvidarUltimo();
    vi.useFakeTimers();
    vi.stubGlobal("SpeechSynthesisUtterance", FraseFalsa);
    vi.stubGlobal("speechSynthesis", sintesis);
    educada = document.createElement("div");
    urgente = document.createElement("div");
    registrarRegion(educada);
    registrarRegionUrgente(urgente);
  });

  afterEach(() => {
    registrarRegion(null);
    registrarRegionUrgente(null);
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("sin responder a la pregunta, la voz de la app está apagada", () => {
    expect(leerPreferenciaVoz()).toBeNull();
    expect(vozActivada()).toBe(false);
  });

  it("con la voz de la app apagada, solo lo anuncia al lector: se oye una vez", () => {
    guardarPreferenciaVoz("desactivada");

    decir("Habitación 214. Preparada.");
    vi.runAllTimers();

    expect(educada.textContent).toBe("Habitación 214. Preparada.");
    expect(sintesis.speak).not.toHaveBeenCalled();
  });

  it("con la voz de la app encendida, además lo dice en español", () => {
    guardarPreferenciaVoz("activada");

    decir("Limpieza terminada a las 11:42. Todo en su sitio.");
    vi.runAllTimers();

    expect(educada.textContent).toBe(
      "Limpieza terminada a las 11:42. Todo en su sitio.",
    );
    expect(sintesis.speak).toHaveBeenCalledOnce();
    const frase = sintesis.speak.mock.calls[0][0];
    expect(frase.text).toBe(
      "Limpieza terminada a las 11:42. Todo en su sitio.",
    );
    expect(frase.lang).toBe("es-ES");
    expect(frase.voice).toMatchObject({ name: "Mónica" });
  });

  it("lo nuevo corta lo que estuviera diciendo: no se acumulan frases", () => {
    guardarPreferenciaVoz("activada");

    decir("Primero");
    decir("Segundo");

    expect(sintesis.cancel).toHaveBeenCalledTimes(2);
    expect(sintesis.speak).toHaveBeenCalledTimes(2);
  });

  it("lo urgente va por la región assertive", () => {
    decir("No hay conexión con el servidor.", { urgente: true });
    vi.runAllTimers();

    expect(urgente.textContent).toBe("No hay conexión con el servidor.");
    expect(educada.textContent).toBe("");
  });

  it("la velocidad de una lectura se conserva al repetirla", () => {
    guardarPreferenciaVoz("activada");
    decir("Eme. Ese. Guion.", { velocidad: 0.75 });
    repetir();
    decir("Otra lectura.");

    expect(sintesis.speak.mock.calls.map(([frase]) => frase.rate)).toEqual([
      0.75, 0.75, 1,
    ]);
  });

  it("repetir vuelve a decir lo último, también en voz alta", () => {
    guardarPreferenciaVoz("activada");
    decir("Habitación 214. Preparada.");
    vi.runAllTimers();

    expect(repetir()).toBe(true);
    expect(educada.textContent).toBe("");
    vi.runAllTimers();

    expect(educada.textContent).toBe("Habitación 214. Preparada.");
    expect(sintesis.speak).toHaveBeenCalledTimes(2);
  });

  it("repetir sin nada dicho no hace nada", () => {
    expect(repetir()).toBe(false);
    expect(sintesis.speak).not.toHaveBeenCalled();
  });

  it("callar corta la voz de la app", () => {
    callar();

    expect(sintesis.cancel).toHaveBeenCalledOnce();
  });

  it("sin speechSynthesis en el navegador, sigue anunciándolo al lector", () => {
    vi.unstubAllGlobals();
    guardarPreferenciaVoz("activada");

    expect(() => decir("Hola")).not.toThrow();
    vi.runAllTimers();
    expect(educada.textContent).toBe("Hola");
  });
});
