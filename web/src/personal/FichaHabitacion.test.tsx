// La ficha lleva a la intervención con la habitación en el estado de la ruta:
// la captura de entrada (SPEC-010) y la de salida (SPEC-011) la necesitan.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { crearClienteMock } from "../api/mock";
import type { Ficha, Intervencion } from "../contrato/tipos";
import type { EstadoFicha, EstadoIntervencion } from "./ficha";
import { FichaHabitacion } from "./FichaHabitacion";

const api = vi.hoisted(() => ({
  habitacion: vi.fn(),
  ficha: vi.fn(),
  crearIntervencion: vi.fn(),
}));
vi.mock("../api/cliente", () => ({ api }));

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

/** La pantalla de destino: enseña la ruta y lo que ha llegado en el estado. */
function Destino() {
  const { pathname, state } = useLocation();
  const habitacion = (state as EstadoIntervencion | null)?.habitacion;
  return (
    <p id="destino">
      {pathname}|{habitacion?.id ?? "sin estado"}|
      {habitacion?.zonas.map((zona) => zona.nombre).join(", ")}
    </p>
  );
}

/** Junto a la ficha: lo que queda en el estado de la ruta. */
function EstadoRuta() {
  const { state } = useLocation();
  return <p id="estado-ruta">{JSON.stringify(state)}</p>;
}

let contenedor: HTMLDivElement;
let raiz: Root;

async function pintar(estado?: EstadoFicha) {
  await act(async () => {
    raiz.render(
      <MemoryRouter
        initialEntries={[
          { pathname: "/personal/habitacion/214", state: estado },
        ]}
      >
        <Routes>
          <Route
            path="/personal/habitacion/:habitacion"
            element={
              <>
                <FichaHabitacion />
                <EstadoRuta />
              </>
            }
          />
          <Route
            path="/personal/intervencion/:id/:fase"
            element={<Destino />}
          />
        </Routes>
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

const destino = () => contenedor.querySelector("#destino")?.textContent;

const nueva: Intervencion = {
  id: "int-1",
  estancia_id: "est-demo",
  rol: "limpieza",
  fase: "entrada",
  zonas: [],
  zonas_capturadas: [],
  iniciada_en: "2026-12-04T11:00:00+01:00",
  cerrada_en: null,
};

describe("ir a la intervención desde la ficha", () => {
  beforeEach(() => {
    const mock = crearClienteMock();
    api.habitacion.mockImplementation(mock.habitacion);
    api.ficha.mockImplementation(mock.ficha);
    // La intervención se la inventa la prueba: el mock de crearIntervencion
    // lo pone SPEC-010, y esta prueba no depende de cómo lo haga.
    api.crearIntervencion.mockResolvedValue(nueva);
    contenedor = document.createElement("div");
    document.body.append(contenedor);
    raiz = createRoot(contenedor);
  });

  afterEach(() => {
    act(() => raiz.unmount());
    contenedor.remove();
    vi.clearAllMocks();
  });

  it("al cargar, avisa con un role=alert de la habitación y su resumen, y luego lo quita", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      await pintar();
      const aviso = () => contenedor.querySelector('[role="alert"]');

      expect(aviso()?.textContent).toBe(
        "Ficha de la habitación 214: 1 imprescindible, 2 zonas de paso, avisar antes de entrar.",
      );

      await act(async () => vi.advanceTimersByTime(8000));
      expect(aviso()).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("si se llega leyendo un QR, el aviso empieza por «Etiqueta leída.» y la marca se borra del historial", async () => {
    await pintar({ leidaQr: true });

    expect(contenedor.querySelector('[role="alert"]')?.textContent).toBe(
      "Etiqueta leída. Ficha de la habitación 214: 1 imprescindible, 2 zonas de paso, avisar antes de entrar.",
    );
    // Volver atrás a la ficha no dirá otra vez «Etiqueta leída».
    expect(contenedor.querySelector("#estado-ruta")?.textContent).toBe("null");
  });

  it("«Empezar» abre la entrada con la habitación en el estado", async () => {
    await pintar();
    await pulsar("Empezar");

    expect(api.crearIntervencion).toHaveBeenCalledWith("est-demo");
    expect(destino()).toBe(
      "/personal/intervencion/int-1/entrada|214|mesilla derecha, mesilla izquierda, escritorio, lavabo",
    );
  });

  it("«Continuar» abre la fase en la que está con la habitación en el estado", async () => {
    const ficha: Ficha = await crearClienteMock().ficha("214");
    const abierta: Intervencion = {
      id: "int-7",
      estancia_id: "est-demo",
      rol: "limpieza",
      fase: "salida",
      zonas: [],
      zonas_capturadas: [],
      iniciada_en: "2026-12-04T11:00:00+01:00",
      cerrada_en: null,
    };
    api.ficha.mockResolvedValue({ ...ficha, intervencion_abierta: abierta });

    await pintar();
    await pulsar("Continuar");

    expect(api.crearIntervencion).not.toHaveBeenCalled();
    expect(destino()).toMatch(
      /^\/personal\/intervencion\/int-7\/salida\|214\|/,
    );
  });
});
