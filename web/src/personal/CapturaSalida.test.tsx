// La pantalla de la captura de salida contra el mock, con sus tres checklists
// fijos: todo pendiente, el mando movido al escritorio y todo en su sitio. Las
// zonas se capturan como lo haría Rosa sin cámara: elegir la zona, «Sin foto»
// y aceptar. El paso de cada zona se prueba en PasoZona.test.tsx; la
// comparación de verdad, en la API.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { crearClienteMock } from "../api/mock";
import type { Habitacion, Intervencion } from "../contrato/tipos";
import { borrarCapturas, guardarCaptura, leerCapturas } from "./miniaturas";

const simulado = vi.hoisted(() => ({
  api: null as unknown,
  anunciar: vi.fn<(texto: string) => void>(),
}));
vi.mock("../api/cliente", () => ({
  get api() {
    return simulado.api;
  },
}));
// El lector QR pide cámara: aquí no hace falta.
vi.mock("../qr/LectorQR", () => ({ LectorQR: () => null }));
vi.mock("../voz/anunciar", () => ({ anunciar: simulado.anunciar }));

const { CapturaSalida } = await import("./CapturaSalida");

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const INSTRUCCION_MANDO =
  "Mando: está en el escritorio. Va en la mesilla derecha, delante a la izquierda.";

let mock: ReturnType<typeof crearClienteMock>;
let habitacion: Habitacion;
let intervencion: Intervencion;
let contenedor: HTMLDivElement;
let raiz: Root;

/** Abre una intervención y captura todas las zonas de entrada, sin fijar. */
async function prepararEntrada() {
  intervencion = await mock.crearIntervencion("est-demo");
  for (const zona of intervencion.zonas) {
    await mock.capturarEntrada(intervencion.id, zona, { detecciones: [] });
  }
}

beforeEach(async () => {
  localStorage.clear();
  simulado.anunciar.mockReset();
  // jsdom no tiene direcciones blob:.
  URL.createObjectURL = vi.fn(() => "blob:miniatura-de-entrada");
  URL.revokeObjectURL = vi.fn();
  mock = crearClienteMock();
  simulado.api = mock;
  habitacion = await mock.habitacion("214");
  await prepararEntrada();
  await mock.fijarEntrada(intervencion.id);
  contenedor = document.createElement("div");
  document.body.append(contenedor);
  raiz = createRoot(contenedor);
});

afterEach(async () => {
  act(() => raiz.unmount());
  contenedor.remove();
  await borrarCapturas(intervencion.id);
});

/** Deja que terminen las peticiones al mock. */
async function esperar() {
  await act(async () => {
    await new Promise((listo) => setTimeout(listo, 0));
  });
}

/** Abre la pantalla como la abre la entrada (con `state`) o como una URL pegada (sin él). */
async function abrir(conEstado = true) {
  const ruta = `/personal/intervencion/${intervencion.id}/salida`;
  await act(async () => {
    raiz.render(
      <MemoryRouter
        initialEntries={[
          { pathname: ruta, state: conEstado ? { habitacion } : null },
        ]}
      >
        <Routes>
          <Route
            path="/personal/intervencion/:id/salida"
            element={<CapturaSalida />}
          />
        </Routes>
      </MemoryRouter>,
    );
  });
  await esperar();
}

async function recargar(conEstado = false) {
  act(() => raiz.unmount());
  raiz = createRoot(contenedor);
  await abrir(conEstado);
}

async function pulsar(textoBoton: string) {
  const boton = [...contenedor.querySelectorAll("button")].find((b) =>
    b.textContent?.includes(textoBoton),
  );
  if (!boton) throw new Error(`No hay ningún botón con «${textoBoton}».`);
  await act(async () => boton.click());
  await esperar();
}

/** Captura una zona sin cámara: elegirla, «Sin foto» y aceptar la lista vacía. */
async function capturar(nombreZona: string) {
  await pulsar(nombreZona);
  await pulsar("Sin foto: añadir a mano");
  await pulsar("Sí, es correcto");
}

const texto = () => contenedor.textContent ?? "";

/** Cada ítem del checklist: «Mando» → su <li>. */
function item(nombre: string): HTMLLIElement {
  const encontrado = [
    ...contenedor.querySelectorAll<HTMLLIElement>(".checklist-items > li"),
  ].find((li) => li.querySelector(".objeto-nombre")?.textContent === nombre);
  if (!encontrado) throw new Error(`No hay ningún ítem «${nombre}».`);
  return encontrado;
}

const estado = (nombre: string) =>
  item(nombre).querySelector(".estado-item")?.textContent;

