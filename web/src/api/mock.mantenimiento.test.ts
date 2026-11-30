// SPEC-022: con VITE_API_MOCK=1, el mock recorre una intervención de
// mantenimiento como la API: solo las zonas elegidas, sin lo personal, con la
// nota de «No disponible» y con el aviso que compone el servidor.

import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Perfil } from "../contrato/tipos";
import { crearCliente } from "./cliente";
import { FalloApi } from "./errores";
import { guardarRol } from "./sesion";

/** Un perfil con la botella del huésped en la mesilla: sale en la ficha. */
const CON_BOTELLA: Perfil = {
  objetos: [
    {
      clase: "botella",
      origen: "personal",
      nivel: "imprescindible",
      noche: true,
      zona_id: "mesilla-derecha",
      posicion: { lateral: "derecha", fondo: "centro" },
    },
  ],
  pasos_despejados: [],
  preferencias: { avisar_antes: false, no_tocar: [] },
};

async function enSalida(zonas: string[]) {
  const api = crearCliente();
  const intervencion = await api.crearIntervencion("est-demo", { zonas });
  for (const zona of intervencion.zonas) {
    await api.capturarEntrada(intervencion.id, zona, { detecciones: [] });
  }
  return {
    api,
    intervencion,
    checklist: await api.fijarEntrada(intervencion.id),
  };
}

describe("cliente mock, con rol de mantenimiento", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubEnv("VITE_API_MOCK", "1");
    vi.stubGlobal("fetch", () =>
      Promise.reject(new Error("La API está parada")),
    );
    guardarRol("mantenimiento");
  });

  it("crea la intervención solo con las zonas elegidas, en el orden de la habitación (criterios 1 y 2)", async () => {
    const api = crearCliente();

    const intervencion = await api.crearIntervencion("est-demo", {
      zonas: ["escritorio", "mesilla-derecha"],
    });

    expect(intervencion.rol).toBe("mantenimiento");
    expect(intervencion.zonas).toEqual(["mesilla-derecha", "escritorio"]);
    const fuera = await api
      .capturarEntrada(intervencion.id, "lavabo", { detecciones: [] })
      .catch((e: unknown) => e);
    expect((fuera as FalloApi).estado).toBe(404);
  });

  it("una zona que la habitación no tiene da 404 y no abre nada", async () => {
    const api = crearCliente();

    const fallo = await api
      .crearIntervencion("est-demo", { zonas: ["terraza"] })
      .catch((e: unknown) => e);

    expect((fallo as FalloApi).estado).toBe(404);
    expect((await api.ficha("214")).intervencion_abierta).toBeNull();
  });

  it("el checklist no lleva los objetos personales (criterios 3 y 4)", async () => {
    const { checklist } = await enSalida(["mesilla-derecha", "lavabo"]);

    expect(checklist.items.map((item) => item.objeto_id)).toEqual([
      "obj-mando",
      "obj-vaso",
    ]);
    expect(JSON.stringify(checklist)).not.toMatch(/botella|cepillo/);
  });

  it("la ficha no dice qué son los objetos personales (criterios 3 y 4)", async () => {
    const api = crearCliente();
    await api.guardarPerfil("est-demo", CON_BOTELLA);

    const ficha = await api.ficha("214");

    expect(ficha.objetos.at(-1)).toEqual({
      id: "personal-1",
      origen: "personal",
      zona_id: "mesilla-derecha",
      situacion: "sin_confirmar",
    });
    expect(JSON.stringify(ficha.objetos)).not.toContain("botella");
    // Los del hotel llegan enteros.
    expect(ficha.objetos[0]).toMatchObject({ id: "obj-mando", clase: "mando" });
  });

  it("recorre «Sustituido», «No disponible» con su nota, las zonas de paso y el aviso (criterios 5 a 8)", async () => {
    const { api, intervencion } = await enSalida([
      "mesilla-derecha",
      "escritorio",
    ]);
    const { id } = intervencion;

    await api.confirmar(id, {
      objeto_id: "obj-mando",
      tipo: "justificado",
      motivo: "sustituido",
      nueva_zona_id: null,
      nota: "esta no se guarda",
    });
    const checklist = await api.confirmar(id, {
      objeto_id: "obj-telefono",
      tipo: "justificado",
      motivo: "en_reparacion",
      nueva_zona_id: null,
      nota: "  vuelve mañana ",
    });

    expect(checklist.items).toMatchObject([
      { estado: "justificado", motivo: "sustituido", nota: null },
      { estado: "justificado", motivo: "en_reparacion", nota: "vuelve mañana" },
    ]);
    expect(checklist.requiere_motivo).toEqual([]);

    // Criterio 8: sin las zonas de paso no se cierra.
    const bloqueado = await api
      .cerrar(id, { motivos: {} })
      .catch((e: unknown) => e);
    expect((bloqueado as FalloApi).estado).toBe(409);
    expect((bloqueado as FalloApi).bloqueos).toHaveLength(2);

    for (const paso of ["entrada-cama", "cama-bano"]) {
      await api.marcarPaso(id, paso, { despejado: true, obstaculos: [] });
    }
    const { aviso } = await api.cerrar(id, { motivos: {} });

    expect(aviso.texto).toBe(
      "Mantenimiento ha terminado a las 16:05. " +
        "Se ha sustituido el mando; está en la mesilla derecha, delante a la izquierda. " +
        "El teléfono no está disponible: vuelve mañana.",
    );
  });

  it("sin nada sustituido ni retirado, el aviso dice que todo está en su sitio", async () => {
    const { api, intervencion } = await enSalida(["escritorio"]);
    const { id } = intervencion;
    await api.confirmar(id, { objeto_id: "obj-telefono", tipo: "hecho" });
    for (const paso of ["entrada-cama", "cama-bano"]) {
      await api.marcarPaso(id, paso, { despejado: true, obstaculos: [] });
    }

    const { aviso } = await api.cerrar(id, { motivos: {} });

    expect(aviso.texto).toBe(
      "Mantenimiento ha terminado a las 16:05. Todo en su sitio.",
    );
  });
});

describe("cliente mock, con rol de limpieza (criterio 9)", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubEnv("VITE_API_MOCK", "1");
    guardarRol("limpieza");
  });

  it("sigue cubriendo todas las zonas, con lo personal en la ficha y en el checklist", async () => {
    const api = crearCliente();
    await api.guardarPerfil("est-demo", CON_BOTELLA);

    const ficha = await api.ficha("214");
    const intervencion = await api.crearIntervencion("est-demo");
    for (const zona of intervencion.zonas) {
      await api.capturarEntrada(intervencion.id, zona, { detecciones: [] });
    }
    const checklist = await api.fijarEntrada(intervencion.id);

    expect(intervencion.rol).toBe("limpieza");
    expect(intervencion.zonas).toHaveLength(4);
    expect(ficha.objetos.at(-1)).toMatchObject({
      id: "obj-botella",
      clase: "botella",
      nivel: "imprescindible",
    });
    expect(checklist.items.map((item) => item.objeto_id)).toEqual([
      "obj-mando",
      "obj-botella",
      "obj-telefono",
      "obj-vaso",
      "obj-cepillo",
    ]);
  });
});
