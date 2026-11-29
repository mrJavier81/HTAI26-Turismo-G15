// La pantalla `/huesped/objetos` (SPEC-017), con el cliente mock y un lector QR falso.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { guardarCodigoEstancia, guardarRol } from "../api/sesion";
import type { EtiquetaQR } from "../qr/parsearEtiqueta";
import { olvidarUltimo } from "../voz/decir";
import { guardarPreferenciaVoz } from "../voz/preferencia";
import { RegionAnuncios } from "../voz/RegionAnuncios";
import { Objetos } from "./Objetos";

vi.mock("../api/cliente", async () => {
  const { crearClienteMock } = await import("../api/mock");
  return { api: crearClienteMock() };
});

vi.mock("../qr/LectorQR", () => ({
  LectorQR: ({ onLeida }: { onLeida: (etiqueta: EtiquetaQR) => void }) => (
    <>
      <button
        type="button"
        onClick={() =>
          onLeida({ habitacion: "214", tipo: "zona", id: "mesilla-derecha" })
        }
      >
        Leer la mesilla derecha
      </button>
      <button
        type="button"
        onClick={() =>
          onLeida({ habitacion: "214", tipo: "zona", id: "mesilla-izquierda" })
        }
      >
        Leer la mesilla izquierda
      </button>
      <button
        type="button"
        onClick={() =>
          onLeida({ habitacion: "216", tipo: "zona", id: "mesilla-derecha" })
        }
      >
        Leer una zona de la 216
      </button>
    </>
  ),
}));

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

let contenedor: HTMLDivElement;
let raiz: Root;

async function pintar(entrada = "/huesped/objetos") {
  await act(async () => {
    raiz.render(
      <MemoryRouter initialEntries={[entrada]}>
        <Routes>
          <Route path="/huesped/objetos" element={<Objetos />} />
          <Route
            path="/huesped/vincular"
            element={<p id="destino">Vincular</p>}
          />
        </Routes>
        <RegionAnuncios />
      </MemoryRouter>,
    );
  });
}

async function pulsar(texto: string) {
  const control = [...contenedor.querySelectorAll("button, a")].find(
    (elemento) => elemento.textContent === texto,
  );
  if (!(control instanceof HTMLElement)) throw new Error(`No está «${texto}»`);
  await act(async () => control.click());
}

/** Lo último anunciado: la región escribe el texto 100 ms después. */
async function anunciado(): Promise<string> {
  await act(() => new Promise((listo) => setTimeout(listo, 150)));
  return contenedor.querySelector('[role="status"]')?.textContent ?? "";
}

describe("Objetos", () => {
  beforeEach(() => {
    localStorage.clear();
    olvidarUltimo();
    guardarRol("huesped");
    guardarCodigoEstancia("214001");
    guardarPreferenciaVoz("desactivada");
    contenedor = document.createElement("div");
    document.body.append(contenedor);
    raiz = createRoot(contenedor);
  });

  afterEach(() => {
    act(() => raiz.unmount());
    contenedor.remove();
  });

  it("sin estancia vinculada, lleva a /huesped/vincular", async () => {
    guardarCodigoEstancia(null);
    await pintar();

    expect(contenedor.querySelector("#destino")?.textContent).toBe("Vincular");
  });

  it("criterio 1: áreas, zonas y objetos con encabezados y la posición en palabras", async () => {
    await pintar();

    expect(document.title).toBe("Tus objetos · Mi Sitio");
    expect(contenedor.querySelector("h1")?.textContent).toBe("Tus objetos");
    const encabezados = [...contenedor.querySelectorAll("h2, h3")].map(
      (h) => `${h.tagName} ${h.textContent}`,
    );
    expect(encabezados).toEqual([
      "H2 Dormitorio",
      "H3 Mesilla derecha",
      "H3 Mesilla izquierda",
      "H3 Escritorio",
      "H2 Baño",
      "H3 Lavabo",
    ]);
    const mesilla = contenedor.querySelector("h3")?.closest("section");
    const item = mesilla?.querySelector("li");
    expect(item?.querySelector("button")?.textContent).toBe("Mando");
    expect(item?.querySelector("p")?.textContent).toBe(
      "El mando está en la mesilla derecha, delante a la izquierda. Todavía no se ha comprobado.",
    );
  });

  it("criterio 4: pulsar un objeto dice dónde está", async () => {
    await pintar();
    await pulsar("Teléfono");

    expect(await anunciado()).toBe(
      "El teléfono está en el escritorio, a la izquierda. Todavía no se ha comprobado.",
    );
  });

  it("criterios 2 y 3: escanear una zona dice qué hay, y lo deja escrito", async () => {
    await pintar();
    await pulsar("Leer la mesilla derecha");

    expect(await anunciado()).toBe("Mesilla derecha: mando.");
    expect(contenedor.querySelector(".lectura")?.textContent).toBe(
      "Al escanear: Mesilla derecha: mando.",
    );

    await pulsar("Leer la mesilla izquierda");
    expect(await anunciado()).toBe("Mesilla izquierda: no hay nada anotado.");
  });

  it("criterio 7: una etiqueta de otra habitación no dice nada de ella", async () => {
    await pintar();
    await pulsar("Leer una zona de la 216");

    expect(await anunciado()).toBe(
      "Esta etiqueta es de la habitación 216. Tu habitación es la 214.",
    );
  });

  it("al llegar desde el QR de una zona leído con la cámara, dice qué hay", async () => {
    await pintar("/huesped/objetos?etiqueta=%2Fq%2F214%2Fzona%2Flavabo");

    expect(await anunciado()).toBe("Lavabo: vaso.");
    expect(contenedor.querySelector(".lectura")?.textContent).toBe(
      "Al escanear: Lavabo: vaso.",
    );
  });

  it("cada objeto es un botón propio, en su elemento de lista", async () => {
    await pintar();

    const botones = [...contenedor.querySelectorAll(".objetos li > button")];
    expect(botones.map((boton) => boton.textContent)).toEqual([
      "Mando",
      "Teléfono",
      "Vaso",
    ]);
    expect(contenedor.querySelector('a[href="/huesped"]')?.textContent).toBe(
      "Volver a tu habitación",
    );
  });
});
