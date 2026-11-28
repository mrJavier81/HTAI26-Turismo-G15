// Criterio 6: el rol elegido se conserva al recargar y viaja en X-Rol en cada
// petición. Y el cliente real habla con la API como dice el contrato, §6.

import { beforeEach, describe, expect, it, vi } from "vitest";

import { FalloApi } from "./errores";
import { crearClienteReal } from "./real";
import { guardarRol, leerRol } from "./sesion";

function respuestaJson(cuerpo: unknown, estado = 200): Response {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { "Content-Type": "application/json" },
  });
}

function fetchFalso(respuesta: () => Response = () => respuestaJson({})) {
  return vi.fn<typeof fetch>(() => Promise.resolve(respuesta()));
}

function cabecerasDe(
  llamada: Parameters<typeof fetch>,
): Record<string, string> {
  return llamada[1]?.headers as Record<string, string>;
}

describe("rol", () => {
  beforeEach(() => localStorage.clear());

  it("se conserva al recargar: queda guardado en el dispositivo", () => {
    guardarRol("limpieza");

    // Una recarga vuelve a leer de localStorage.
    expect(localStorage.getItem("mi-sitio:rol")).toBe("limpieza");
    expect(leerRol()).toBe("limpieza");
  });

  it("ignora un valor guardado que no es un rol", () => {
    localStorage.setItem("mi-sitio:rol", "director");

    expect(leerRol()).toBeNull();
  });
});

describe("cliente real", () => {
  beforeEach(() => localStorage.clear());

  it("manda X-Rol en cada petición", async () => {
    guardarRol("mantenimiento");
    const hacerFetch = fetchFalso();
    const api = crearClienteReal("http://api.test", hacerFetch);

    await api.salud();
    await api.ficha("214");
    await api.checklist("int-1");

    expect(hacerFetch).toHaveBeenCalledTimes(3);
    for (const llamada of hacerFetch.mock.calls) {
      expect(cabecerasDe(llamada)["X-Rol"]).toBe("mantenimiento");
    }
  });

  it("si cambia el rol, la siguiente petición lleva el nuevo", async () => {
    const hacerFetch = fetchFalso();
    const api = crearClienteReal("http://api.test", hacerFetch);

    guardarRol("limpieza");
    await api.salud();
    guardarRol("recepcion");
    await api.salud();

    expect(cabecerasDe(hacerFetch.mock.calls[0])["X-Rol"]).toBe("limpieza");
    expect(cabecerasDe(hacerFetch.mock.calls[1])["X-Rol"]).toBe("recepcion");
  });

  it("sin rol elegido, no manda X-Rol", async () => {
    const hacerFetch = fetchFalso();

    await crearClienteReal("http://api.test", hacerFetch).salud();

    expect(cabecerasDe(hacerFetch.mock.calls[0])).not.toHaveProperty("X-Rol");
  });

  it("el huésped manda su código después de vincular; el personal, nunca", async () => {
    guardarRol("huesped");
    const hacerFetch = fetchFalso();
    const api = crearClienteReal("http://api.test", hacerFetch);

    await api.vincular("214001");
    await api.estado("est-demo");
    guardarRol("limpieza");
    await api.ficha("214");

    const [vincular, estado, ficha] = hacerFetch.mock.calls;
    expect(vincular[0]).toBe("http://api.test/estancias/vincular");
    expect(vincular[1]?.method).toBe("POST");
    expect(vincular[1]?.body).toBe(JSON.stringify({ codigo: "214001" }));
    expect(cabecerasDe(estado)["X-Codigo-Estancia"]).toBe("214001");
    expect(cabecerasDe(ficha)).not.toHaveProperty("X-Codigo-Estancia");
  });

  it("monta las rutas del contrato y escapa los ids", async () => {
    const hacerFetch = fetchFalso();
    const api = crearClienteReal("http://api.test/", hacerFetch);

    await api.capturarEntrada("int 1", "mesilla-derecha", { detecciones: [] });
    await api.avisos("est-demo", "2026-12-03T10:00:00+01:00");

    expect(hacerFetch.mock.calls[0][0]).toBe(
      "http://api.test/intervenciones/int%201/entrada/mesilla-derecha",
    );
    expect(hacerFetch.mock.calls[0][1]?.method).toBe("PUT");
    expect(hacerFetch.mock.calls[1][0]).toBe(
      "http://api.test/estancias/est-demo/avisos?desde=2026-12-03T10%3A00%3A00%2B01%3A00",
    );
  });

  it("un error de la API llega como FalloApi con su detail y sus bloqueos", async () => {
    const hacerFetch = fetchFalso(() =>
      respuestaJson(
        {
          detail: "No se puede cerrar.",
          bloqueos: ["Falta confirmar la botella"],
        },
        409,
      ),
    );

    const fallo = await crearClienteReal("http://api.test", hacerFetch)
      .cerrar("int-1", { motivos: {} })
      .catch((e: unknown) => e);

    expect(fallo).toBeInstanceOf(FalloApi);
    expect(fallo).toMatchObject({
      estado: 409,
      detail: "No se puede cerrar.",
      bloqueos: ["Falta confirmar la botella"],
    });
  });

  it("sin red, falla con estado 0 y una frase que dice qué hacer", async () => {
    const hacerFetch = vi.fn<typeof fetch>(() =>
      Promise.reject(new TypeError("fail")),
    );

    const fallo = await crearClienteReal("http://api.test", hacerFetch)
      .salud()
      .catch((e: unknown) => e);

    expect(fallo).toMatchObject({ estado: 0 });
    expect((fallo as FalloApi).detail).toMatch(/vuelve a intentarlo/);
  });

  it("un 204 se resuelve sin cuerpo", async () => {
    const hacerFetch = fetchFalso(() => new Response(null, { status: 204 }));

    await expect(
      crearClienteReal("http://api.test", hacerFetch).borrarDatos("est-demo"),
    ).resolves.toBeUndefined();
  });
});
