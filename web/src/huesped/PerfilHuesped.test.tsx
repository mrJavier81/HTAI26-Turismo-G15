// La pantalla `/huesped/perfil` (SPEC-019), con el cliente mock.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "../api/cliente";
import { FalloApi } from "../api/errores";
import { semilla } from "../api/semilla";
import {
  guardarCodigoEstancia,
  guardarEstanciaVinculada,
  guardarRol,
} from "../api/sesion";
import type { Perfil } from "../contrato/tipos";
import { olvidarUltimo } from "../voz/decir";
import { guardarPreferenciaVoz } from "../voz/preferencia";
import { RegionAnuncios } from "../voz/RegionAnuncios";
import { PerfilHuesped } from "./PerfilHuesped";

vi.mock("../api/cliente", async () => {
  const { crearClienteMock } = await import("../api/mock");
  return { api: crearClienteMock() };
});

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

let contenedor: HTMLDivElement;
let raiz: Root;

async function pintar() {
  await act(async () => {
    raiz.render(
      <MemoryRouter initialEntries={["/huesped/perfil"]}>
        <Routes>
          <Route path="/huesped/perfil" element={<PerfilHuesped />} />
          <Route
            path="/huesped/vincular"
            element={<p id="destino">Vincular</p>}
          />
        </Routes>
        <RegionAnuncios />
      </MemoryRouter>,
    );
  });
  // El perfil, la habitación y el estado llegan en promesas.
  await act(async () => {});
}

async function despintar() {
  await act(async () => raiz.unmount());
  raiz = createRoot(contenedor);
}

function boton(texto: string): HTMLButtonElement {
  const encontrado = [...contenedor.querySelectorAll("button")].find(
    (b) => b.textContent === texto,
  );
  if (!encontrado) throw new Error(`No está el botón «${texto}»`);
  return encontrado;
}

async function pulsar(texto: string) {
  const b = boton(texto);
  b.focus();
  await act(async () => b.click());
  await act(async () => {});
}

/** El control de la etiqueta `texto` dentro del objeto `objeto`. */
function campo<T extends HTMLElement>(objeto: string, texto: string): T {
  const articulo = [...contenedor.querySelectorAll("article")].find((a) =>
    a.querySelector("h3")?.textContent?.startsWith(objeto),
  );
  if (!articulo) throw new Error(`No está el objeto «${objeto}»`);
  const etiqueta = [...articulo.querySelectorAll("label")].find(
    (l) => l.textContent === texto,
  );
  const control = etiqueta && document.getElementById(etiqueta.htmlFor);
  if (!control) throw new Error(`No está «${texto}» en «${objeto}»`);
  return control as T;
}

function casilla(texto: string): HTMLInputElement {
  const etiqueta = [...contenedor.querySelectorAll("label")].find(
    (l) => l.textContent === texto,
  );
  const control = etiqueta && document.getElementById(etiqueta.htmlFor);
  if (!(control instanceof HTMLInputElement))
    throw new Error(`No está la casilla «${texto}»`);
  return control;
}

/** Cambia un <select> o un <input> como lo haría la persona. */
async function escribir(
  control: HTMLSelectElement | HTMLInputElement,
  valor: string,
) {
  const prototipo = Object.getPrototypeOf(control) as object;
  Object.getOwnPropertyDescriptor(prototipo, "value")?.set?.call(
    control,
    valor,
  );
  const evento = control instanceof HTMLSelectElement ? "change" : "input";
  await act(async () => {
    control.dispatchEvent(new Event(evento, { bubbles: true }));
  });
  await act(async () => {});
}

async function marcar(control: HTMLInputElement) {
  await act(async () => control.click());
  await act(async () => {});
}

async function anunciado(): Promise<{ educado: string; urgente: string }> {
  await act(() => new Promise((listo) => setTimeout(listo, 150)));
  return {
    educado: contenedor.querySelector('[role="status"]')?.textContent ?? "",
    urgente: contenedor.querySelector('[role="alert"]')?.textContent ?? "",
  };
}

const titulosObjetos = () =>
  [...contenedor.querySelectorAll("article h3")].map((h) => h.textContent);

function ultimoGuardado(espia: { mock: { calls: unknown[][] } }): Perfil {
  const llamadas = espia.mock.calls;
  return llamadas[llamadas.length - 1][1] as Perfil;
}

