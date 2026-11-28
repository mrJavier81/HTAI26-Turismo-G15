// La pantalla de la captura de entrada contra el mock: lo que se ve al llegar
// desde la ficha, al recargar a mitad y al fijar. El paso de cada zona se
// prueba en PasoZona.test.tsx.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { crearClienteMock } from "../api/mock";
import type { Habitacion, Intervencion } from "../contrato/tipos";

const api = vi.hoisted(() => ({ actual: null as unknown }));
vi.mock("../api/cliente", () => ({
  get api() {
    return api.actual;
  },
}));
// El lector QR pide cámara: aquí no hace falta.
vi.mock("../qr/LectorQR", () => ({ LectorQR: () => null }));

const { CapturaEntrada } = await import("./CapturaEntrada");

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

let mock: ReturnType<typeof crearClienteMock>;
let habitacion: Habitacion;
let intervencion: Intervencion;
let contenedor: HTMLDivElement;
let raiz: Root;

beforeEach(async () => {
  localStorage.clear();
  mock = crearClienteMock();
  api.actual = mock;
  habitacion = await mock.habitacion("214");
  intervencion = await mock.crearIntervencion("est-demo");
  contenedor = document.createElement("div");
  document.body.append(contenedor);
  raiz = createRoot(contenedor);
});

afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
});

/** Abre la pantalla como la abre la ficha (con `state`) o como una URL pegada (sin él). */
async function abrir(conEstado: boolean) {
  const ruta = `/personal/intervencion/${intervencion.id}/entrada`;
  await act(async () => {
    raiz.render(
      <MemoryRouter
        initialEntries={[
          { pathname: ruta, state: conEstado ? { habitacion } : null },
        ]}
      >
        <Routes>
          <Route
            path="/personal/intervencion/:id/entrada"
            element={<CapturaEntrada />}
          />
        </Routes>
      </MemoryRouter>,
    );
  });
  // Deja que terminen las peticiones al mock.
  await act(async () => {
    await new Promise((listo) => setTimeout(listo, 0));
  });
}

function botonFijar(): HTMLButtonElement {
  return [...contenedor.querySelectorAll("button")].find((b) =>
    b.textContent?.includes("Fijar referencia"),
  )!;
}

const texto = () => contenedor.textContent ?? "";

describe("captura de entrada", () => {
  it("desde la ficha: todas las zonas pendientes y «Fijar» desactivado con las que faltan (criterio 7)", async () => {
    await abrir(true);
    expect(texto()).toContain("0 de 4 zonas capturadas");
    expect(botonFijar().disabled).toBe(true);
    expect(texto()).toContain(
      "Faltan por capturar: mesilla derecha, mesilla izquierda, escritorio y lavabo.",
    );
  });

  it("al recargar a mitad, siguen las zonas capturadas, aun sin state (criterio 8)", async () => {
    await abrir(true);
    await mock.capturarEntrada(intervencion.id, "lavabo", { detecciones: [] });
    act(() => raiz.unmount());
    raiz = createRoot(contenedor);

    await abrir(false);
    expect(texto()).toContain("1 de 4 zonas capturadas");
    expect(texto()).toContain(
      "Faltan por capturar: mesilla derecha, mesilla izquierda y escritorio.",
    );
  });

  it("sin state ni nada recordado, manda a escanear la puerta", async () => {
    await abrir(false);
    const enlace = contenedor.querySelector<HTMLAnchorElement>("a.boton");
    expect(enlace?.textContent).toBe("Escanear la puerta");
    expect(enlace?.getAttribute("href")).toBe("/personal");
  });

  it("con todas las zonas, fija y pasa a «Ya puedes limpiar»", async () => {
    for (const zona of intervencion.zonas) {
      await mock.capturarEntrada(intervencion.id, zona, { detecciones: [] });
    }
    await abrir(true);
    expect(texto()).toContain("Todas las zonas están capturadas");
    expect(botonFijar().disabled).toBe(false);

    await act(async () => botonFijar().click());
    expect(texto()).toContain("Ya puedes limpiar");
    const salida = [...contenedor.querySelectorAll("a")].find((a) =>
      a.textContent?.includes("captura de salida"),
    );
    expect(salida?.getAttribute("href")).toBe(
      `/personal/intervencion/${intervencion.id}/salida`,
    );
  });
});
