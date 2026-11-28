import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { anunciar, registrarRegion, registrarRegionUrgente } from "./anunciar";

describe("anunciar", () => {
  let region: HTMLDivElement;

  beforeEach(() => {
    vi.useFakeTimers();
    region = document.createElement("div");
    registrarRegion(region);
  });

  afterEach(() => {
    registrarRegion(null);
    vi.useRealTimers();
  });

  it("escribe el texto en la región aria-live", () => {
    anunciar("Captura guardada");
    vi.runAllTimers();

    expect(region.textContent).toBe("Captura guardada");
  });

  it("vacía la región antes, para que un mensaje repetido se vuelva a leer", () => {
    anunciar("Hecho");
    vi.runAllTimers();
    anunciar("Hecho");

    expect(region.textContent).toBe("");
    vi.runAllTimers();
    expect(region.textContent).toBe("Hecho");
  });

  it("si llegan dos seguidos, queda el último", () => {
    anunciar("Primero");
    anunciar("Segundo");
    vi.runAllTimers();

    expect(region.textContent).toBe("Segundo");
  });

  it("lo urgente va por su región, sin tocar la otra", () => {
    const urgente = document.createElement("div");
    registrarRegionUrgente(urgente);

    anunciar("Primero");
    anunciar("Sin conexión", { urgente: true });
    vi.runAllTimers();

    expect(region.textContent).toBe("Primero");
    expect(urgente.textContent).toBe("Sin conexión");
    registrarRegionUrgente(null);
  });

  it("sin región montada no hace nada", () => {
    registrarRegion(null);

    expect(() => anunciar("Nada")).not.toThrow();
  });
});
