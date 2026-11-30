// La pantalla `/huesped/recorrido` (SPEC-018), con el cliente mock y un lector QR falso.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "../api/cliente";
import { semilla } from "../api/semilla";
import {
  guardarCodigoEstancia,
  guardarEstanciaVinculada,
  guardarRol,
} from "../api/sesion";
import type { EtiquetaQR } from "../qr/parsearEtiqueta";
import { olvidarUltimo } from "../voz/decir";
import { guardarPreferenciaVoz } from "../voz/preferencia";
import { RegionAnuncios } from "../voz/RegionAnuncios";
import { Recorrido } from "./Recorrido";

vi.mock("../api/cliente", async () => {
  const { crearClienteMock } = await import("../api/mock");
  return { api: crearClienteMock() };
});

vi.mock("../qr/LectorQR", () => ({
  LectorQR: ({ onLeida }: { onLeida: (etiqueta: EtiquetaQR) => void }) => {
    const leer = (etiqueta: EtiquetaQR, texto: string) => (
      <button type="button" onClick={() => onLeida(etiqueta)}>
        {texto}
      </button>
    );
    return (
      <div className="lector-falso">
        {leer(
          { habitacion: "214", tipo: "zona", id: "mesilla-derecha" },
          "Leer la mesilla derecha",
        )}
        {leer(
          { habitacion: "214", tipo: "zona", id: "mesilla-izquierda" },
          "Leer la mesilla izquierda",
        )}
        {leer(
          { habitacion: "216", tipo: "zona", id: "mesilla-derecha" },
          "Leer otra habitación",
        )}
      </div>
    );
  },
}));

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const habitacion = semilla.habitaciones[0];
let contenedor: HTMLDivElement;
let raiz: Root;

