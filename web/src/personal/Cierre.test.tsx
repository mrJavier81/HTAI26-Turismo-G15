// La pantalla de confirmaciones y cierre contra el mock (SPEC-012). El mock
// recuerda lo confirmado y dice qué bloquea el cierre con las frases de la
// API; la decisión de verdad se prueba en la API (SPEC-004 y SPEC-005).

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FalloApi } from "../api/errores";
import { crearClienteMock } from "../api/mock";
import type { Deteccion, Habitacion, Intervencion } from "../contrato/tipos";
import type { EtiquetaQR } from "../qr/parsearEtiqueta";
import { borrarCapturas, guardarCaptura, leerCapturas } from "./miniaturas";

const simulado = vi.hoisted(() => ({
  api: null as unknown,
  anunciar: vi.fn<(texto: string, opciones?: { urgente?: boolean }) => void>(),
  etiqueta: null as EtiquetaQR | null,
  detectar: vi.fn<(foto: Blob) => Promise<Deteccion[]>>(),
}));
vi.mock("../api/cliente", () => ({
  get api() {
    return simulado.api;
  },
}));
vi.mock("../voz/anunciar", () => ({ anunciar: simulado.anunciar }));
// SPEC-021: el lector QR es un botón que «lee» la etiqueta preparada en la
// prueba, y el detector devuelve lo que la prueba le diga.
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

const { Cierre } = await import("./Cierre");

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const AVISO_MOCK = "Limpieza terminada a las 11:42. Todo en su sitio.";
const BLOQUEO_BOTELLA = "Falta confirmar la botella (imprescindible).";
const BLOQUEO_ENTRADA =
  "Falta confirmar la zona de paso de la entrada a la cama.";
const BLOQUEO_BANO = "Falta confirmar la zona de paso de la cama al baño.";

let mock: ReturnType<typeof crearClienteMock>;
let habitacion: Habitacion;
let intervencion: Intervencion;
let contenedor: HTMLDivElement;
let raiz: Root;

