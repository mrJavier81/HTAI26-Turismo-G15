// Criterio 5: con VITE_API_MOCK=1 y la API parada, el cliente devuelve la
// habitación 214 de la semilla, vincula con 214001 y devuelve ficha y estado.

import { beforeEach, describe, expect, it, vi } from "vitest";

import { crearCliente } from "./cliente";
import { FalloApi } from "./errores";
import { leerCodigoEstancia } from "./sesion";

describe("cliente mock", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubEnv("VITE_API_MOCK", "1");
    // Si el mock llamara a la red, la prueba fallaría: la API está «parada».
    vi.stubGlobal("fetch", () =>
      Promise.reject(new Error("La API está parada")),
    );
  });

  it("devuelve la habitación 214 de la semilla, sin los objetos por defecto", async () => {
    const habitacion = await crearCliente().habitacion("214");

    expect(habitacion.nombre).toBe("Habitación 214");
    expect(habitacion.zonas.map((z) => z.id)).toEqual([
      "mesilla-derecha",
      "mesilla-izquierda",
      "escritorio",
      "lavabo",
    ]);
    expect(habitacion).not.toHaveProperty("objetos_hotel");
  });

  it("vincula con el código 214001, sin devolver el código ni el perfil", async () => {
    const { estancia, habitacion } = await crearCliente().vincular("214001");

    expect(estancia.id).toBe("est-demo");
    expect(estancia.estado).toBe("activa");
    expect(estancia).not.toHaveProperty("codigo");
    expect(estancia).not.toHaveProperty("perfil");
    expect(habitacion.id).toBe("214");
    expect(leerCodigoEstancia()).toBe("214001");
  });

  it("con un código que no existe, falla con 404 y no guarda nada", async () => {
    const fallo = await crearCliente()
      .vincular("999999")
      .catch((e: unknown) => e);

    expect(fallo).toBeInstanceOf(FalloApi);
    expect((fallo as FalloApi).estado).toBe(404);
    expect((fallo as FalloApi).detail).toBe(
      "Ese código no existe. Revisa las seis cifras del mensaje de tu reserva.",
    );
    expect(leerCodigoEstancia()).toBeNull();
  });

  it("guarda el consentimiento y devuelve la estancia con él (SPEC-013)", async () => {
    const estancia = await crearCliente().consentimiento("est-demo", {
      aceptado: true,
      guardar_perfil: true,
    });

    expect(estancia.id).toBe("est-demo");
    expect(estancia.consentimiento).toMatchObject({
      aceptado: true,
      guardar_perfil: true,
    });
    expect(estancia).not.toHaveProperty("codigo");
  });

  it("borra los datos de una estancia que existe y falla con 404 si no (SPEC-013)", async () => {
    await expect(
      crearCliente().borrarDatos("est-demo"),
    ).resolves.toBeUndefined();
    const fallo = await crearCliente()
      .borrarDatos("no-existe")
      .catch((e: unknown) => e);
    expect((fallo as FalloApi).estado).toBe(404);
  });

  it("devuelve la ficha de la 214 con los objetos del hotel sin confirmar", async () => {
    const ficha = await crearCliente().ficha("214");

    expect(ficha.estancia_id).toBe("est-demo");
    expect(ficha.objetos.map((o) => o.id)).toEqual([
      "obj-mando",
      "obj-telefono",
      "obj-vaso",
    ]);
    expect(ficha.objetos.every((o) => o.situacion === "sin_confirmar")).toBe(
      true,
    );
    expect(ficha.insignias).toEqual({
      imprescindibles: 1,
      pasos_despejados: 2,
      avisar_antes: true,
    });
    expect(ficha.pasos.map((p) => p.id)).toEqual(["entrada-cama", "cama-bano"]);
    expect(ficha.intervencion_abierta).toBeNull();
  });

  it("devuelve el estado de la estancia de la demo", async () => {
    const estado = await crearCliente().estado("est-demo");

    expect(estado.habitacion_id).toBe("214");
    expect(estado.resumen_voz).not.toBe("");
    expect(estado.ultima_intervencion).toBeNull();
    expect(estado.objetos).toHaveLength(3);
  });

  it("devuelve los avisos fijos de la demo; con `desde`, ninguno nuevo", async () => {
    const cliente = crearCliente();
    const avisos = await cliente.avisos("est-demo");

    expect(avisos.map((a) => a.texto)).toEqual([
      "Limpieza terminada a las 11:42. Todo en su sitio.",
    ]);
    expect(await cliente.avisos("est-demo", avisos[0].fecha)).toEqual([]);
  });

  it("lo que aún no está en el mock falla diciendo dónde añadirlo", async () => {
    const fallo = await crearCliente()
      .cerrar("int-1", { motivos: {} })
      .catch((e: unknown) => e);

    expect(fallo).toBeInstanceOf(FalloApi);
    expect((fallo as FalloApi).detail).toContain("web/src/api/mock.ts");
  });

  it("recorre la captura de entrada: abre, captura, no fija a medias y fija (SPEC-010)", async () => {
    const api = crearCliente();
    const intervencion = await api.crearIntervencion("est-demo");
    expect(intervencion.fase).toBe("entrada");
    expect(await api.crearIntervencion("est-demo")).toEqual(intervencion);
    expect((await api.ficha("214")).intervencion_abierta?.id).toBe(
      intervencion.id,
    );

    const tras = await api.capturarEntrada(intervencion.id, "lavabo", {
      detecciones: [],
    });
    expect(tras.zonas_capturadas).toEqual(["lavabo"]);

    const aMedias = await api
      .fijarEntrada(intervencion.id)
      .catch((e: unknown) => e);
    expect((aMedias as FalloApi).estado).toBe(409);

    for (const zona of intervencion.zonas) {
      await api.capturarEntrada(intervencion.id, zona, { detecciones: [] });
    }
    const checklist = await api.fijarEntrada(intervencion.id);
    expect(checklist.intervencion.fase).toBe("salida");
  });

  it("recorre la captura de salida con sus tres checklists fijos (SPEC-011)", async () => {
    const api = crearCliente();
    const { id, zonas } = await api.crearIntervencion("est-demo");
    const estados = (checklist: { items: { estado: string }[] }) =>
      checklist.items.map((item) => item.estado);

    // En la entrada todavía no hay checklist ni captura de salida.
    const pronto = await api.checklist(id).catch((e: unknown) => e);
    expect((pronto as FalloApi).estado).toBe(409);
    const antes = await api
      .capturarSalida(id, "lavabo", { detecciones: [] })
      .catch((e: unknown) => e);
    expect((antes as FalloApi).estado).toBe(409);

    for (const zona of zonas) {
      await api.capturarEntrada(id, zona, { detecciones: [] });
    }

    // 1. Todo pendiente.
    const fijado = await api.fijarEntrada(id);
    expect(fijado.items.map((item) => item.clase)).toEqual([
      "mando",
      "botella",
      "telefono",
      "vaso",
      "cepillo",
    ]);
    expect(new Set(estados(fijado))).toEqual(new Set(["pendiente"]));
    expect(await api.checklist(id)).toEqual(fijado);

    // 2. La primera captura de la mesilla derecha: el mando, movido.
    const movido = await api.capturarSalida(id, "mesilla-derecha", {
      detecciones: [],
    });
    expect(movido.intervencion.zonas_capturadas).toEqual(["mesilla-derecha"]);
    expect(estados(movido)).toEqual([
      "movido",
      "ok",
      "pendiente",
      "pendiente",
      "pendiente",
    ]);
    expect(movido.items[0].visto?.zona_id).toBe("escritorio");
    expect(movido.items[0].instruccion).toBe(
      "Mando: está en el escritorio. Va en la mesilla derecha, delante a la izquierda.",
    );
    // Recargar no lo pierde.
    expect(await crearCliente().checklist(id)).toEqual(movido);

    // 3. Al repetirla y capturar el resto, todo en su sitio.
    for (const zona of zonas) {
      await api.capturarSalida(id, zona, { detecciones: [] });
    }
    const final = await api.checklist(id);
    expect(new Set(estados(final))).toEqual(new Set(["ok"]));
    expect(final.items.every((item) => item.instruccion === null)).toBe(true);

    const otra = await api
      .capturarSalida(id, "terraza", { detecciones: [] })
      .catch((e: unknown) => e);
    expect((otra as FalloApi).estado).toBe(404);
  });
});
