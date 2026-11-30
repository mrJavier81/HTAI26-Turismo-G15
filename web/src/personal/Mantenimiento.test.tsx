// Mantenimiento en la ficha y en el cierre, contra el mock (SPEC-022): elegir
// las zonas al empezar (criterio 1), que solo salgan esas y sin lo personal
// (criterios 2 y 3), las dos acciones de más (criterios 5 y 6), el aviso
// (criterio 7), las zonas de paso (criterio 8) y que limpieza no cambia
// (criterio 9). Lo que decide el servidor se prueba en la API.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { crearClienteMock } from "../api/mock";
import { guardarRol } from "../api/sesion";
import type { Habitacion, Intervencion, Rol } from "../contrato/tipos";
import type { EtiquetaQR } from "../qr/parsearEtiqueta";
import { borrarCapturas } from "./miniaturas";

const simulado = vi.hoisted(() => ({
  api: null as unknown,
  anunciar: vi.fn<(texto: string, opciones?: { urgente?: boolean }) => void>(),
}));
vi.mock("../api/cliente", () => ({
  get api() {
    return simulado.api;
  },
}));
vi.mock("../voz/anunciar", () => ({ anunciar: simulado.anunciar }));
// El cierre trae la foto de las zonas de paso (SPEC-021): aquí no se usa.
vi.mock("../qr/LectorQR", () => ({
  LectorQR: ({ onLeida }: { onLeida: (e: EtiquetaQR) => void }) => (
    <button type="button" onClick={() => onLeida(null as never)}>
      Abrir lector QR
    </button>
  ),
}));
vi.mock("../deteccion", () => ({
  detectar: vi.fn(),
  ErrorDetector: class extends Error {},
}));

const { Cierre } = await import("./Cierre");
const { FichaHabitacion } = await import("./FichaHabitacion");

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const ERROR_SIN_ZONAS =
  "No has elegido ninguna zona. Marca al menos una y vuelve a pulsar «Empezar».";
const AVISO =
  "Mantenimiento ha terminado a las 16:05. " +
  "Se ha sustituido el mando; está en la mesilla derecha, delante a la izquierda. " +
  "El teléfono no está disponible: vuelve mañana.";

let mock: ReturnType<typeof crearClienteMock>;
let habitacion: Habitacion;
let contenedor: HTMLDivElement;
let raiz: Root;
const abiertas: string[] = [];

beforeEach(async () => {
  localStorage.clear();
  simulado.anunciar.mockReset();
  mock = crearClienteMock();
  simulado.api = mock;
  habitacion = await mock.habitacion("214");
  contenedor = document.createElement("div");
  document.body.append(contenedor);
  raiz = createRoot(contenedor);
});

afterEach(async () => {
  act(() => raiz.unmount());
  contenedor.remove();
  for (const id of abiertas.splice(0)) await borrarCapturas(id);
});

/** Deja que terminen las peticiones al mock. */
async function esperar() {
  await act(async () => {
    await new Promise((listo) => setTimeout(listo, 0));
  });
}

/** La pantalla a la que lleva «Empezar»: enseña la ruta. */
function Destino() {
  return <p id="destino">{useLocation().pathname}</p>;
}

async function abrir(ruta: string) {
  await act(async () => {
    raiz.render(
      <MemoryRouter
        initialEntries={[{ pathname: ruta, state: { habitacion } }]}
      >
        <Routes>
          <Route
            path="/personal/habitacion/:habitacion"
            element={<FichaHabitacion />}
          />
          <Route
            path="/personal/intervencion/:id/entrada"
            element={<Destino />}
          />
          <Route
            path="/personal/intervencion/:id/cierre"
            element={<Cierre />}
          />
        </Routes>
      </MemoryRouter>,
    );
  });
  await esperar();
}

const abrirFicha = (rol: Rol) => {
  guardarRol(rol);
  return abrir("/personal/habitacion/214");
};

const texto = () => contenedor.textContent ?? "";

/** El texto visible de un control: sin lo que solo oye el lector ni los iconos. */
function visible(elemento: Element): string {
  const copia = elemento.cloneNode(true) as HTMLElement;
  copia
    .querySelectorAll(".solo-lector, [aria-hidden]")
    .forEach((oculto) => oculto.remove());
  return copia.textContent?.trim() ?? "";
}

const botones = (dentro: Element = contenedor) => [
  ...dentro.querySelectorAll("button"),
];

function boton(textoBoton: string, dentro: Element = contenedor) {
  const encontrado = botones(dentro).find((b) => visible(b) === textoBoton);
  if (!encontrado) throw new Error(`No hay ningún botón «${textoBoton}».`);
  return encontrado;
}

