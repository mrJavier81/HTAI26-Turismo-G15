// La pantalla de la captura de entrada contra el mock: lo que se ve al llegar
// desde la ficha, al recargar a mitad y al fijar. El paso de cada zona se
// prueba en PasoZona.test.tsx.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { crearClienteMock } from "../api/mock";
import type { Habitacion, Intervencion } from "../contrato/tipos";
import { guardarCaptura, leerCapturas } from "./miniaturas";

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

  it("al repetir una zona el foco no se pierde: va al paso de zona y vuelve a «Fijar referencia» (SPEC-015, criterio 7)", async () => {
    for (const zona of intervencion.zonas) {
      await mock.capturarEntrada(intervencion.id, zona, { detecciones: [] });
    }
    await abrir(true);
    const pulsar = async (nombre: string) => {
      const boton = [...contenedor.querySelectorAll("button")].find((b) =>
        b.textContent?.includes(nombre),
      )!;
      boton.focus();
      await act(async () => boton.click());
    };

    // El botón desaparece al pulsarlo: el foco entra en el paso de zona.
    await pulsar("Repetir una zona");
    expect(document.activeElement?.tagName).toBe("H2");
    expect(document.activeElement?.textContent).toBe(
      "Escanea la etiqueta de la zona",
    );

    // Al aceptar la zona repetida, el paso desaparece entero.
    await pulsar("Lavabo");
    await pulsar("Sin foto: añadir a mano");
    await pulsar("Sí, es correcto");
    expect(document.activeElement?.tagName).toBe("H2");
    expect(document.activeElement?.textContent).toBe("Fijar referencia");
  });

  it("una intervención cerrada lo dice, no deja cambiar nada y borra sus miniaturas (SPEC-012, criterio 9)", async () => {
    for (const zona of intervencion.zonas) {
      await mock.capturarEntrada(intervencion.id, zona, { detecciones: [] });
    }
    await mock.fijarEntrada(intervencion.id);
    for (const zona of [
      "mesilla-derecha",
      "mesilla-derecha",
      "escritorio",
      "lavabo",
    ]) {
      await mock.capturarSalida(intervencion.id, zona, { detecciones: [] });
    }
    for (const paso of habitacion.pasos) {
      await mock.marcarPaso(intervencion.id, paso.id, {
        despejado: true,
        obstaculos: [],
      });
    }
    await mock.cerrar(intervencion.id, { motivos: {} });
    // Una miniatura que hubiera quedado en este móvil.
    await guardarCaptura({
      intervencion_id: intervencion.id,
      fase: "entrada",
      zona_id: "lavabo",
      miniatura: new Blob(["foto"], { type: "image/jpeg" }),
      detecciones: [],
      guardada_en: "2026-12-03T10:00:00.000Z",
    });

    await abrir(true);

    expect(contenedor.querySelector('[role="alert"]')?.textContent).toContain(
      "Esta intervención ya está cerrada. Para volver a revisar la habitación, abre una nueva desde la ficha.",
    );
    // Ni zonas que capturar ni referencia que fijar: solo volver a la ficha.
    expect(contenedor.querySelector("button")).toBeNull();
    const enlaces = [...contenedor.querySelectorAll("a")];
    expect(enlaces.map((a) => a.textContent)).toEqual(["Volver a la ficha"]);
    expect(await leerCapturas(intervencion.id)).toEqual([]);
  });

  it("si la intervención no está abierta ni cerrada, manda a la ficha a empezar", async () => {
    const otra = intervencion.id;
    intervencion = { ...intervencion, id: "int-no-existe" };
    await abrir(true);

    expect(texto()).toContain(
      "La intervención int-no-existe no está abierta en la habitación 214.",
    );
    expect(texto()).not.toContain("ya está cerrada");
    intervencion = { ...intervencion, id: otra };
  });
});