function estados(): Record<string, string | null | undefined> {
  return Object.fromEntries(
    ["Mando", "Botella", "Teléfono", "Vaso", "Cepillo de dientes"].map(
      (nombre) => [nombre, estado(nombre)],
    ),
  );
}

const ultimoAnuncio = () => simulado.anunciar.mock.lastCall?.[0];

describe("captura de salida", () => {
  it("recién fijada la referencia, todos los ítems salen en Pendiente (criterio 1)", async () => {
    await abrir();

    expect(estados()).toEqual({
      Mando: "⏳ Pendiente",
      Botella: "⏳ Pendiente",
      Teléfono: "⏳ Pendiente",
      Vaso: "⏳ Pendiente",
      "Cepillo de dientes": "⏳ Pendiente",
    });
    expect(texto()).toContain("Habitación 214 · 0 de 5 en su sitio.");
    expect(document.title).toBe("Captura de salida · Mi Sitio");
  });

  it("el checklist va por zonas, con el imprescindible destacado y primero en la suya", async () => {
    await abrir();

    const zonas = [...contenedor.querySelectorAll(".checklist-zona")].map(
      (seccion) => ({
        zona: seccion.querySelector("h3")?.textContent,
        objetos: [...seccion.querySelectorAll(".objeto-nombre")].map(
          (nombre) => nombre.textContent,
        ),
      }),
    );
    // El mock manda el mando antes que la botella: la pantalla la adelanta.
    expect(zonas).toEqual([
      { zona: "Mesilla derecha", objetos: ["Botella", "Mando"] },
      { zona: "Escritorio", objetos: ["Teléfono"] },
      { zona: "Lavabo", objetos: ["Vaso", "Cepillo de dientes"] },
    ]);
    expect(item("Botella").textContent).toContain("Imprescindible");
    expect(item("Mando").textContent).not.toContain("Imprescindible");
  });

  it("capturar una zona con todo en su sitio pasa sus ítems a «En su sitio» y lo anuncia (criterios 2, 7 y 8)", async () => {
    await abrir();
    await capturar("Lavabo");

    expect(estados()).toEqual({
      Mando: "⏳ Pendiente",
      Botella: "⏳ Pendiente",
      Teléfono: "⏳ Pendiente",
      Vaso: "✅ En su sitio",
      "Cepillo de dientes": "✅ En su sitio",
    });
    expect(texto()).toContain("2 de 5 en su sitio.");
    expect(ultimoAnuncio()).toBe(
      "Vaso: en su sitio. Cepillo de dientes: en su sitio. 2 de 5 en su sitio.",
    );
  });

  it("el mando movido sale con la instrucción del servidor y la miniatura de entrada (criterios 3 y 4)", async () => {
    await guardarCaptura({
      intervencion_id: intervencion.id,
      fase: "entrada",
      zona_id: "mesilla-derecha",
      miniatura: new Blob(["foto"], { type: "image/jpeg" }),
      detecciones: [],
      guardada_en: "2026-12-03T10:00:00.000Z",
    });
    await abrir();
    // Mientras está pendiente no hay nada que recolocar: sin miniatura.
    expect(item("Mando").querySelector("img")).toBeNull();

    await capturar("Mesilla derecha");

    expect(estado("Mando")).toBe("↔️ Movido");
    expect(item("Mando").textContent).toContain(INSTRUCCION_MANDO);
    const miniatura = item("Mando").querySelector("img");
    expect(miniatura?.getAttribute("alt")).toBe(
      "Foto de entrada de la mesilla derecha",
    );
    expect(miniatura?.getAttribute("src")).toBe("blob:miniatura-de-entrada");
    // La botella, de la misma zona, está en su sitio: sin instrucción ni foto.
    expect(estado("Botella")).toBe("✅ En su sitio");
    expect(item("Botella").querySelector("img")).toBeNull();
    expect(ultimoAnuncio()).toBe(
      `Botella: en su sitio. ${INSTRUCCION_MANDO} 1 de 5 en su sitio.`,
    );
  });

  it("sin miniatura en este móvil, el ítem movido se enseña sin ella", async () => {
    await abrir();
    await capturar("Mesilla derecha");

    expect(estado("Mando")).toBe("↔️ Movido");
    expect(item("Mando").textContent).toContain(INSTRUCCION_MANDO);
    expect(item("Mando").querySelector("img")).toBeNull();
  });

  it("tras recolocar y repetir la foto de la zona, el ítem pasa a «En su sitio» (criterio 5)", async () => {
    await abrir();
    await capturar("Mesilla derecha");
    expect(estado("Mando")).toBe("↔️ Movido");

    // La lista de zonas dice que ya está capturada y que se puede repetir.
    expect(texto()).toContain("Mesilla derecha · capturada, repetir");
    await capturar("Mesilla derecha");

    expect(estado("Mando")).toBe("✅ En su sitio");
    expect(item("Mando").textContent).not.toContain("escritorio");
    expect(ultimoAnuncio()).toBe("Mando: en su sitio. 2 de 5 en su sitio.");
  });

  it("al recargar, el checklist sigue como estaba, aun sin state (criterio 9)", async () => {
    await abrir();
    await capturar("Mesilla derecha");
    await capturar("Lavabo");
    const antes = estados();

    await recargar();

    expect(estados()).toEqual(antes);
    expect(antes.Mando).toBe("↔️ Movido");
    expect(item("Mando").textContent).toContain(INSTRUCCION_MANDO);
    expect(texto()).toContain("3 de 5 en su sitio.");
    expect(texto()).toContain("Mesilla derecha · capturada, repetir");
  });

  it("solo sube el JSON de las detecciones", async () => {
    const capturarSalida = vi.spyOn(mock, "capturarSalida");
    await abrir();
    await capturar("Escritorio");

    expect(capturarSalida).toHaveBeenCalledWith(intervencion.id, "escritorio", {
      detecciones: [],
    });
  });

  it("el botón del cierre lleva a la SPEC-012 y dice qué queda", async () => {
    await abrir();
    const enlace = () =>
      [...contenedor.querySelectorAll("a")].find(
        (a) => a.textContent === "Ir al cierre",
      )!;
    const descripcion = () =>
      document.getElementById(enlace().getAttribute("aria-describedby")!)
        ?.textContent;

    expect(enlace().getAttribute("href")).toBe(
      `/personal/intervencion/${intervencion.id}/cierre`,
    );
    // La mesilla izquierda no tiene objetos que seguir: no hace falta su foto.
    expect(descripcion()).toBe(
      "Faltan por capturar: mesilla derecha, escritorio y lavabo. Lo que no puedas dejar en su sitio se resuelve en el cierre.",
    );

    await mock.capturarSalida(intervencion.id, "mesilla-derecha", {
      detecciones: [],
    });
    await recargar(true);
    expect(descripcion()).toBe(
      "Faltan por capturar: escritorio y lavabo. Lo que no puedas dejar en su sitio se resuelve en el cierre.",
    );

    for (const zona of ["mesilla-derecha", "escritorio", "lavabo"]) {
      await mock.capturarSalida(intervencion.id, zona, { detecciones: [] });
    }
    await recargar(true);
    expect(descripcion()).toBe("Todo está en su sitio.");
  });

  it("si la referencia aún no está fijada, lo dice y manda a la ficha", async () => {
    localStorage.clear();
    await prepararEntrada();
    await abrir();

    expect(contenedor.querySelector('[role="alert"]')?.textContent).toContain(
      "Aún no hay checklist: termina la captura de entrada y fija la referencia.",
    );
    const enlace = contenedor.querySelector<HTMLAnchorElement>("a.boton");
    expect(enlace?.textContent).toBe("Volver a la ficha");
    expect(enlace?.getAttribute("href")).toBe("/personal/habitacion/214");
    // Reintentar no arregla un 409.
    expect(contenedor.querySelector("button")).toBeNull();
  });

  it("sin state ni nada recordado, manda a escanear la puerta", async () => {
    await abrir(false);
    const enlace = contenedor.querySelector<HTMLAnchorElement>("a.boton");
    expect(enlace?.textContent).toBe("Escanear la puerta");
    expect(enlace?.getAttribute("href")).toBe("/personal");
  });

  it("una intervención cerrada lo dice, no deja cambiar nada y borra sus miniaturas (SPEC-012, criterio 9)", async () => {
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

    await abrir();

    expect(contenedor.querySelector('[role="alert"]')?.textContent).toContain(
      "Esta intervención ya está cerrada. Para volver a revisar la habitación, abre una nueva desde la ficha.",
    );
    // Ni zonas que capturar, ni checklist, ni cierre: solo volver a la ficha.
    expect(contenedor.querySelector("button")).toBeNull();
    expect(contenedor.querySelector(".checklist-items")).toBeNull();
    const enlaces = [...contenedor.querySelectorAll("a")];
    expect(enlaces.map((a) => a.textContent)).toEqual(["Volver a la ficha"]);
    expect(await leerCapturas(intervencion.id)).toEqual([]);
  });
});
