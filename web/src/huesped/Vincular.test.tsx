// SPEC-013, criterios 1, 2 y 3 en la pantalla de vincular: el campo, el error
// unido al campo y anunciado con el foco de vuelta, y el código del enlace.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "../api/cliente";
import { FalloApi } from "../api/errores";
import { guardarCodigoEstancia, leerRol } from "../api/sesion";
import { leerEstanciaVinculada } from "../comun/estanciaVinculada";
import type { RespuestaVincular } from "../contrato/tipos";
import { decir } from "../voz/decir";
import { Vincular } from "./Vincular";
import { ResultadoCheckout } from "./ResultadoCheckout";

vi.mock("../api/cliente", () => ({ api: { vincular: vi.fn() } }));
vi.mock("../voz/decir", () => ({ decir: vi.fn() }));

const NO_EXISTE =
  "Ese código no existe. Revisa las seis cifras del mensaje de tu reserva.";

const VINCULADA = {
  estancia: {
    id: "est-demo",
    habitacion_id: "214",
    desde: "2026-12-03",
    hasta: "2026-12-07",
    estado: "activa",
    consentimiento: null,
  },
  habitacion: {},
} as unknown as RespuestaVincular;

let contenedor: HTMLDivElement;
let raiz: Root;

async function pintar(entrada = "/huesped/vincular") {
  await act(async () => {
    raiz.render(
      <MemoryRouter initialEntries={[entrada]}>
        <Vincular />
      </MemoryRouter>,
    );
  });
}

function campo(): HTMLInputElement {
  return contenedor.querySelector("input")!;
}

async function escribirYEnviar(texto: string) {
  const input = campo();
  const ponerValor = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value",
  )!.set!;
  await act(async () => {
    ponerValor.call(input, texto);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await act(async () => {
    contenedor.querySelector("form")!.requestSubmit();
  });
}

describe("pantalla de vincular", () => {
  beforeEach(() => {
    (
      globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
    ).IS_REACT_ACT_ENVIRONMENT = true;
    localStorage.clear();
    vi.mocked(api.vincular).mockReset();
    vi.mocked(decir).mockReset();
    contenedor = document.createElement("div");
    document.body.append(contenedor);
    raiz = createRoot(contenedor);
  });

  afterEach(() => {
    act(() => raiz.unmount());
    contenedor.remove();
  });

  it("el campo tiene etiqueta visible, teclado numérico y autocompletar del código", async () => {
    await pintar();
    const input = campo();
    const etiqueta = contenedor.querySelector(`label[for="${input.id}"]`);

    expect(etiqueta?.textContent).toBe("Código de estancia");
    expect(input.getAttribute("inputmode")).toBe("numeric");
    expect(input.getAttribute("autocomplete")).toBe("one-time-code");
  });

  it("con un código que no existe, el error se pinta unido al campo, se anuncia, y el foco vuelve al campo sin borrar lo escrito", async () => {
    vi.mocked(api.vincular).mockRejectedValue(new FalloApi(404, NO_EXISTE));
    await pintar();

    await escribirYEnviar("999 999");

    const input = campo();
    const idError = input
      .getAttribute("aria-describedby")!
      .split(" ")
      .find((id) =>
        document.getElementById(id)?.textContent?.includes(NO_EXISTE),
      );
    expect(idError).toBeDefined();
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(input);
    expect(input.value).toBe("999 999");
    expect(decir).toHaveBeenCalledWith(NO_EXISTE, { urgente: true });
    expect(leerEstanciaVinculada()).toBeNull();
  });

  it("con 214001 vincula: manda el código sin espacios, guarda la estancia y fija el rol huésped", async () => {
    vi.mocked(api.vincular).mockImplementation(async (codigo) => {
      guardarCodigoEstancia(codigo);
      return VINCULADA;
    });
    await pintar();

    await escribirYEnviar("214 001");

    expect(api.vincular).toHaveBeenCalledWith("214001");
    expect(leerEstanciaVinculada()?.id).toBe("est-demo");
    expect(leerRol()).toBe("huesped");
  });

  it("con ?codigo= en el enlace, rellena el campo y vincula sin pedir nada", async () => {
    vi.mocked(api.vincular).mockImplementation(async (codigo) => {
      guardarCodigoEstancia(codigo);
      return VINCULADA;
    });

    await pintar("/huesped/vincular?codigo=214001");

    expect(campo().value).toBe("214001");
    expect(api.vincular).toHaveBeenCalledTimes(1);
    expect(api.vincular).toHaveBeenCalledWith("214001");
    expect(leerEstanciaVinculada()?.id).toBe("est-demo");
  });

  it("el resultado anuncia y repite el código de vinculación sin ofrecer otra estancia", async () => {
    const deletreado =
      "eme. ese. guion. i griega. dos. e. tres. tres. i griega.";
    await act(async () => {
      raiz.render(
        <MemoryRouter>
          <ResultadoCheckout codigo="MS-Y2E33Y" />
        </MemoryRouter>,
      );
    });

    expect(decir).toHaveBeenCalledWith(
      `Tu código de vinculación. ${deletreado}`,
      {
        velocidad: 0.65,
      },
    );
    expect(contenedor.querySelector("p.solo-lector")?.textContent).toBe(
      deletreado,
    );
    expect(contenedor.querySelector("form")).toBeNull();
    expect(document.activeElement?.textContent).toBe(
      "Tu código de vinculación",
    );
    const repetir = Array.from(contenedor.querySelectorAll("button")).find(
      (boton) => boton.textContent === "Volver a escuchar el código",
    );
    expect(repetir).toBeDefined();
    await act(async () => repetir?.click());
    expect(decir).toHaveBeenLastCalledWith(deletreado, { velocidad: 0.65 });
  });
});
