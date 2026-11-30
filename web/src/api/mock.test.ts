// Criterio 5: con VITE_API_MOCK=1 y la API parada, el cliente devuelve la
// habitación 214 de la semilla, vincula con 214001 y devuelve ficha y estado.

import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Perfil } from "../contrato/tipos";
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
      "He anotado el cepillo de dientes a la izquierda del lavabo.",
      "Limpieza terminada a las 11:42. Todo en su sitio.",
    ]);
    expect(avisos.map((a) => a.se_puede_deshacer)).toEqual([true, false]);
    expect(await cliente.avisos("est-demo", avisos[1].fecha)).toEqual([]);
  });

  it("deshace el aviso del perfil una sola vez (SPEC-020)", async () => {
    const cliente = crearCliente();
    const [perfil, cierre] = await cliente.avisos("est-demo");

    const [original, deshecho] = await cliente.deshacerAviso(perfil.id);

    expect(original).toEqual({ ...perfil, se_puede_deshacer: false });
    expect(deshecho.texto).toBe(
      "Deshecho. El cepillo de dientes vuelve a la derecha del lavabo.",
    );
    expect(deshecho.se_puede_deshacer).toBe(false);
    // Llega con `desde` y queda el último, después de los fijos.
    expect(await cliente.avisos("est-demo", cierre.fecha)).toEqual([deshecho]);
    expect((await cliente.avisos("est-demo")).at(-1)).toEqual(deshecho);

    const otraVez = await cliente.deshacerAviso(perfil.id).catch((e) => e);
    expect(otraVez).toMatchObject({ estado: 409 });
    expect(
      await cliente.deshacerAviso(cierre.id).catch((e) => e),
    ).toMatchObject({ estado: 409 });
    expect(
      await cliente.deshacerAviso("av-no-existe").catch((e) => e),
    ).toMatchObject({ estado: 404 });
  });

  it("lee y guarda el perfil, y lo lleva al estado y a la ficha (SPEC-019)", async () => {
    const cliente = crearCliente();
    const semilla = await cliente.perfil("est-demo");
    expect(semilla.objetos.map((o) => o.clase)).toEqual([
      "botella",
      "cepillo",
      "libro",
    ]);

    const perfil = {
      ...semilla,
      objetos: [
        {
          ...semilla.objetos[0],
          zona_id: "mesilla-derecha",
          posicion: { lateral: "derecha", fondo: "delante" },
        },
      ],
      preferencias: { avisar_antes: true, no_tocar: ["escritorio"] },
    } satisfies Perfil;
    expect(await cliente.guardarPerfil("est-demo", perfil)).toEqual(perfil);
    expect(await cliente.perfil("est-demo")).toEqual(perfil);

    const { objetos } = await cliente.estado("est-demo");
    const botella = objetos.find((o) => o.id === "obj-botella");
    expect(botella).toMatchObject({
      origen: "personal",
      zona_id: "mesilla-derecha",
      situacion: "sin_confirmar",
    });
    const ficha = await cliente.ficha("214");
    expect(ficha.no_tocar).toEqual(["escritorio"]);
    expect(ficha.insignias.imprescindibles).toBe(1);
  });

  it("una estancia sin perfil devuelve uno vacío (SPEC-019)", async () => {
    expect(await crearCliente().perfil("est-vuelta")).toEqual({
      objetos: [],
      pasos_despejados: [],
      preferencias: { avisar_antes: false, no_tocar: [] },
    });
  });

  it("lo que aún no está en el mock falla diciendo dónde añadirlo", async () => {
    const fallo = await crearCliente()
      .reiniciar()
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

  it("recorre las confirmaciones y el cierre: bloquea, pide motivo y cierra (SPEC-012)", async () => {
    const api = crearCliente();
    const { id, zonas } = await api.crearIntervencion("est-demo");
    for (const zona of zonas) {
      await api.capturarEntrada(id, zona, { detecciones: [] });
    }
    const estadoDe = (checklist: { items: { estado: string }[] }) =>
      checklist.items.map((item) => item.estado);

    // Recién fijada: bloquean la botella y las dos zonas de paso; los cuatro
    // importantes piden motivo.
    const fijado = await api.fijarEntrada(id);
    expect(fijado.puede_cerrar).toBe(false);
    expect(fijado.bloqueos).toEqual([
      "Falta confirmar la botella (imprescindible).",
      "Falta confirmar la zona de paso de la entrada a la cama.",
      "Falta confirmar la zona de paso de la cama al baño.",
    ]);
    expect(fijado.requiere_motivo).toEqual([
      "obj-mando",
      "obj-telefono",
      "obj-vaso",
      "obj-cepillo",
    ]);

    // Cerrar así no cambia nada y devuelve los bloqueos.
    const bloqueado = await api
      .cerrar(id, { motivos: {} })
      .catch((e: unknown) => e);
    expect((bloqueado as FalloApi).estado).toBe(409);
    expect((bloqueado as FalloApi).bloqueos).toEqual(fijado.bloqueos);
    expect((await api.checklist(id)).intervencion.fase).toBe("salida");

    // «Hecho» y un cambio justificado: la última confirmación manda.
    const hecho = await api.confirmar(id, {
      objeto_id: "obj-botella",
      tipo: "hecho",
    });
    expect(estadoDe(hecho)[1]).toBe("hecho");
    expect(hecho.bloqueos).not.toContain(
      "Falta confirmar la botella (imprescindible).",
    );
    const justificado = await api.confirmar(id, {
      objeto_id: "obj-vaso",
      tipo: "justificado",
      motivo: "apartado_del_paso",
      nueva_zona_id: "escritorio",
    });
    expect(justificado.items[3]).toMatchObject({
      estado: "justificado",
      motivo: "apartado_del_paso",
      nueva_zona_id: "escritorio",
    });
    expect(justificado.requiere_motivo).not.toContain("obj-vaso");

    const sinObjeto = await api
      .confirmar(id, { objeto_id: "obj-libro", tipo: "hecho" })
      .catch((e: unknown) => e);
    expect((sinObjeto as FalloApi).estado).toBe(404);
    const sinZona = await api
      .confirmar(id, {
        objeto_id: "obj-vaso",
        tipo: "justificado",
        motivo: "apartado_del_paso",
        nueva_zona_id: "terraza",
      })
      .catch((e: unknown) => e);
    expect((sinZona as FalloApi).estado).toBe(404);

    // Las zonas de paso.
    const unPaso = await api.marcarPaso(id, "cama-bano", {
      despejado: true,
      obstaculos: [],
    });
    expect(unPaso.pasos.map((paso) => paso.estado)).toEqual([
      "pendiente",
      "despejado",
    ]);
    expect(unPaso.bloqueos).toEqual([
      "Falta confirmar la zona de paso de la entrada a la cama.",
    ]);
    // SPEC-021: con una silla en el paso, la instrucción y el bloqueo la nombran.
    const conSilla = await api.marcarPaso(id, "cama-bano", {
      despejado: false,
      obstaculos: ["silla"],
    });
    const pasoConSilla = conSilla.pasos.find((p) => p.paso_id === "cama-bano");
    expect(pasoConSilla?.estado).toBe("obstaculo");
    expect(pasoConSilla?.instruccion).toBe(
      "Hay una silla en el paso de la cama al baño. Apártala y repite la foto.",
    );
    expect(conSilla.bloqueos).toContain(
      "Hay una silla en el paso de la cama al baño.",
    );
    await api.marcarPaso(id, "cama-bano", { despejado: true, obstaculos: [] });
    const otroPaso = await api
      .marcarPaso(id, "pasillo", { despejado: true, obstaculos: [] })
      .catch((e: unknown) => e);
    expect((otroPaso as FalloApi).estado).toBe(404);
    const sinBloqueos = await api.marcarPaso(id, "entrada-cama", {
      despejado: true,
      obstaculos: [],
    });
    expect(sinBloqueos.bloqueos).toEqual([]);
    // Recargar no lo pierde.
    expect(await crearCliente().checklist(id)).toEqual(sinBloqueos);

    // Sin bloqueos, los importantes que quedan piden motivo.
    expect(sinBloqueos.puede_cerrar).toBe(false);
    expect(sinBloqueos.requiere_motivo).toEqual([
      "obj-mando",
      "obj-telefono",
      "obj-cepillo",
    ]);
    const sinMotivo = await api
      .cerrar(id, { motivos: { "obj-mando": "No lo encuentro" } })
      .catch((e: unknown) => e);
    expect((sinMotivo as FalloApi).estado).toBe(409);
    expect((sinMotivo as FalloApi).bloqueos).toEqual([]);

    // Con un motivo para cada uno, cierra y devuelve el aviso.
    const { intervencion, aviso } = await api.cerrar(id, {
      motivos: {
        "obj-mando": "No lo encuentro",
        "obj-telefono": "Otro",
        "obj-cepillo": "El huésped se lo ha llevado",
      },
    });
    expect(intervencion.fase).toBe("cerrada");
    expect(intervencion.cerrada_en).not.toBeNull();
    expect(aviso.tipo).toBe("intervencion_cerrada");
    expect(aviso.texto).toBe(
      "Limpieza terminada a las 11:42. Todo en su sitio.",
    );

    // Cerrada: el checklist lo dice, la ficha no tiene nada abierto y ya no
    // se puede cambiar nada.
    expect((await api.checklist(id)).intervencion.fase).toBe("cerrada");
    expect((await api.ficha("214")).intervencion_abierta).toBeNull();
    const tarde = await api
      .confirmar(id, { objeto_id: "obj-mando", tipo: "hecho" })
      .catch((e: unknown) => e);
    expect((tarde as FalloApi).estado).toBe(409);
    expect((tarde as FalloApi).detail).toContain("ya está cerrada");
  });
});
