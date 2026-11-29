// <PasoZona> con el lector QR, el detector y la miniatura simulados: el flujo
// de una zona, sin cámara ni modelo. Lo que pide un móvil de verdad (la cámara
// del sistema, el tiempo del detector, VoiceOver) se comprueba a mano.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Deteccion, Habitacion } from "../contrato/tipos";
import type { EtiquetaQR } from "../qr/parsearEtiqueta";

const simulado = vi.hoisted(() => ({
  etiqueta: null as EtiquetaQR | null,
  detectar: vi.fn<(foto: Blob) => Promise<Deteccion[]>>(),
  anunciar: vi.fn<(texto: string) => void>(),
}));

// El lector: un botón que «lee» la etiqueta preparada en la prueba.
vi.mock("../qr/LectorQR", () => ({
  LectorQR: ({ onLeida }: { onLeida: (e: EtiquetaQR) => void }) => (
    <button type="button" onClick={() => onLeida(simulado.etiqueta!)}>
      Abrir lector QR
    </button>
  ),
}));
vi.mock("../deteccion", () => ({
  detectar: simulado.detectar,
  ErrorDetector: class extends Error {},
}));
vi.mock("../voz/anunciar", () => ({ anunciar: simulado.anunciar }));
vi.mock("./miniaturas", () => ({
  crearMiniatura: () => Promise.resolve(null),
}));

const { PasoZona } = await import("./PasoZona");

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const habitacion = {
  id: "214",
  zonas: [
    {
      id: "mesilla-derecha",
      nombre: "mesilla derecha",
      articulo: "la",
      area: "dormitorio",
    },
    { id: "lavabo", nombre: "lavabo", articulo: "el", area: "bano" },
  ],
  pasos: [{ id: "cama-bano", nombre: "de la cama al baño" }],
} as Habitacion;
const zonas = ["mesilla-derecha", "lavabo"];

const mando: Deteccion = {
  clase: "mando",
  confianza: 0.9,
  posicion: { lateral: "izquierda", fondo: "delante" },
  cx: 0.2,
  cy: 0.8,
};
const botella: Deteccion = {
  clase: "botella",
  confianza: 0.8,
  posicion: { lateral: "derecha", fondo: "detras" },
  cx: 0.8,
  cy: 0.2,
};

let contenedor: HTMLDivElement;
let raiz: Root;
let toques: number;
const onAceptar = vi.fn(() => Promise.resolve());

beforeEach(() => {
  contenedor = document.createElement("div");
  document.body.append(contenedor);
  raiz = createRoot(contenedor);
  toques = 0;
  onAceptar.mockClear();
  simulado.detectar.mockReset();
  simulado.anunciar.mockReset();
  simulado.etiqueta = {
    habitacion: "214",
    tipo: "zona",
    id: "mesilla-derecha",
  };
});

afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
});

async function pintar() {
  await act(async () => {
    raiz.render(
      <PasoZona habitacion={habitacion} zonas={zonas} onAceptar={onAceptar} />,
    );
  });
}

function boton(texto: string | RegExp): HTMLButtonElement {
  const encontrado = [...contenedor.querySelectorAll("button")].find((b) =>
    typeof texto === "string"
      ? b.textContent?.trim().endsWith(texto)
      : texto.test(b.textContent ?? ""),
  );
  if (!encontrado) throw new Error(`No hay botón «${texto}»`);
  return encontrado;
}

async function pulsar(texto: string | RegExp) {
  toques += 1;
  await act(async () => boton(texto).click());
}

