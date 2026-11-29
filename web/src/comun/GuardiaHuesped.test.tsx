// Al salir de las pantallas del huésped, la voz de la app se calla y olvida lo
// último dicho (SPEC-015): «Repetir el último aviso» no repite, a quien entre
// después, lo que se dijo antes de «Cambiar de rol».

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Link, MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { decir, olvidarUltimo, repetir } from "../voz/decir";
import { GuardiaHuesped } from "./GuardiaHuesped";

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const sintesis = { speak: vi.fn(), cancel: vi.fn(), getVoices: () => [] };

let contenedor: HTMLDivElement;
let raiz: Root;

async function pulsar(texto: string) {
  const control = [...contenedor.querySelectorAll("a")].find(
    (elemento) => elemento.textContent === texto,
  );
  if (!control) throw new Error(`No está «${texto}»`);
  await act(async () => control.click());
}

describe("GuardiaHuesped, al salir de las pantallas del huésped", () => {
  beforeEach(async () => {
    localStorage.clear();
    olvidarUltimo();
    vi.stubGlobal("SpeechSynthesisUtterance", class {});
    vi.stubGlobal("speechSynthesis", sintesis);
    contenedor = document.createElement("div");
    document.body.append(contenedor);
    raiz = createRoot(contenedor);
    // Sin estancia vinculada, la guardia deja estar en vincular.
    await act(async () => {
      raiz.render(
        <MemoryRouter initialEntries={["/huesped/vincular"]}>
          <Routes>
            <Route path="/" element={<h1>¿Con qué rol entras?</h1>} />
            <Route path="/huesped" element={<GuardiaHuesped />}>
              <Route
                path="vincular"
                element={
                  <>
                    <h1>Vincula tu estancia</h1>
                    <Link to="/huesped/vincular?codigo=214001">Otra vez</Link>
                    <Link to="/">Cambiar de rol</Link>
                  </>
                }
              />
            </Route>
          </Routes>
        </MemoryRouter>,
      );
    });
  });

  afterEach(() => {
    act(() => raiz.unmount());
    contenedor.remove();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("mientras sigue en ellas, lo último dicho se puede repetir", async () => {
    decir("Esta es la 216. Tu habitación es la 214.");

    await pulsar("Otra vez");

    expect(sintesis.cancel).not.toHaveBeenCalled();
    expect(repetir()).toBe(true);
  });

  it("al salir, calla la voz de la app y olvida lo último dicho", async () => {
    decir("Esta es la 216. Tu habitación es la 214.");

    await pulsar("Cambiar de rol");

    expect(contenedor.querySelector("h1")?.textContent).toBe(
      "¿Con qué rol entras?",
    );
    expect(sintesis.cancel).toHaveBeenCalledTimes(1);
    expect(repetir()).toBe(false);
  });
});