describe("PerfilHuesped", () => {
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

  it("enseña el perfil guardado, con su título y su <h1>", async () => {
    await pintar();

    expect(contenedor.querySelector("h1")?.textContent).toBe("Tu perfil");
    expect(document.title).toBe("Tu perfil · Mi Sitio");
    expect(titulosObjetos()).toEqual([
      "Botella",
      "Cepillo de dientes",
      "Libro",
    ]);
    expect(campo<HTMLInputElement>("Botella", "Imprescindible").checked).toBe(
      true,
    );
    expect(
      campo<HTMLInputElement>("Botella", "Lo necesito de noche").checked,
    ).toBe(true);
  });

  it("criterio 4: añade un objeto y elige nivel, zona y posición, con el teclado", async () => {
    const espia = vi.spyOn(api, "guardarPerfil");
    await pintar();

    await pulsar("Añadir mando");
    // El foco va al objeto nuevo, y se anuncia y se guarda.
    expect(document.activeElement?.textContent).toBe("Mando");
    expect((await anunciado()).educado).toBe("Has añadido el mando. Guardado.");
    expect(ultimoGuardado(espia).objetos.at(-1)).toMatchObject({
      clase: "mando",
      origen: "hotel",
    });

    await marcar(campo("Mando", "Imprescindible"));
    await escribir(campo("Mando", "Dónde lo quieres"), "mesilla-izquierda");
    await escribir(
      campo("Mando", "En qué parte de la zona"),
      "delante-derecha",
    );

    expect(ultimoGuardado(espia).objetos.at(-1)).toEqual({
      clase: "mando",
      origen: "hotel",
      nivel: "imprescindible",
      noche: false,
      zona_id: "mesilla-izquierda",
      posicion: { lateral: "derecha", fondo: "delante" },
    });
    expect((await anunciado()).educado).toBe("Guardado.");
    expect(contenedor.querySelector(".estado-guardado")?.textContent).toContain(
      "Guardado.",
    );
  });

  it("criterio 5: la posición se elige en una lista de nueve opciones con nombre", async () => {
    await pintar();
    expect(contenedor.textContent).not.toContain("En qué parte de la zona");

    await escribir(campo("Botella", "Dónde lo quieres"), "mesilla-derecha");

    const posicion = campo<HTMLSelectElement>(
      "Botella",
      "En qué parte de la zona",
    );
    expect(posicion.tagName).toBe("SELECT");
    expect([...posicion.options].map((o) => o.textContent)).toHaveLength(9);
    expect(posicion.selectedOptions[0].textContent).toBe("En el centro");
    expect(contenedor.querySelector("canvas, svg")).toBeNull();
  });

  it("«Donde lo deje» quita la zona y la posición", async () => {
    const espia = vi.spyOn(api, "guardarPerfil");
    await pintar();
    await escribir(campo("Botella", "Dónde lo quieres"), "mesilla-derecha");

    await escribir(campo("Botella", "Dónde lo quieres"), "");

    expect(ultimoGuardado(espia).objetos[0]).toMatchObject({
      zona_id: null,
      posicion: null,
    });
    expect(contenedor.textContent).not.toContain("En qué parte de la zona");
  });

  it("criterio 6: el alias no va en ninguna petición y sigue ahí al reabrir", async () => {
    const espia = vi.spyOn(api, "guardarPerfil");
    await pintar();

    await escribir(campo("Botella", "Cómo lo llamas tú"), "mi medicación");
    await marcar(campo("Botella", "Importante"));

    expect(espia).toHaveBeenCalled();
    for (const llamada of espia.mock.calls) {
      expect(JSON.stringify(llamada)).not.toContain("mi medicación");
    }
    expect(contenedor.querySelector("article h3")?.textContent).toBe(
      "Botella · mi medicación",
    );

    await despintar();
    await pintar();
    expect(campo<HTMLInputElement>("Botella", "Cómo lo llamas tú").value).toBe(
      "mi medicación",
    );
  });

  it("criterio 7: enseña lo que recibe el hotel", async () => {
    await pintar();
    for (const clase of ["mando", "teléfono", "vaso"]) {
      await pulsar(`Añadir ${clase}`);
    }
    // El cepillo deja de ser importante: queda una imprescindible, la botella.
    await marcar(campo("Cepillo de dientes", "Secundario"));

    const resumen = [
      ...contenedor.querySelectorAll(".resumen-perfil dl > div"),
    ].map((fila) => [
      fila.querySelector("dt")?.textContent,
      fila.querySelector("dd")?.textContent,
    ]);
    expect(resumen).toEqual([
      ["Objetos", "6"],
      ["Imprescindibles", "1"],
      ["Zonas de paso despejadas", "2"],
      ["Avisar antes de limpiar", "Sí"],
      ["Zonas que no se tocan", "Ninguna"],
    ]);
  });

  it("zonas de paso, avisar antes y «no tocar» se guardan al marcarlas", async () => {
    const espia = vi.spyOn(api, "guardarPerfil");
    await pintar();

    await marcar(casilla("De la cama al baño"));
    await marcar(casilla("Avisar antes de limpiar"));
    await marcar(casilla("Escritorio"));

    expect(ultimoGuardado(espia)).toMatchObject({
      pasos_despejados: ["entrada-cama"],
      preferencias: { avisar_antes: false, no_tocar: ["escritorio"] },
    });
  });

  it("quitar un objeto lo quita, lo anuncia y lleva el foco a «Tus objetos»", async () => {
    await pintar();

    await pulsar("Quitar libro");

    expect(titulosObjetos()).toEqual(["Botella", "Cepillo de dientes"]);
    expect(document.activeElement?.textContent).toBe("Tus objetos");
    expect((await anunciado()).educado).toBe("Has quitado el libro. Guardado.");
    expect(boton("Añadir libro")).toBeTruthy();
  });

  it("si no se puede guardar, lo dice unido al campo y no pierde lo elegido", async () => {
    const espia = vi
      .spyOn(api, "guardarPerfil")
      .mockRejectedValueOnce(new FalloApi(0, "Sin red"));
    await pintar();

    const noche = campo<HTMLInputElement>("Libro", "Lo necesito de noche");
    await marcar(noche);

    const error = contenedor.querySelector(".estado-guardado .error-campo");
    expect(error?.textContent).toContain("No se ha podido guardar.");
    expect(noche.checked).toBe(true);
    expect(noche.getAttribute("aria-describedby")).toBe(error?.id);
    expect((await anunciado()).urgente).toContain("No se ha podido guardar.");

    await pulsar("Volver a intentarlo");
    expect(espia).toHaveBeenCalledTimes(2);
    expect(ultimoGuardado(espia).objetos[2].noche).toBe(true);
    expect(contenedor.querySelector(".error-campo")).toBeNull();
  });
});
