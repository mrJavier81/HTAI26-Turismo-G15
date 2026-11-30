// SPEC-025: el panel de recepción. Crear da el código, el error va unido a su
// campo, la lista no enseña nada del huésped y con otro rol no se entra.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "../api/cliente";
import { FalloApi } from "../api/errores";
import { guardarRol } from "../api/sesion";
import type {
  RespuestaCrearEstancia,
  ResumenEstancia,
} from "../contrato/tipos";
import { anunciar } from "../voz/anunciar";
import { PanelRecepcion } from "./PanelRecepcion";

vi.mock("../api/cliente", () => ({
  api: { estancias: vi.fn(), crearEstancia: vi.fn() },
}));
vi.mock("../voz/anunciar", () => ({ anunciar: vi.fn() }));

const DEMO: ResumenEstancia = {
  estancia: {
    id: "est-demo",
    habitacion_id: "214",
    desde: "2026-12-03",
    hasta: "2026-12-07",
    estado: "activa",
    consentimiento: null,
  },
  codigo: "214001",
  ultima_intervencion: null,
  objetos: { imprescindible: 1, importante: 3, secundario: 1 },
  avisos: 2,
};

const CREADA: RespuestaCrearEstancia = {
  estancia: {
    id: "est-214003",
    habitacion_id: "214",
    desde: "2026-12-10",
    hasta: "2026-12-12",
    estado: "reservada",
    consentimiento: null,
  },
  codigo: "214003",
};

let contenedor: HTMLDivElement;
let raiz: Root;

async function pintar() {
  await act(async () => {
    raiz.render(
      <MemoryRouter initialEntries={["/gestion"]}>
        <PanelRecepcion />
      </MemoryRouter>,
    );
  });
}

function poner(etiqueta: string, valor: string) {
  const label = [...contenedor.querySelectorAll("label")].find(
    (l) => l.textContent === etiqueta,
  )!;
  const input = document.getElementById(label.htmlFor) as HTMLInputElement;
  const ponerValor = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value",
  )!.set!;
  act(() => {
    ponerValor.call(input, valor);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  return input;
}

async function enviar() {
  await act(async () => {
    contenedor
      .querySelector("form")!
      .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
}

describe("PanelRecepcion", () => {
  beforeEach(() => {
    localStorage.clear();
    contenedor = document.createElement("div");
    document.body.append(contenedor);
    raiz = createRoot(contenedor);
    vi.mocked(api.estancias).mockResolvedValue([DEMO]);
  });

  afterEach(() => {
    act(() => raiz.unmount());
    contenedor.remove();
    vi.clearAllMocks();
  });

  it("con otro rol no enseña el panel y lleva a la portada", async () => {
    guardarRol("limpieza");
    await pintar();

    expect(contenedor.querySelector("h1")!.textContent).toBe(
      "Panel de recepción",
    );
    expect(contenedor.textContent).toContain("solo para recepción");
    expect(contenedor.querySelector("form")).toBeNull();
    expect(contenedor.querySelector('a[href="/"]')).not.toBeNull();
    expect(api.estancias).not.toHaveBeenCalled();
  });

  it("lista las estancias con cuántos objetos y avisos, sin datos del huésped", async () => {
    guardarRol("recepcion");
    await pintar();

    const texto = contenedor.querySelector("ul")!.textContent!;
    expect(texto).toContain("Habitación 214 · código 214001");
    expect(texto).toContain("Activa");
    expect(texto).toContain("Sin revisar todavía");
    expect(texto).toContain("1 imprescindible, 3 importantes, 1 secundario");
    expect(texto).toContain("2 avisos");
  });

  it("al crear, enseña el código grande y lo anuncia cifra a cifra", async () => {
    guardarRol("recepcion");
    vi.mocked(api.crearEstancia).mockResolvedValue(CREADA);
    await pintar();

    poner("Llegada", "2026-12-10");
    poner("Salida", "2026-12-12");
    await enviar();

    expect(api.crearEstancia).toHaveBeenCalledWith({
      habitacion_id: "214",
      desde: "2026-12-10",
      hasta: "2026-12-12",
    });
    expect(contenedor.querySelector(".codigo-grande")!.textContent).toBe(
      "214003",
    );
    expect(anunciar).toHaveBeenCalledWith(
      expect.stringContaining("2 1 4 0 0 3"),
    );
    expect(api.estancias).toHaveBeenCalledTimes(2);
  });

  it("el error va unido a su campo, se anuncia y no borra lo escrito", async () => {
    guardarRol("recepcion");
    const frase =
      "La fecha de salida va antes que la de llegada. Cambia una de las dos.";
    vi.mocked(api.crearEstancia).mockRejectedValue(new FalloApi(422, frase));
    await pintar();

    poner("Llegada", "2026-12-10");
    const salida = poner("Salida", "2026-12-01");
    await enviar();

    expect(salida.getAttribute("aria-invalid")).toBe("true");
    const descrito = salida
      .getAttribute("aria-describedby")!
      .split(" ")
      .map((idTexto) => document.getElementById(idTexto)!.textContent)
      .join(" ");
    expect(descrito).toContain("año-mes-día");
    expect(descrito).toContain(frase);
    expect(document.activeElement).toBe(salida);
    expect(salida.value).toBe("2026-12-01");
    expect(anunciar).toHaveBeenCalledWith(frase, { urgente: true });
  });
});