beforeEach(async () => {
  localStorage.clear();
  simulado.anunciar.mockReset();
  simulado.detectar.mockReset();
  simulado.etiqueta = null;
  mock = crearClienteMock();
  simulado.api = mock;
  habitacion = await mock.habitacion("214");
  intervencion = await mock.crearIntervencion("est-demo");
  for (const zona of intervencion.zonas) {
    await mock.capturarEntrada(intervencion.id, zona, { detecciones: [] });
  }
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

// --- Preparar la habitación con el mock, como si Rosa ya lo hubiera hecho ---

/** La captura de salida de esas zonas. La mesilla derecha, dos veces: a la primera el mando sale movido. */
async function capturarSalida(...zonas: string[]) {
  for (const zona of zonas) {
    await mock.capturarSalida(intervencion.id, zona, { detecciones: [] });
  }
}

const todoEnSuSitio = () =>
  capturarSalida("mesilla-derecha", "mesilla-derecha", "escritorio", "lavabo");

async function despejarPasos(...pasos: string[]) {
  for (const paso of pasos) {
    await mock.marcarPaso(intervencion.id, paso, {
      despejado: true,
      obstaculos: [],
    });
  }
}

const hecho = (objetoId: string) =>
  mock.confirmar(intervencion.id, { objeto_id: objetoId, tipo: "hecho" });

// --- La pantalla ---

/** Deja que terminen las peticiones al mock. */
async function esperar() {
  await act(async () => {
    await new Promise((listo) => setTimeout(listo, 0));
  });
}

/** Abre la pantalla como la abre la salida (con `state`) o como una URL pegada (sin él). */
async function abrir(conEstado = true) {
  const ruta = `/personal/intervencion/${intervencion.id}/cierre`;
  await act(async () => {
    raiz.render(
      <MemoryRouter
        initialEntries={[
          { pathname: ruta, state: conEstado ? { habitacion } : null },
        ]}
      >
        <Routes>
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

async function recargar() {
  act(() => raiz.unmount());
  raiz = createRoot(contenedor);
  await abrir(false);
}

const texto = () => contenedor.textContent ?? "";

/** Las filas de objetos y de zonas de paso: «Mando», «De la cama al baño» → su <li>. */
function fila(nombre: string): HTMLLIElement {
  const encontrada = [
    ...contenedor.querySelectorAll<HTMLLIElement>(".checklist-items > li"),
  ].find((li) => li.querySelector(".objeto-nombre")?.textContent === nombre);
  if (!encontrada) throw new Error(`No hay ninguna fila «${nombre}».`);
  return encontrada;
}

const estado = (nombre: string) =>
  fila(nombre).querySelector(".estado-item")?.textContent;

const botones = (dentro: Element = contenedor) => [
  ...dentro.querySelectorAll("button"),
];

/** El botón con ese texto visible; lo que solo oye el lector de pantalla no cuenta. */
function boton(textoBoton: string, dentro: Element = contenedor) {
  const encontrado = botones(dentro).find((b) => {
    const copia = b.cloneNode(true) as HTMLElement;
    copia
      .querySelectorAll(".solo-lector, [aria-hidden]")
      .forEach((oculto) => oculto.remove());
    return copia.textContent?.trim() === textoBoton;
  });
  if (!encontrado) throw new Error(`No hay ningún botón «${textoBoton}».`);
  return encontrado;
}

let toques = 0;

/** Un toque. */
async function pulsar(textoBoton: string, dentro: Element = contenedor) {
  const elegido = boton(textoBoton, dentro);
  toques += 1;
  await act(async () => elegido.click());
  await esperar();
}

const revisar = () => pulsar("Habitación revisada");

const ultimoAnuncio = () => simulado.anunciar.mock.lastCall;

const faseEnElServidor = async () =>
  (await mock.checklist(intervencion.id)).intervencion.fase;

beforeEach(() => {
  toques = 0;
});

describe("confirmaciones", () => {
  it("«Hecho» deja el ítem como «Confirmado a mano» con un toque (criterios 1 y 10)", async () => {
    const confirmar = vi.spyOn(mock, "confirmar");
    await abrir();
    expect(document.title).toBe("Confirmaciones y cierre · Mi Sitio");
    expect(estado("Botella")).toBe("⏳ Pendiente");
    expect(texto()).toContain("Habitación 214 · 0 de 5 en su sitio.");

    await pulsar("Hecho", fila("Botella"));

    expect(toques).toBe(1);
    expect(estado("Botella")).toBe("👍 Confirmado a mano");
    expect(confirmar).toHaveBeenCalledExactlyOnceWith(intervencion.id, {
      objeto_id: "obj-botella",
      tipo: "hecho",
    });
    // Resuelto: ya no tiene acciones, y el foco se queda en el ítem.
    expect(botones(fila("Botella"))).toEqual([]);
    expect(document.activeElement).toBe(fila("Botella"));
    expect(texto()).toContain("1 de 5 en su sitio.");
    expect(ultimoAnuncio()).toEqual([
      "Botella: confirmado a mano. 1 de 5 en su sitio.",
    ]);
    // Los demás siguen con sus dos acciones.
    expect(botones(fila("Mando"))).toHaveLength(2);
  });

  it("cada «Hecho» dice al lector de pantalla de qué objeto es", async () => {
    await abrir();

    expect(boton("Hecho", fila("Botella")).textContent).toContain(
      "Hecho: botella",
    );
    expect(
      boton("Cambio justificado", fila("Cepillo de dientes")).textContent,
    ).toContain("Cambio justificado: cepillo de dientes");
  });

  it("«Retirado para lavar» deja el ítem como «Justificado: retirado para lavar» con dos toques (criterios 2 y 10)", async () => {
    const confirmar = vi.spyOn(mock, "confirmar");
    await abrir();
    const justificar = boton("Cambio justificado", fila("Vaso"));
    expect(justificar.getAttribute("aria-expanded")).toBe("false");

    await pulsar("Cambio justificado", fila("Vaso"));

    expect(justificar.getAttribute("aria-expanded")).toBe("true");
    // Los cinco motivos, con su texto.
    expect(
      [...fila("Vaso").querySelectorAll(".opciones button")].map((b) =>
        b.textContent?.replace(/^\S+\s/, "").replace(/\s\S$/, ""),
      ),
    ).toEqual([
      "Retirado para lavar",
      "Colgado o guardado",
      "Apartado del paso",
      "En reparación",
      "Sustituido",
    ]);
    expect(confirmar).not.toHaveBeenCalled();

    await pulsar("Retirado para lavar", fila("Vaso"));

    expect(toques).toBe(2);
    expect(estado("Vaso")).toBe("📝 Justificado: retirado para lavar");
    expect(confirmar).toHaveBeenCalledExactlyOnceWith(intervencion.id, {
      objeto_id: "obj-vaso",
      tipo: "justificado",
      motivo: "retirado_para_lavar",
      nueva_zona_id: null,
    });
    expect(botones(fila("Vaso"))).toEqual([]);
    expect(ultimoAnuncio()).toEqual([
      "Vaso: justificado, retirado para lavar. 1 de 5 en su sitio.",
    ]);
  });

  it("«Apartado del paso» pide la zona nueva: tres toques (criterios 2 y 10)", async () => {
    const confirmar = vi.spyOn(mock, "confirmar");
    await abrir();
    await pulsar("Cambio justificado", fila("Mando"));
    await pulsar("Apartado del paso", fila("Mando"));

    // Todavía no se manda nada: falta la zona. Se ofrecen las demás zonas de
    // la habitación, y no se puede dejar sin zona.
    expect(confirmar).not.toHaveBeenCalled();
    expect(fila("Mando").textContent).toContain("¿En qué zona está ahora?");
    expect(
      [...fila("Mando").querySelectorAll(".opciones .opciones button")].map(
        (b) => b.textContent,
      ),
    ).toEqual(["Mesilla izquierda", "Escritorio", "Lavabo"]);
    expect(ultimoAnuncio()).toEqual(["Apartado del paso: elige la zona."]);

    await pulsar("Escritorio", fila("Mando"));

    expect(toques).toBe(3);
    expect(confirmar).toHaveBeenCalledExactlyOnceWith(intervencion.id, {
      objeto_id: "obj-mando",
      tipo: "justificado",
      motivo: "apartado_del_paso",
      nueva_zona_id: "escritorio",
    });
    expect(estado("Mando")).toBe("📝 Justificado: apartado del paso");
    expect(fila("Mando").textContent).toContain("Zona nueva: escritorio.");
  });

  it("«Colgado o guardado» deja elegir zona o seguir sin ella", async () => {
    const confirmar = vi.spyOn(mock, "confirmar");
    await abrir();
    await pulsar("Cambio justificado", fila("Cepillo de dientes"));
    await pulsar("Colgado o guardado", fila("Cepillo de dientes"));
    expect(fila("Cepillo de dientes").textContent).toContain(
      "¿Está en otra zona?",
    );

    await pulsar("Sin zona nueva", fila("Cepillo de dientes"));

    expect(confirmar).toHaveBeenCalledExactlyOnceWith(intervencion.id, {
      objeto_id: "obj-cepillo",
      tipo: "justificado",
      motivo: "colgado_guardado",
      nueva_zona_id: null,
    });
    expect(estado("Cepillo de dientes")).toBe(
      "📝 Justificado: colgado o guardado",
    );
  });

  it("un objeto movido enseña la instrucción del servidor junto a sus acciones", async () => {
    await capturarSalida("mesilla-derecha");
    await abrir();

    expect(estado("Mando")).toBe("↔️ Movido");
    expect(fila("Mando").textContent).toContain(
      "Mando: está en el escritorio. Va en la mesilla derecha, delante a la izquierda.",
    );
    // La botella, en su sitio: sin acciones.
    expect(estado("Botella")).toBe("✅ En su sitio");
    expect(botones(fila("Botella"))).toEqual([]);
  });

  it("si la confirmación falla, lo dice en el ítem y deja volver a intentarlo", async () => {
    await abrir();
    vi.spyOn(mock, "confirmar").mockRejectedValueOnce(
      new FalloApi(0, "No hay conexión con el servidor."),
    );

    await pulsar("Hecho", fila("Botella"));

    expect(estado("Botella")).toBe("⏳ Pendiente");
    expect(fila("Botella").textContent).toContain(
      "No hay conexión con el servidor.",
    );
    expect(ultimoAnuncio()).toEqual([
      "No hay conexión con el servidor.",
      { urgente: true },
    ]);

    await pulsar("Hecho", fila("Botella"));
    expect(estado("Botella")).toBe("👍 Confirmado a mano");
    expect(fila("Botella").textContent).not.toContain("No hay conexión");
  });

  it("al recargar, lo confirmado sigue como estaba, aun sin state", async () => {
    await abrir();
    await pulsar("Hecho", fila("Botella"));
    await pulsar("Despejado", fila("De la cama al baño"));

    await recargar();

    expect(estado("Botella")).toBe("👍 Confirmado a mano");
    expect(estado("De la cama al baño")).toBe("✅ Despejado");
    expect(estado("De la entrada a la cama")).toBe("⏳ Pendiente");
  });
});

describe("zonas de paso", () => {
  it("«Despejado» es un toque por cada zona de paso (criterio 10)", async () => {
    const marcarPaso = vi.spyOn(mock, "marcarPaso");
    await abrir();
    expect(estado("De la entrada a la cama")).toBe("⏳ Pendiente");
    expect(estado("De la cama al baño")).toBe("⏳ Pendiente");
    expect(
      boton("Despejado", fila("De la cama al baño")).textContent,
    ).toContain("Despejado: de la cama al baño");

    await pulsar("Despejado", fila("De la cama al baño"));

    expect(toques).toBe(1);
    expect(marcarPaso).toHaveBeenCalledExactlyOnceWith(
      intervencion.id,
      "cama-bano",
      { despejado: true, obstaculos: [] },
    );
    expect(estado("De la cama al baño")).toBe("✅ Despejado");
    expect(botones(fila("De la cama al baño"))).toEqual([]);
    expect(document.activeElement).toBe(fila("De la cama al baño"));
    expect(estado("De la entrada a la cama")).toBe("⏳ Pendiente");
    expect(ultimoAnuncio()).toEqual(["De la cama al baño: despejado."]);
  });
});

// --- SPEC-021: las zonas de paso con foto ---

const INSTRUCCION_SILLA =
  "Hay una silla en el paso de la cama al baño. Apártala y repite la foto.";
const BLOQUEO_SILLA = "Hay una silla en el paso de la cama al baño.";

function det(clase: Deteccion["clase"]): Deteccion {
  return {
    clase,
    confianza: 0.9,
    posicion: { fondo: "centro", lateral: "centro" },
    cx: 0.5,
    cy: 0.5,
  };
}

/** El botón abre la cámara del sistema; aquí se entrega la foto al input de esa fila. */
async function fotoDelPaso(nombre: string, textoBoton = "Hacer foto") {
  const input =
    fila(nombre).querySelector<HTMLInputElement>('input[type="file"]')!;
  const abrirCamara = vi.spyOn(input, "click").mockImplementation(() => {});
  await pulsar(textoBoton, fila(nombre));
  expect(abrirCamara).toHaveBeenCalled();
  const foto = new File(["x"], "paso.jpg", { type: "image/jpeg" });
  Object.defineProperty(input, "files", { value: [foto], configurable: true });
  await act(async () => {
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await esperar();
  return foto;
}

/** «Revisar con foto» y escanear la etiqueta del paso. */
async function escanearPaso(nombre: string, etiqueta: EtiquetaQR) {
  await pulsar("Revisar con foto", fila(nombre));
  simulado.etiqueta = etiqueta;
  await pulsar("Abrir lector QR", fila(nombre));
}

const ETIQUETA_CAMA_BANO: EtiquetaQR = {
  habitacion: "214",
  tipo: "paso",
  id: "cama-bano",
};

describe("zonas de paso con foto (SPEC-021)", () => {
  it("con una silla en la foto, lo dice, queda «con obstáculo» y no deja cerrar (criterios 1, 2, 7 y 8)", async () => {
    await todoEnSuSitio();
    await despejarPasos("entrada-cama");
    simulado.detectar.mockResolvedValue([det("silla"), det("mando")]);
    const marcarPaso = vi.spyOn(mock, "marcarPaso");
    await abrir();

    await escanearPaso("De la cama al baño", ETIQUETA_CAMA_BANO);
    const foto = await fotoDelPaso("De la cama al baño");

    // La foto va al detector del móvil; al servidor, solo estado y lista.
    expect(simulado.detectar).toHaveBeenCalledExactlyOnceWith(foto);
    expect(marcarPaso).toHaveBeenCalledExactlyOnceWith(
      intervencion.id,
      "cama-bano",
      { despejado: false, obstaculos: ["silla"] },
    );
    // Icono, palabra y frase: no solo color.
    expect(estado("De la cama al baño")).toBe("⚠️ Con obstáculo: silla");
    expect(fila("De la cama al baño").textContent).toContain(INSTRUCCION_SILLA);
    expect(ultimoAnuncio()).toEqual([INSTRUCCION_SILLA]);
    expect(document.activeElement).toBe(fila("De la cama al baño"));

    await revisar();

    expect(await faseEnElServidor()).toBe("salida");
    expect(
      [...contenedor.querySelectorAll(".lista-bloqueos li")].map(
        (li) => li.textContent,
      ),
    ).toEqual([BLOQUEO_SILLA]);
    expect(ultimoAnuncio()).toEqual([
      `Todavía no se puede cerrar la habitación. ${BLOQUEO_SILLA}`,
      { urgente: true },
    ]);
  });

  it("tras apartar la silla y repetir la foto, el paso queda despejado y se puede cerrar (criterios 3 y 4)", async () => {
    await todoEnSuSitio();
    await despejarPasos("entrada-cama");
    await mock.marcarPaso(intervencion.id, "cama-bano", {
      despejado: false,
      obstaculos: ["silla"],
    });
    simulado.detectar.mockResolvedValue([det("libro")]);
    await abrir();

    await fotoDelPaso("De la cama al baño", "Repetir la foto");

    expect(estado("De la cama al baño")).toBe("✅ Despejado");
    expect(texto()).not.toContain(INSTRUCCION_SILLA);
    expect(ultimoAnuncio()).toEqual(["De la cama al baño: despejado."]);
    expect(botones(fila("De la cama al baño"))).toEqual([]);
    await revisar();
    expect(await faseEnElServidor()).toBe("cerrada");
  });

  it("el foco nunca se pierde: va a lo que hay que hacer y, al cancelar, vuelve al botón", async () => {
    await abrir();

    await pulsar("Revisar con foto", fila("De la cama al baño"));
    expect(document.activeElement?.textContent).toBe(
      "Escanea la etiqueta del paso de la cama al baño.",
    );
    await pulsar("Seguir sin escanear", fila("De la cama al baño"));
    expect(document.activeElement?.textContent).toContain(
      "encuadra solo el suelo del camino",
    );
    await pulsar("Cancelar", fila("De la cama al baño"));
    expect(document.activeElement).toBe(
      boton("Revisar con foto", fila("De la cama al baño")),
    );
  });

  it("se puede seguir sin escanear la etiqueta", async () => {
    simulado.detectar.mockResolvedValue([]);
    await abrir();

    await pulsar("Revisar con foto", fila("De la cama al baño"));
    await pulsar("Seguir sin escanear", fila("De la cama al baño"));
    await fotoDelPaso("De la cama al baño");

    expect(estado("De la cama al baño")).toBe("✅ Despejado");
  });

  it("si el detector no está disponible, lo dice y «Despejado» sigue funcionando (criterio 5)", async () => {
    simulado.detectar.mockRejectedValue(new Error("sin modelo"));
    const marcarPaso = vi.spyOn(mock, "marcarPaso");
    await abrir();

    await escanearPaso("De la cama al baño", ETIQUETA_CAMA_BANO);
    await fotoDelPaso("De la cama al baño");

    const fallo =
      "No se ha podido analizar la foto. Mira el paso y, si está despejado, pulsa «Despejado».";
    expect(fila("De la cama al baño").textContent).toContain(fallo);
    expect(ultimoAnuncio()).toEqual([fallo]);
    expect(document.activeElement?.textContent).toContain(fallo);
    expect(marcarPaso).not.toHaveBeenCalled();
    expect(estado("De la cama al baño")).toBe("⏳ Pendiente");

    await pulsar("Despejado", fila("De la cama al baño"));
    expect(estado("De la cama al baño")).toBe("✅ Despejado");
  });

  it.each([
    [
      "de una zona",
      { habitacion: "214", tipo: "zona", id: "escritorio" } as const,
      "Es la etiqueta de una zona, no de una zona de paso. Escanea la del paso de la cama al baño.",
    ],
    [
      "de otra habitación",
      { habitacion: "215", tipo: "paso", id: "cama-bano" } as const,
      "Esta etiqueta es de la habitación 215. Escanea la del paso de la cama al baño de la habitación 214.",
    ],
  ])(
    "una etiqueta %s no vale como etiqueta de paso, y lo dice (criterio 6)",
    async (_, etiqueta, motivo) => {
      await abrir();

      await escanearPaso("De la cama al baño", etiqueta);

      expect(fila("De la cama al baño").textContent).toContain(motivo);
      expect(ultimoAnuncio()).toEqual([motivo]);
      // Sigue pidiendo la etiqueta: todavía no se puede hacer la foto.
      expect(() => boton("Hacer foto", fila("De la cama al baño"))).toThrow();

      // Con la buena, sigue.
      simulado.etiqueta = ETIQUETA_CAMA_BANO;
      await pulsar("Abrir lector QR", fila("De la cama al baño"));
      expect(boton("Hacer foto", fila("De la cama al baño"))).toBeTruthy();
    },
  );
});

describe("cierre", () => {
  it("con la botella sin confirmar, «Habitación revisada» no cierra y dice por qué (criterios 3 y 4)", async () => {
    // Todo resuelto menos la botella, que es la imprescindible.
    await capturarSalida("escritorio", "lavabo");
    await despejarPasos("entrada-cama", "cama-bano");
    await hecho("obj-mando");
    const cerrar = vi.spyOn(mock, "cerrar");
    await abrir();

    // El botón se puede enfocar y pulsar siempre.
    const revisada = boton("Habitación revisada");
    expect(revisada.disabled).toBe(false);
    expect(revisada.hasAttribute("aria-disabled")).toBe(false);
    // Lo que queda ya se ve antes de pulsar.
    expect(
      [...contenedor.querySelectorAll(".lista-bloqueos li")].map(
        (li) => li.textContent,
      ),
    ).toEqual([BLOQUEO_BOTELLA]);

    await revisar();

    expect(cerrar).not.toHaveBeenCalled();
    expect(await faseEnElServidor()).toBe("salida");
    expect(texto()).toContain("Todavía no se puede cerrar la habitación.");
    expect(texto()).toContain(BLOQUEO_BOTELLA);
    expect(ultimoAnuncio()).toEqual([
      `Todavía no se puede cerrar la habitación. ${BLOQUEO_BOTELLA}`,
      { urgente: true },
    ]);
    // El foco no se mueve, y el botón sigue pudiéndose pulsar.
    expect(boton("Habitación revisada").disabled).toBe(false);

    // Con la botella confirmada, cierra.
    await pulsar("Hecho", fila("Botella"));
    expect(contenedor.querySelector(".lista-bloqueos")).toBeNull();
    await revisar();
    expect(await faseEnElServidor()).toBe("cerrada");
  });

  it("con una zona de paso sin despejar, no cierra y dice cuál (criterio 5)", async () => {
    await todoEnSuSitio();
    await despejarPasos("cama-bano");
    await abrir();

    await revisar();

    expect(await faseEnElServidor()).toBe("salida");
    expect(
      [...contenedor.querySelectorAll(".lista-bloqueos li")].map(
        (li) => li.textContent,
      ),
    ).toEqual([BLOQUEO_ENTRADA]);
    expect(ultimoAnuncio()).toEqual([
      `Todavía no se puede cerrar la habitación. ${BLOQUEO_ENTRADA}`,
      { urgente: true },
    ]);

    await pulsar("Despejado", fila("De la entrada a la cama"));
    expect(texto()).toContain("Todo está resuelto.");
    await revisar();
    expect(await faseEnElServidor()).toBe("cerrada");
  });

  it("recién llegada del checklist sin resolver nada, enseña todos los bloqueos", async () => {
    await abrir();
    await revisar();

    expect(
      [...contenedor.querySelectorAll(".lista-bloqueos li")].map(
        (li) => li.textContent,
      ),
    ).toEqual([BLOQUEO_BOTELLA, BLOQUEO_ENTRADA, BLOQUEO_BANO]);
  });

  it("con un importante sin resolver, pide un motivo; con el motivo, cierra (criterio 6)", async () => {
    // Queda el mando, que es importante: no bloquea, pero pide motivo.
    await capturarSalida("escritorio", "lavabo");
    await despejarPasos("entrada-cama", "cama-bano");
    await hecho("obj-botella");
    const cerrar = vi.spyOn(mock, "cerrar");
    await abrir();

    const pregunta = contenedor.querySelector(".motivo-pendiente")!;
    expect(pregunta.querySelector("legend")?.textContent).toBe(
      "Mando: ¿por qué se queda sin resolver?",
    );
    const opciones = [
      ...pregunta.querySelectorAll<HTMLInputElement>('input[type="radio"]'),
    ];
    expect(opciones.map((radio) => radio.labels?.[0]?.textContent)).toEqual([
      "No lo encuentro",
      "El huésped se lo ha llevado",
      "Otro",
    ]);
    expect(contenedor.querySelector(".lista-bloqueos")).toBeNull();

    // Sin motivo no cierra: lo dice junto a la pregunta y lleva el foco a ella.
    await revisar();
    expect(cerrar).not.toHaveBeenCalled();
    expect(await faseEnElServidor()).toBe("salida");
    const error = pregunta.querySelector(".error-campo")!;
    expect(error.textContent).toContain(
      "Elige por qué el mando se queda sin resolver",
    );
    expect(opciones[0].getAttribute("aria-describedby")).toBe(error.id);
    expect(document.activeElement).toBe(opciones[0]);
    expect(ultimoAnuncio()).toEqual([
      "Todavía no se puede cerrar la habitación. Falta elegir un motivo: mando.",
      { urgente: true },
    ]);

    // Con el motivo, cierra.
    await act(async () => opciones[0].click());
    expect(opciones[0].checked).toBe(true);
    expect(pregunta.querySelector(".error-campo")).toBeNull();
    await revisar();

    expect(cerrar).toHaveBeenCalledExactlyOnceWith(intervencion.id, {
      motivos: { "obj-mando": "No lo encuentro" },
    });
    expect(await faseEnElServidor()).toBe("cerrada");
  });

  it("si el importante se resuelve después de elegir motivo, el motivo no se manda", async () => {
    await capturarSalida("escritorio", "lavabo");
    await despejarPasos("entrada-cama", "cama-bano");
    await hecho("obj-botella");
    const cerrar = vi.spyOn(mock, "cerrar");
    await abrir();
    await act(async () =>
      contenedor
        .querySelector<HTMLInputElement>(
          '.motivo-pendiente input[value="Otro"]',
        )!
        .click(),
    );

    await pulsar("Hecho", fila("Mando"));
    expect(contenedor.querySelector(".motivo-pendiente")).toBeNull();
    await revisar();

    expect(cerrar).toHaveBeenCalledExactlyOnceWith(intervencion.id, {
      motivos: {},
    });
  });

  it("al cerrar enseña «Aviso enviado al huésped» y el texto literal del aviso (criterio 7)", async () => {
    await todoEnSuSitio();
    await despejarPasos("entrada-cama", "cama-bano");
    await abrir();
    expect(texto()).toContain(
      "Todo está resuelto. Al cerrar, el huésped recibe el aviso y esta intervención ya no se puede cambiar.",
    );

    await revisar();

    const titulo = contenedor.querySelector("h2")!;
    expect(titulo.textContent).toBe("✅ Aviso enviado al huésped");
    expect(document.activeElement).toBe(titulo);
    expect(contenedor.querySelector("blockquote")?.textContent).toBe(
      AVISO_MOCK,
    );
    expect(texto()).toContain("La habitación 214 está cerrada.");
    expect(ultimoAnuncio()).toEqual([
      `Aviso enviado al huésped. ${AVISO_MOCK}`,
    ]);
    // Ya no queda nada que tocar: solo volver a la ficha.
    expect(botones()).toEqual([]);
    const enlace = contenedor.querySelector<HTMLAnchorElement>("a.boton");
    expect(enlace?.textContent).toBe("Volver a la ficha");
    expect(enlace?.getAttribute("href")).toBe("/personal/habitacion/214");
  });

  it("tras cerrar, el móvil no conserva ninguna miniatura de la intervención (criterio 8)", async () => {
    const foto = new Blob(["foto"], { type: "image/jpeg" });
    for (const [fase, zona] of [
      ["entrada", "mesilla-derecha"],
      ["entrada", "lavabo"],
      ["paso", "cama-bano"],
    ] as const) {
      await guardarCaptura({
        intervencion_id: intervencion.id,
        fase,
        zona_id: zona,
        miniatura: foto,
        detecciones: [],
        guardada_en: "2026-12-03T10:00:00.000Z",
      });
    }
    // Las de otra intervención no se tocan.
    await guardarCaptura({
      intervencion_id: "int-otra",
      fase: "entrada",
      zona_id: "lavabo",
      miniatura: foto,
      detecciones: [],
      guardada_en: "2026-12-03T10:00:00.000Z",
    });
    await todoEnSuSitio();
    await despejarPasos("entrada-cama", "cama-bano");
    await abrir();
    expect(await leerCapturas(intervencion.id)).toHaveLength(3);

    await revisar();

    expect(await leerCapturas(intervencion.id)).toEqual([]);
    expect(texto()).toContain(
      "En este móvil no queda ninguna foto de esta intervención.",
    );
    expect(await leerCapturas("int-otra")).toHaveLength(1);
    await borrarCapturas("int-otra");
  });

  it("si el servidor no deja cerrar, enseña lo que dice y vuelve a pedir el checklist", async () => {
    await todoEnSuSitio();
    await despejarPasos("entrada-cama", "cama-bano");
    await abrir();
    // Desde otro móvil, alguien repite la foto de una zona de paso con un obstáculo.
    await mock.marcarPaso(intervencion.id, "cama-bano", {
      despejado: false,
      obstaculos: ["maleta"],
    });

    await revisar();

    expect(await faseEnElServidor()).toBe("salida");
    expect(texto()).toContain(
      "Todavía no se puede cerrar la habitación. Hay una maleta en el paso de la cama al baño.",
    );
    expect(estado("De la cama al baño")).toBe("⚠️ Con obstáculo: maleta");
    expect(boton("Despejado", fila("De la cama al baño"))).toBeTruthy();
  });

  it("al recargar después de cerrar, dice que está cerrada y no deja cambiar nada", async () => {
    await todoEnSuSitio();
    await despejarPasos("entrada-cama", "cama-bano");
    await abrir();
    await revisar();
    // Una miniatura que hubiera quedado se borra al volver a entrar.
    await guardarCaptura({
      intervencion_id: intervencion.id,
      fase: "entrada",
      zona_id: "lavabo",
      miniatura: new Blob(["foto"], { type: "image/jpeg" }),
      detecciones: [],
      guardada_en: "2026-12-03T10:00:00.000Z",
    });

    await recargar();

    expect(texto()).toContain(
      "Esta intervención ya está cerrada. Para volver a revisar la habitación, abre una nueva desde la ficha.",
    );
    expect(botones()).toEqual([]);
    expect(contenedor.querySelector("a.boton")?.textContent).toBe(
      "Volver a la ficha",
    );
    expect(await leerCapturas(intervencion.id)).toEqual([]);
  });

  it("deja volver a la captura de salida para repetir una foto", async () => {
    await abrir();
    const enlace = [...contenedor.querySelectorAll("a")].find(
      (a) => a.textContent === "Volver a la captura de salida",
    );
    expect(enlace?.getAttribute("href")).toBe(
      `/personal/intervencion/${intervencion.id}/salida`,
    );
  });
});

describe("cómo se llega", () => {
  it("si la referencia aún no está fijada, lo dice y manda a la ficha", async () => {
    localStorage.clear();
    intervencion = await mock.crearIntervencion("est-demo");
    await abrir();

    expect(contenedor.querySelector('[role="alert"]')?.textContent).toContain(
      "Aún no hay checklist: termina la captura de entrada y fija la referencia.",
    );
    const enlace = contenedor.querySelector<HTMLAnchorElement>("a.boton");
    expect(enlace?.textContent).toBe("Volver a la ficha");
    // Reintentar no arregla un 409.
    expect(botones()).toEqual([]);
  });

  it("sin state ni nada recordado, manda a escanear la puerta", async () => {
    await abrir(false);
    const enlace = contenedor.querySelector<HTMLAnchorElement>("a.boton");
    expect(enlace?.textContent).toBe("Escanear la puerta");
    expect(enlace?.getAttribute("href")).toBe("/personal");
  });
});
