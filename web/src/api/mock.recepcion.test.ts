// SPEC-025: el mock crea estancias y lista su resumen, solo para recepción.

import { beforeEach, describe, expect, it, vi } from "vitest";

import { crearCliente } from "./cliente";
import { FalloApi } from "./errores";
import { olvidarEstanciasCreadas } from "./mock";
import { guardarRol } from "./sesion";

const NUEVA = {
  habitacion_id: "214",
  desde: "2026-12-10",
  hasta: "2026-12-12",
};

describe("cliente mock · recepción", () => {
  beforeEach(() => {
    localStorage.clear();
    olvidarEstanciasCreadas();
    vi.stubEnv("VITE_API_MOCK", "1");
    vi.stubGlobal("fetch", () =>
      Promise.reject(new Error("La API está parada")),
    );
  });

  it("crea una estancia con un código libre y con él se vincula", async () => {
    guardarRol("recepcion");
    const api = crearCliente();
    const { estancia, codigo } = await api.crearEstancia(NUEVA);

    expect(codigo).toBe("214003");
    expect(estancia.estado).toBe("reservada");
    expect(estancia).not.toHaveProperty("codigo");

    guardarRol("huesped");
    const vinculada = await api.vincular(codigo);
    expect(vinculada.estancia.id).toBe(estancia.id);
  });

  it("lista las de la semilla y las nuevas, con cuántos objetos y avisos", async () => {
    guardarRol("recepcion");
    const api = crearCliente();
    await api.crearEstancia(NUEVA);
    const lista = await api.estancias();

    expect(lista.map((e) => e.codigo)).toEqual(
      expect.arrayContaining(["214001", "214002", "214003"]),
    );
    const demo = lista.find((e) => e.estancia.id === "est-demo")!;
    expect(Object.keys(demo).sort()).toEqual(
      ["avisos", "codigo", "estancia", "objetos", "ultima_intervencion"].sort(),
    );
    expect(demo.avisos).toBe(2);
    expect(demo).not.toHaveProperty("perfil");
  });

  it("con otro rol, 403", async () => {
    guardarRol("limpieza");
    const api = crearCliente();
    await expect(api.estancias()).rejects.toMatchObject({ estado: 403 });
    await expect(api.crearEstancia(NUEVA)).rejects.toBeInstanceOf(FalloApi);
  });

  it("si la salida va antes que la llegada, lo dice", async () => {
    guardarRol("recepcion");
    await expect(
      crearCliente().crearEstancia({ ...NUEVA, hasta: "2026-12-01" }),
    ).rejects.toMatchObject({ estado: 422 });
  });
});