async function pintar() {
  await act(async () => {
    raiz.render(
      <MemoryRouter initialEntries={["/huesped/recorrido"]}>
        <Routes>
          <Route path="/huesped/recorrido" element={<Recorrido />} />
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

function control(texto: string): HTMLElement {
  const encontrado = [...contenedor.querySelectorAll("button, a")].find(
    (elemento) => elemento.textContent === texto,
  );
  if (!(encontrado instanceof HTMLElement))
    throw new Error(`No está «${texto}»`);
  return encontrado;
}

/** Pulsa con el foco puesto, como con el teclado o el lector de pantalla. */
async function pulsar(texto: string): Promise<HTMLElement> {
  const boton = control(texto);
  boton.focus();
  await act(async () => boton.click());
  return boton;
}

/** Lo último anunciado en cada región: escriben el texto 100 ms después. */
async function anunciado(): Promise<{ educado: string; urgente: string }> {
  await act(() => new Promise((listo) => setTimeout(listo, 150)));
  return {
    educado: contenedor.querySelector('[role="status"]')?.textContent ?? "",
    urgente: contenedor.querySelector('[role="alert"]')?.textContent ?? "",
  };
}

const titulo = () =>
  contenedor.querySelector(".punto-recorrido h2")?.textContent;

describe("Recorrido", () => {
  beforeEach(() => {
    localStorage.clear();
    olvidarUltimo();
    guardarPreferenciaVoz("desactivada");
    guardarRol("huesped");
    guardarCodigoEstancia("214001");
    guardarEstanciaVinculada({
      ...semilla.estancias[0],
      consentimiento: {
        aceptado: true,
        guardar_perfil: false,
        fecha: "2026-12-03T09:00:00+00:00",
      },
    });
    contenedor = document.createElement("div");
    document.body.append(contenedor);
    raiz = createRoot(contenedor);
  });

  afterEach(() => {
    act(() => raiz.unmount());
    contenedor.remove();
    vi.restoreAllMocks();
  });

  it("sin estancia vinculada, lleva a /huesped/vincular", async () => {
    guardarCodigoEstancia(null);
    await pintar();

    expect(contenedor.querySelector("#destino")?.textContent).toBe("Vincular");
  });

  it("criterio 1: al abrir, enseña y dice la descripción de la habitación", async () => {
    await pintar();

    expect(document.title).toBe("Recorrido guiado · Mi Sitio");
    expect(contenedor.querySelector("h1")?.textContent).toBe(
      "Recorrido guiado",
    );
    expect(titulo()).toBe("Cómo es la habitación");
    expect(contenedor.textContent).toContain(habitacion.descripcion_audio);
    expect((await anunciado()).educado).toBe(habitacion.descripcion_audio);
  });

  it("criterios 2 y 3: «Siguiente», «Atrás» y «Repetir», con el foco en el botón pulsado", async () => {
    await pintar();
    await anunciado();

    await pulsar("Siguiente");
    const boton = await pulsar("Siguiente");
    expect(titulo()).toBe("Paso 2 de 6");
    expect(document.activeElement).toBe(boton);
    expect((await anunciado()).educado).toBe(
      `Paso 2 de 6. ${habitacion.recorrido[1].texto}`,
    );

    await pulsar("Repetir");
    expect((await anunciado()).educado).toBe(
      `Paso 2 de 6. ${habitacion.recorrido[1].texto}`,
    );

    const atras = await pulsar("Atrás");
    expect(titulo()).toBe("Paso 1 de 6");
    expect(document.activeElement).toBe(atras);
    await pulsar("Atrás");
    expect(titulo()).toBe("Cómo es la habitación");

    await pulsar("Atrás");
    expect(titulo()).toBe("Cómo es la habitación");
    expect((await anunciado()).educado).toBe(
      "Estás al principio del recorrido.",
    );
  });

  it("criterio 4: un paso con riesgo se dice como urgente y se marca «Atención»", async () => {
    await pintar();
    await anunciado();

    await pulsar("Siguiente");
    expect(titulo()).toBe("Paso 1 de 6");
    expect(contenedor.querySelector(".atencion")?.textContent).toBe(
      "⚠ Atención",
    );
    expect(
      contenedor.querySelector(".atencion [aria-hidden='true']"),
    ).not.toBeNull();
    expect((await anunciado()).urgente).toBe(
      `Paso 1 de 6. ${habitacion.recorrido[0].texto}`,
    );

    await pulsar("Siguiente");
    expect(contenedor.querySelector(".atencion")).toBeNull();
  });

  it("criterios 5, 6 y 7: en el paso con zona se puede escanear, o seguir sin hacerlo", async () => {
    await pintar();
    await pulsar("Siguiente");
    await pulsar("Siguiente");
    expect(contenedor.querySelector(".lector-falso")).toBeNull();

    await pulsar("Siguiente");
    expect(titulo()).toBe("Paso 3 de 6");
    expect(contenedor.querySelector(".lector-falso")).not.toBeNull();

    await pulsar("Leer la mesilla derecha");
    expect(contenedor.querySelector(".lectura")?.textContent).toBe(
      "Al escanear: Correcto. Esta es la mesilla derecha.",
    );
    expect((await anunciado()).educado).toBe(
      "Correcto. Esta es la mesilla derecha.",
    );

    await pulsar("Leer la mesilla izquierda");
    expect((await anunciado()).educado).toBe(
      "Esta es la mesilla izquierda. Busca la mesilla derecha.",
    );

    await pulsar("Leer otra habitación");
    expect((await anunciado()).educado).toBe(
      "Esta etiqueta no es de tu habitación. Busca la mesilla derecha.",
    );

    // Sin escanear también se sigue, y lo leído no pasa al paso siguiente.
    await pulsar("Siguiente");
    expect(titulo()).toBe("Paso 4 de 6");
    expect(contenedor.querySelector(".lectura")).toBeNull();

    // El paso siguiente pide la otra mesilla.
    await pulsar("Leer la mesilla izquierda");
    expect((await anunciado()).educado).toBe(
      "Correcto. Esta es la mesilla izquierda.",
    );
    await pulsar("Leer la mesilla derecha");
    expect((await anunciado()).educado).toBe(
      "Esta es la mesilla derecha. Busca la mesilla izquierda.",
    );
  });

  it("criterio 8: tras el último paso, «Fin del recorrido», empezar de nuevo o volver al inicio", async () => {
    await pintar();
    for (let i = 0; i < 6; i++) await pulsar("Siguiente");
    const boton = await pulsar("Siguiente");

    expect(titulo()).toBe("Fin del recorrido");
    expect((await anunciado()).educado).toMatch(/^Fin del recorrido\./);
    // El mismo botón pasa a «Empezar de nuevo»: el foco no se pierde.
    expect(boton.textContent).toBe("Empezar de nuevo");
    expect(document.activeElement).toBe(boton);
    expect(control("Volver al inicio").getAttribute("href")).toBe("/huesped");

    await pulsar("Empezar de nuevo");
    expect(titulo()).toBe("Cómo es la habitación");
    expect((await anunciado()).educado).toBe(habitacion.descripcion_audio);
  });

  it("si no se puede cargar, lo dice y deja volver a intentarlo", async () => {
    vi.spyOn(api, "habitacion").mockRejectedValueOnce(new Error("sin red"));
    await pintar();

    expect(contenedor.querySelector(".error-campo")?.textContent).toMatch(
      /No se ha podido cargar el recorrido/,
    );
    expect((await anunciado()).urgente).toMatch(
      /No se ha podido cargar el recorrido/,
    );

    await pulsar("Volver a intentarlo");
    await act(async () => {});
    expect(titulo()).toBe("Cómo es la habitación");
  });
});
