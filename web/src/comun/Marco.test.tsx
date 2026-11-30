// Lo anunciado en una pantalla no se queda escrito en la siguiente (SPEC-015).
//
// Salió en el recorrido a mano: tras escanear otra puerta, «Esta es la 216. Tu
// habitación es la 214.» seguía en la región aria-live después de «Cambiar de
// rol», y el lector de pantalla lo leía al final de la portada.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { anunciar } from "../voz/anunciar";
import { Marco } from "./Marco";

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

function Huesped() {
  const navegar = useNavigate();
  return (
    <>
      <h1>Tu habitación</h1>
      <button
        type="button"
        onClick={() => anunciar("Esta es la 216. Tu habitación es la 214.")}
      >
        Leer la 216
      </button>
      <button
        type="button"
        onClick={() =>
          anunciar("No se pudo abrir la cámara.", { urgente: true })
        }
      >
        Fallar
      </button>
      <button
        type="button"
        onClick={() => {
          anunciar("Elección guardada.");
          navegar("/");
        }}
      >
        Guardar y salir
      </button>
    </>
  );
}

let contenedor: HTMLDivElement;
let raiz: Root;

async function pulsar(texto: string) {
  const control = [...contenedor.querySelectorAll("button, a")].find(
    (elemento) => elemento.textContent === texto,
  );
  if (!(control instanceof HTMLElement)) throw new Error(`No está «${texto}»`);
  await act(async () => control.click());
}

/** La región aria-live escribe el texto 100 ms después. */
async function esperarAnuncio() {
  await act(() => new Promise((listo) => setTimeout(listo, 150)));
}

const educada = () => contenedor.querySelector('[role="status"]')?.textContent;
const urgente = () => contenedor.querySelector('[role="alert"]')?.textContent;
const titulo = () => contenedor.querySelector("h1")?.textContent;

describe("Marco", () => {
  beforeEach(async () => {
    contenedor = document.createElement("div");
    document.body.append(contenedor);
    raiz = createRoot(contenedor);
    await act(async () => {
      raiz.render(
        <MemoryRouter initialEntries={["/huesped"]}>
          <Routes>
            <Route element={<Marco />}>
              <Route index element={<h1>¿Con qué rol entras?</h1>} />
              <Route path="huesped" element={<Huesped />} />
            </Route>
          </Routes>
        </MemoryRouter>,
      );
    });
  });

  afterEach(() => {
    act(() => raiz.unmount());
    contenedor.remove();
  });

  it("la cabecera dice el nombre de la app, «MiSiX» (SPEC-029)", () => {
    expect(contenedor.querySelector("header .marca")?.textContent).toBe(
      "MiSiX",
    );
  });

  it("al cambiar de pantalla, vacía las regiones aria-live", async () => {
    await pulsar("Leer la 216");
    await pulsar("Fallar");
    await esperarAnuncio();
    expect(educada()).toBe("Esta es la 216. Tu habitación es la 214.");
    expect(urgente()).toBe("No se pudo abrir la cámara.");

    await pulsar("Cambiar de rol");
    await esperarAnuncio();

    expect(titulo()).toBe("¿Con qué rol entras?");
    expect(educada()).toBe("");
    expect(urgente()).toBe("");
  });

  it("lo anunciado justo antes de cambiar de pantalla se sigue oyendo en la nueva", async () => {
    await pulsar("Guardar y salir");
    await esperarAnuncio();

    expect(titulo()).toBe("¿Con qué rol entras?");
    expect(educada()).toBe("Elección guardada.");
  });
});