async function pulsar(textoBoton: string, dentro: Element = contenedor) {
  const elegido = boton(textoBoton, dentro);
  await act(async () => elegido.click());
  await esperar();
}

/** Las casillas de las zonas, con el texto de su etiqueta. */
const casillas = () =>
  [
    ...contenedor.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'),
  ].map((casilla) => ({
    casilla,
    etiqueta: casilla.closest("label")?.textContent,
  }));

async function marcar(etiqueta: string) {
  const zona = casillas().find((c) => c.etiqueta === etiqueta);
  if (!zona) throw new Error(`No hay ninguna casilla «${etiqueta}».`);
  await act(async () => zona.casilla.click());
}

function fila(nombre: string): HTMLLIElement {
  const encontrada = [
    ...contenedor.querySelectorAll<HTMLLIElement>(".checklist-items > li"),
  ].find((li) => li.querySelector(".objeto-nombre")?.textContent === nombre);
  if (!encontrada) throw new Error(`No hay ninguna fila «${nombre}».`);
  return encontrada;
}

const estado = (nombre: string) =>
  fila(nombre).querySelector(".estado-item")?.textContent;

const acciones = (nombre: string) => botones(fila(nombre)).map(visible);

async function escribir(input: HTMLInputElement, valor: string) {
  const poner = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value",
  )!.set!;
  await act(async () => {
    poner.call(input, valor);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

const ultimoAnuncio = () => simulado.anunciar.mock.lastCall;

/** Una intervención con la referencia fijada, abierta en el cierre. */
async function enElCierre(rol: Rol, zonas?: string[]): Promise<Intervencion> {
  guardarRol(rol);
  const intervencion = await (zonas
    ? mock.crearIntervencion("est-demo", { zonas })
    : mock.crearIntervencion("est-demo"));
  abiertas.push(intervencion.id);
  for (const zona of intervencion.zonas) {
    await mock.capturarEntrada(intervencion.id, zona, { detecciones: [] });
  }
  await mock.fijarEntrada(intervencion.id);
  return intervencion;
}

const abrirCierre = (intervencion: Intervencion) =>
  abrir(`/personal/intervencion/${intervencion.id}/cierre`);

describe("elegir las zonas en la ficha (criterio 1)", () => {
  it("con rol de mantenimiento, «Empezar» va precedido de las zonas de la habitación", async () => {
    await abrirFicha("mantenimiento");

    const grupo = contenedor.querySelector("fieldset.elegir-zonas");
    expect(grupo?.querySelector("legend")?.textContent).toBe(
      "¿En qué zonas vas a trabajar?",
    );
    expect(casillas().map((c) => c.etiqueta)).toEqual([
      "Mesilla derecha",
      "Mesilla izquierda",
      "Escritorio",
      "Lavabo",
    ]);
    // Ninguna viene marcada: se elige dónde se va a trabajar.
    expect(casillas().every((c) => !c.casilla.checked)).toBe(true);
  });

  it("sin ninguna zona marcada no empieza: dice qué pasa, lo une a las casillas y lleva el foco a la primera", async () => {
    const crear = vi.spyOn(mock, "crearIntervencion");
    await abrirFicha("mantenimiento");

    await pulsar("Empezar");

    expect(crear).not.toHaveBeenCalled();
    const error = contenedor.querySelector(".elegir-zonas .error-campo");
    expect(error?.textContent).toBe(`⚠️ ${ERROR_SIN_ZONAS}`);
    for (const { casilla } of casillas()) {
      expect(casilla.getAttribute("aria-describedby")).toBe(error?.id);
    }
    expect(ultimoAnuncio()).toEqual([ERROR_SIN_ZONAS, { urgente: true }]);
    expect(document.activeElement).toBe(casillas()[0].casilla);

    // Al marcar una, el error se va y lo marcado sigue ahí.
    await marcar("Lavabo");
    expect(contenedor.querySelector(".elegir-zonas .error-campo")).toBeNull();
    expect(casillas()[3].casilla.checked).toBe(true);
  });

  it("con zonas marcadas, crea la intervención solo con esas y abre la captura de entrada", async () => {
    const crear = vi.spyOn(mock, "crearIntervencion");
    await abrirFicha("mantenimiento");

    await marcar("Lavabo");
    await marcar("Mesilla derecha");
    await marcar("Escritorio");
    await marcar("Escritorio"); // Se puede desmarcar.
    await pulsar("Empezar");

    expect(crear).toHaveBeenCalledExactlyOnceWith("est-demo", {
      zonas: ["mesilla-derecha", "lavabo"],
    });
    const abierta = (await mock.ficha("214")).intervencion_abierta!;
    abiertas.push(abierta.id);
    expect(abierta.rol).toBe("mantenimiento");
    expect(abierta.zonas).toEqual(["mesilla-derecha", "lavabo"]);
    expect(contenedor.querySelector("#destino")?.textContent).toBe(
      `/personal/intervencion/${abierta.id}/entrada`,
    );
  });

  it("con rol de limpieza no hay nada que elegir y se cubren todas las zonas (criterio 9)", async () => {
    const crear = vi.spyOn(mock, "crearIntervencion");
    await abrirFicha("limpieza");

    expect(contenedor.querySelector("fieldset.elegir-zonas")).toBeNull();
    expect(casillas()).toEqual([]);
    await pulsar("Empezar");

    expect(crear).toHaveBeenCalledExactlyOnceWith("est-demo");
    const abierta = (await mock.ficha("214")).intervencion_abierta!;
    abiertas.push(abierta.id);
    expect(abierta.zonas).toHaveLength(4);
  });
});

describe("el cierre de mantenimiento", () => {
  it("solo trae los objetos del hotel de las zonas elegidas (criterios 2 y 3)", async () => {
    const intervencion = await enElCierre("mantenimiento", [
      "mesilla-derecha",
      "escritorio",
    ]);
    await abrirCierre(intervencion);

    const nombres = [
      ...contenedor.querySelectorAll(".checklist-zona .objeto-nombre"),
    ].map((n) => n.textContent);
    // Ni la botella (personal, en la mesilla) ni el vaso (del lavabo).
    expect(nombres).toEqual(["Mando", "Teléfono"]);
    expect(texto()).not.toMatch(/botella|cepillo/i);
  });

  it("cada objeto lleva dos acciones más, y «Cambio justificado» no las repite", async () => {
    const intervencion = await enElCierre("mantenimiento", ["mesilla-derecha"]);
    await abrirCierre(intervencion);

    expect(acciones("Mando")).toEqual([
      "Hecho",
      "Cambio justificado",
      "Sustituido",
      "No disponible",
    ]);
    // Cada botón dice al lector de pantalla de qué objeto es.
    expect(boton("Sustituido", fila("Mando")).textContent).toContain(
      "Sustituido: mando",
    );
    expect(boton("No disponible", fila("Mando")).textContent).toContain(
      "No disponible: mando",
    );

    await pulsar("Cambio justificado", fila("Mando"));
    expect(
      [...fila("Mando").querySelectorAll(".opciones button")].map(visible),
    ).toEqual([
      "Retirado para lavar",
      "Colgado o guardado",
      "Apartado del paso",
    ]);
  });

  it("«Sustituido» deja el ítem resuelto con un toque (criterio 5)", async () => {
    const confirmar = vi.spyOn(mock, "confirmar");
    const intervencion = await enElCierre("mantenimiento", ["mesilla-derecha"]);
    await abrirCierre(intervencion);

    await pulsar("Sustituido", fila("Mando"));

    expect(confirmar).toHaveBeenCalledExactlyOnceWith(intervencion.id, {
      objeto_id: "obj-mando",
      tipo: "justificado",
      motivo: "sustituido",
      nueva_zona_id: null,
    });
    expect(estado("Mando")).toBe("📝 Justificado: sustituido");
    expect(acciones("Mando")).toEqual([]);
    expect(document.activeElement).toBe(fila("Mando"));
    expect(ultimoAnuncio()).toEqual([
      "Mando: justificado, sustituido. 1 de 1 en su sitio.",
    ]);
  });

  it("un objeto que la foto ve en su sitio se puede marcar como sustituido (criterio 5)", async () => {
    const intervencion = await enElCierre("mantenimiento", ["mesilla-derecha"]);
    // La mesilla, dos veces: a la segunda el mock ve el mando en su tercio.
    for (let n = 0; n < 2; n++) {
      await mock.capturarSalida(intervencion.id, "mesilla-derecha", {
        detecciones: [],
      });
    }
    await abrirCierre(intervencion);

    expect(estado("Mando")).toBe("✅ En su sitio");
    expect(acciones("Mando")).toEqual(["Sustituido", "No disponible"]);

    await pulsar("Sustituido", fila("Mando"));

    expect(estado("Mando")).toBe("📝 Justificado: sustituido");
  });

  it("«No disponible» pide una nota opcional, con su etiqueta, y deja el ítem justificado (criterio 6)", async () => {
    const confirmar = vi.spyOn(mock, "confirmar");
    const intervencion = await enElCierre("mantenimiento", ["escritorio"]);
    await abrirCierre(intervencion);
    const abrirNota = boton("No disponible", fila("Teléfono"));
    expect(abrirNota.getAttribute("aria-expanded")).toBe("false");

    await pulsar("No disponible", fila("Teléfono"));

    expect(abrirNota.getAttribute("aria-expanded")).toBe("true");
    const campo =
      fila("Teléfono").querySelector<HTMLInputElement>('input[type="text"]')!;
    const etiqueta = fila("Teléfono").querySelector(`label[for="${campo.id}"]`);
    expect(etiqueta?.textContent).toBe("Nota para el huésped (opcional)");
    expect(campo.maxLength).toBe(80);
    const ayuda = document.getElementById(
      campo.getAttribute("aria-describedby")!,
    );
    expect(ayuda?.textContent).toContain("El huésped la oirá en el aviso");
    expect(confirmar).not.toHaveBeenCalled();

    await escribir(campo, "vuelve mañana");
    await pulsar("Marcar como no disponible", fila("Teléfono"));

    expect(confirmar).toHaveBeenCalledExactlyOnceWith(intervencion.id, {
      objeto_id: "obj-telefono",
      tipo: "justificado",
      motivo: "en_reparacion",
      nueva_zona_id: null,
      nota: "vuelve mañana",
    });
    expect(estado("Teléfono")).toBe("📝 Justificado: no disponible");
    expect(fila("Teléfono").textContent).toContain(
      "Nota para el huésped: vuelve mañana.",
    );
    expect(acciones("Teléfono")).toEqual([]);
    expect(ultimoAnuncio()).toEqual([
      "Teléfono: justificado, no disponible. 1 de 1 en su sitio.",
    ]);
  });

  it("«No disponible» también vale sin nota", async () => {
    const confirmar = vi.spyOn(mock, "confirmar");
    const intervencion = await enElCierre("mantenimiento", ["escritorio"]);
    await abrirCierre(intervencion);

    await pulsar("No disponible", fila("Teléfono"));
    await pulsar("Marcar como no disponible", fila("Teléfono"));

    expect(confirmar.mock.lastCall?.[1]).toMatchObject({ nota: null });
    expect(estado("Teléfono")).toBe("📝 Justificado: no disponible");
    expect(fila("Teléfono").textContent).not.toContain("Nota para el huésped");
  });

  it("exige las zonas de paso y, al cerrar, enseña el aviso con lo sustituido y lo no disponible (criterios 7 y 8)", async () => {
    const intervencion = await enElCierre("mantenimiento", [
      "mesilla-derecha",
      "escritorio",
    ]);
    await abrirCierre(intervencion);
    await pulsar("Sustituido", fila("Mando"));
    await pulsar("No disponible", fila("Teléfono"));
    await escribir(
      fila("Teléfono").querySelector<HTMLInputElement>('input[type="text"]')!,
      "vuelve mañana",
    );
    await pulsar("Marcar como no disponible", fila("Teléfono"));

    // Criterio 8: los objetos están resueltos, pero faltan las zonas de paso.
    await pulsar("Habitación revisada");
    expect(texto()).toContain("Todavía no se puede cerrar la habitación.");
    expect(texto()).toContain(
      "Falta confirmar la zona de paso de la cama al baño.",
    );
    expect((await mock.checklist(intervencion.id)).intervencion.fase).toBe(
      "salida",
    );

    await pulsar("Despejado", fila("De la entrada a la cama"));
    await pulsar("Despejado", fila("De la cama al baño"));
    await pulsar("Habitación revisada");

    expect(contenedor.querySelector(".aviso-huesped")?.textContent).toBe(AVISO);
  });
});

describe("el cierre de limpieza no cambia (criterio 9)", () => {
  it("trae los cinco objetos, con sus dos acciones y sus cinco motivos", async () => {
    const intervencion = await enElCierre("limpieza");
    await abrirCierre(intervencion);

    expect(
      [...contenedor.querySelectorAll(".checklist-zona .objeto-nombre")].map(
        (n) => n.textContent,
      ),
    ).toContain("Botella");
    expect(acciones("Mando")).toEqual(["Hecho", "Cambio justificado"]);

    await pulsar("Cambio justificado", fila("Mando"));
    expect(
      [...fila("Mando").querySelectorAll(".opciones button")].map(visible),
    ).toEqual([
      "Retirado para lavar",
      "Colgado o guardado",
      "Apartado del paso",
      "En reparación",
      "Sustituido",
    ]);

    await pulsar("En reparación", fila("Mando"));
    expect(estado("Mando")).toBe("📝 Justificado: en reparación");
  });
});