/** «Hacer foto» abre la cámara del sistema; aquí se entrega la foto al input. */
async function hacerFoto(texto = "Hacer foto") {
  const input =
    contenedor.querySelector<HTMLInputElement>('input[type="file"]')!;
  const abrir = vi.spyOn(input, "click").mockImplementation(() => {});
  await pulsar(texto);
  expect(abrir).toHaveBeenCalled();
  const foto = new File(["x"], "foto.jpg", { type: "image/jpeg" });
  Object.defineProperty(input, "files", { value: [foto], configurable: true });
  await act(async () => {
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

const texto = () => contenedor.textContent ?? "";

describe("<PasoZona>", () => {
  it("escanear, foto y aceptar: tres toques, y entrega lo visto (criterios 1 y 10)", async () => {
    simulado.detectar.mockResolvedValue([mando, botella]);
    await pintar();

    await pulsar("Abrir lector QR");
    await hacerFoto();
    expect(texto()).toContain("Mando: delante a la izquierda");
    expect(texto()).toContain("Botella: detrás a la derecha");
    await pulsar("Aceptar");

    expect(toques).toBe(3);
    expect(onAceptar).toHaveBeenCalledWith(
      habitacion.zonas[0],
      [mando, botella],
      null,
    );
  });

  it("anuncia el resultado (criterio 9)", async () => {
    simulado.detectar.mockResolvedValue([mando, botella]);
    await pintar();
    await pulsar("Abrir lector QR");
    await hacerFoto();
    expect(simulado.anunciar).toHaveBeenCalledWith(
      "Mesilla derecha: mando y botella.",
    );
  });

  it("con otra habitación, la puerta o un paso, lo dice y no avanza (criterio 2)", async () => {
    await pintar();
    for (const etiqueta of [
      { habitacion: "215", tipo: "zona", id: "mesilla-derecha" },
      { habitacion: "214", tipo: "puerta", id: null },
      { habitacion: "214", tipo: "paso", id: "cama-bano" },
    ] as EtiquetaQR[]) {
      simulado.etiqueta = etiqueta;
      await pulsar("Abrir lector QR");
      expect(texto()).toContain("Escanea");
      expect(contenedor.querySelector("h2")?.textContent).toBe(
        "Escanea la etiqueta de la zona",
      );
    }
    expect(simulado.anunciar).toHaveBeenCalledTimes(3);
  });

  it("si no ve nada, pregunta y deja continuar (criterio 4)", async () => {
    simulado.detectar.mockResolvedValue([]);
    await pintar();
    await pulsar("Abrir lector QR");
    await hacerFoto();
    expect(texto()).toContain("No veo objetos en esta zona. ¿Es correcto?");
    await pulsar("Sí, es correcto");
    expect(onAceptar).toHaveBeenCalledWith(habitacion.zonas[0], [], null);
  });

  it("repetir la foto sustituye lo anterior (criterio 3)", async () => {
    simulado.detectar.mockResolvedValueOnce([mando]);
    simulado.detectar.mockResolvedValueOnce([botella]);
    await pintar();
    await pulsar("Abrir lector QR");
    await hacerFoto();
    expect(texto()).toContain("Mando");
    await hacerFoto("Hacer foto"); // sin miniatura, el botón dice «Hacer foto»
    expect(texto()).not.toContain("Mando:");
    await pulsar("Aceptar");
    expect(onAceptar).toHaveBeenCalledWith(
      habitacion.zonas[0],
      [botella],
      null,
    );
  });

  it("con el detector roto, se elige la zona y se añade a mano (criterio 5)", async () => {
    simulado.detectar.mockRejectedValue(new Error("sin modelo"));
    await pintar();
    await pulsar("Lavabo");
    await hacerFoto();
    expect(texto()).toContain("Añade los objetos a mano");

    await pulsar("Añadir objeto");
    await pulsar("Vaso");
    expect(texto()).toContain("¿Dónde está el vaso?");
    await pulsar("Detrás a la derecha");
    expect(texto()).toContain("Vaso: detrás a la derecha");
    await pulsar("Aceptar");

    expect(onAceptar).toHaveBeenCalledWith(
      habitacion.zonas[1],
      [
        {
          clase: "vaso",
          confianza: 1,
          posicion: { lateral: "derecha", fondo: "detras" },
          cx: 5 / 6,
          cy: 1 / 6,
        },
      ],
      null,
    );
  });

  it("quita una detección que es un error", async () => {
    simulado.detectar.mockResolvedValue([mando, botella]);
    await pintar();
    await pulsar("Abrir lector QR");
    await hacerFoto();
    await act(async () =>
      contenedor
        .querySelector<HTMLButtonElement>('button[aria-label="Quitar mando"]')!
        .click(),
    );
    await pulsar("Aceptar");
    expect(onAceptar).toHaveBeenCalledWith(
      habitacion.zonas[0],
      [botella],
      null,
    );
  });

  it("si falla el envío, lo dice y no pierde lo revisado", async () => {
    simulado.detectar.mockResolvedValue([mando]);
    onAceptar.mockRejectedValueOnce(new Error("Sin conexión."));
    await pintar();
    await pulsar("Abrir lector QR");
    await hacerFoto();
    await pulsar("Aceptar");
    expect(texto()).toContain("Sin conexión.");
    expect(texto()).toContain("Mando: delante a la izquierda");
    await pulsar("Aceptar");
    expect(onAceptar).toHaveBeenCalledTimes(2);
  });
});
