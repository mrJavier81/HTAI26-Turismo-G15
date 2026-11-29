// Cuando la cámara no se abre, el lector dice qué ha pasado y cómo seguir, y
// solo ofrece la entrada manual en las pantallas que la tienen (SPEC-015).
//
// jsdom no tiene cámara: `navigator.mediaDevices` no existe, que es el caso de
// «no se pudo abrir». El permiso denegado se simula con un `getUserMedia` que
// rechaza.

import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { RegionAnuncios } from "../voz/RegionAnuncios";
import { LectorQR } from "./LectorQR";

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

let contenedor: HTMLDivElement;
let raiz: Root;

/** Pinta el lector, pulsa «Abrir lector QR» y espera al anuncio. */
async function abrir(lector: ReactNode) {
  await act(async () => {
    raiz.render(
      <>
        {lector}
        <RegionAnuncios />
      </>,
    );
  });
  const boton = contenedor.querySelector("button");
  if (boton?.textContent !== "Abrir lector QR") {
    throw new Error("No está «Abrir lector QR»");
  }
  await act(async () => boton.click());
  // La región aria-live escribe el texto 100 ms después.
  await act(() => new Promise((listo) => setTimeout(listo, 150)));
}

const enPantalla = () => contenedor.querySelector("section p")?.textContent;
const anunciado = () =>
  contenedor.querySelector('[role="status"]')?.textContent;

function denegarCamara() {
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: {
      getUserMedia: () =>
        Promise.reject(new DOMException("Denegado", "NotAllowedError")),
    },
  });
}

describe("LectorQR, cuando la cámara no se abre", () => {
  beforeEach(() => {
    contenedor = document.createElement("div");
    document.body.append(contenedor);
    raiz = createRoot(contenedor);
  });

  afterEach(() => {
    act(() => raiz.unmount());
    contenedor.remove();
    Reflect.deleteProperty(navigator, "mediaDevices");
  });

  it("sin cámara, lo dice, lo anuncia, ofrece la entrada manual y avisa a la pantalla", async () => {
    const onFallo = vi.fn();
    await abrir(<LectorQR onLeida={() => undefined} onFallo={onFallo} />);

    const frase =
      "No se pudo abrir la cámara. Comprueba que usas HTTPS y que hay una cámara disponible, o usa la entrada manual.";
    expect(enPantalla()).toBe(frase);
    expect(anunciado()).toBe(frase);
    expect(onFallo).toHaveBeenCalledTimes(1);
    expect(contenedor.querySelector("button")?.textContent).toBe(
      "Abrir lector QR",
    );
  });

  it("sin cámara y sin entrada manual en la pantalla, no la ofrece", async () => {
    await abrir(<LectorQR onLeida={() => undefined} entradaManual={false} />);

    const frase =
      "No se pudo abrir la cámara. Comprueba que usas HTTPS y que hay una cámara disponible.";
    expect(enPantalla()).toBe(frase);
    expect(anunciado()).toBe(frase);
  });

  it("con el permiso denegado, dice cómo darlo y ofrece la entrada manual", async () => {
    denegarCamara();
    await abrir(<LectorQR onLeida={() => undefined} />);

    const frase =
      "Permiso denegado. Permite la cámara en los ajustes del sitio o usa la entrada manual.";
    expect(enPantalla()).toBe(frase);
    expect(anunciado()).toBe(frase);
  });

  it("con el permiso denegado y sin entrada manual en la pantalla, no la ofrece", async () => {
    denegarCamara();
    await abrir(<LectorQR onLeida={() => undefined} entradaManual={false} />);

    const frase =
      "Permiso denegado. Permite la cámara en los ajustes del sitio.";
    expect(enPantalla()).toBe(frase);
    expect(anunciado()).toBe(frase);
  });
});
