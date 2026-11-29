// El motor del inicio del huésped: qué se dice y cuándo (SPEC-014).
// La API es falsa y guarda sus avisos en `servidor`.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FalloApi } from "../api/errores";
import type { Aviso } from "../contrato/tipos";
import { guardarMarca, leerMarca } from "./memoria";
import {
  crearMotor,
  FRASE_DESHACER_SIN_RED,
  SONDEO_MS,
  type MotorInicio,
  type VistaInicio,
} from "./sondeo";

const servidor = vi.hoisted(() => ({
  avisos: [] as Aviso[],
  resumen: "Habitación 214. Preparada.",
  caido: false,
}));

const api = vi.hoisted(() => ({
  vincular: vi.fn(),
  estado: vi.fn(),
  avisos: vi.fn(),
  deshacerAviso: vi.fn(),
}));
vi.mock("../api/cliente", () => ({ api }));

const voz = vi.hoisted(() => ({ decir: vi.fn(), anunciar: vi.fn() }));
vi.mock("../voz/decir", () => ({ decir: voz.decir }));
vi.mock("../voz/anunciar", () => ({ anunciar: voz.anunciar }));

const SIN_CONEXION = new FalloApi(0, "No hay conexión con el servidor.");

function caido<T>(respuesta: () => T): Promise<T> {
  return servidor.caido
    ? Promise.reject(SIN_CONEXION)
    : Promise.resolve(respuesta());
}

function aviso(id: string, minuto: number, texto: string): Aviso {
  return {
    id,
    estancia_id: "est-demo",
    fecha: `2026-12-03T10:${String(minuto).padStart(2, "0")}:00.123456+00:00`,
    tipo: "intervencion_cerrada",
    texto,
    se_puede_deshacer: false,
  };
}

const ayer = aviso(
  "av-1",
  0,
  "Limpieza terminada a las 11:00. Todo en su sitio.",
);
const nuevo = aviso(
  "av-2",
  42,
  "Limpieza terminada a las 11:42. Todo en su sitio.",
);

const dicho = () => voz.decir.mock.calls.map(([texto]) => texto as string);

let motor: MotorInicio;
let vista: VistaInicio;

function abrir() {
  motor = crearMotor("214001", (v) => (vista = v));
  motor.arrancar();
  return vi.advanceTimersByTimeAsync(0);
}

describe("motor del inicio del huésped", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    servidor.avisos = [ayer];
    servidor.resumen = "Habitación 214. Preparada.";
    servidor.caido = false;
    api.vincular.mockImplementation(() =>
      caido(() => ({
        estancia: { id: "est-demo", habitacion_id: "214" },
        habitacion: { id: "214", nombre: "Habitación 214" },
      })),
    );
    api.estado.mockImplementation(() =>
      caido(() => ({ resumen_voz: servidor.resumen })),
    );
    api.avisos.mockImplementation((_id: string, desde?: string) =>
      caido(() =>
        servidor.avisos.filter(
          (a) => !desde || Date.parse(a.fecha) > Date.parse(desde),
        ),
      ),
    );
  });

  afterEach(() => {
    motor.parar();
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it("al abrir, carga el estado y los avisos sin decir nada", async () => {
    await abrir();

    expect(vista.conexion).toBe("bien");
    expect(vista.datos?.resumen).toBe("Habitación 214. Preparada.");
    expect(vista.datos?.avisos.map((a) => a.id)).toEqual(["av-1"]);
    expect(voz.decir).not.toHaveBeenCalled();
  });

  it("criterio 4: en su puerta dice el resumen y después los avisos sin oír", async () => {
    await abrir();
    servidor.resumen =
      "Habitación 214. Revisada hoy a las 11:42. Todo en su sitio.";
    servidor.avisos = [ayer, nuevo];

    const frase = await motor.escanear({
      habitacion: "214",
      tipo: "puerta",
      id: null,
    });

    expect(frase).toBe(
      "Habitación 214. Revisada hoy a las 11:42. Todo en su sitio. " +
        "Limpieza terminada a las 11:00. Todo en su sitio. " +
        "Limpieza terminada a las 11:42. Todo en su sitio.",
    );
    expect(dicho()).toEqual([frase]);
    expect(leerMarca("est-demo")).toBe(nuevo.fecha);

    // La segunda vez ya los ha oído: solo el resumen.
    await motor.escanear({ habitacion: "214", tipo: "puerta", id: null });
    expect(dicho()[1]).toBe(
      "Habitación 214. Revisada hoy a las 11:42. Todo en su sitio.",
    );
  });

  it("criterio 5: en otra puerta dice cuál es y no pide nada de esa habitación", async () => {
    await abrir();
    vi.clearAllMocks();

    const frase = await motor.escanear({
      habitacion: "216",
      tipo: "puerta",
      id: null,
    });

    expect(frase).toBe("Esta es la 216. Tu habitación es la 214.");
    expect(dicho()).toEqual([frase]);
    expect(api.vincular).not.toHaveBeenCalled();
    expect(api.estado).not.toHaveBeenCalled();
    expect(api.avisos).not.toHaveBeenCalled();
  });

  it("criterio 6: un aviso nuevo se dice en la siguiente vuelta, y una sola vez", async () => {
    await abrir();

    servidor.avisos = [ayer, nuevo];
    await vi.advanceTimersByTimeAsync(SONDEO_MS);

    expect(dicho()).toEqual([nuevo.texto]);
    expect(vista.datos?.avisos.map((a) => a.id)).toEqual(["av-1", "av-2"]);
    expect(api.avisos).toHaveBeenLastCalledWith("est-demo", ayer.fecha);

    await vi.advanceTimersByTimeAsync(SONDEO_MS * 3);
    expect(dicho()).toEqual([nuevo.texto]);
  });

  it("criterio 6: lo dicho en la vuelta no se repite al escanear la puerta", async () => {
    guardarMarca("est-demo", ayer.fecha);
    await abrir();
    servidor.avisos = [ayer, nuevo];
    await vi.advanceTimersByTimeAsync(SONDEO_MS);

    await motor.escanear({ habitacion: "214", tipo: "puerta", id: null });

    expect(dicho()).toEqual([nuevo.texto, "Habitación 214. Preparada."]);
  });

  it("con la pestaña oculta no pregunta, y al volver pregunta en el acto", async () => {
    await abrir();
    const oculta = vi
      .spyOn(document, "visibilityState", "get")
      .mockReturnValue("hidden");
    api.avisos.mockClear();

    await vi.advanceTimersByTimeAsync(SONDEO_MS * 2);
    expect(api.avisos).not.toHaveBeenCalled();

    servidor.avisos = [ayer, nuevo];
    oculta.mockReturnValue("visible");
    document.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(0);

    expect(dicho()).toEqual([nuevo.texto]);
    oculta.mockRestore();
  });

  it("criterio 8: sin red lo dice una vez y conserva el último estado con su hora", async () => {
    await abrir();
    const hora = vista.datos?.hora;

    servidor.caido = true;
    await vi.advanceTimersByTimeAsync(SONDEO_MS);
    await vi.advanceTimersByTimeAsync(SONDEO_MS);

    expect(vista.conexion).toBe("sin_red");
    expect(vista.datos?.resumen).toBe("Habitación 214. Preparada.");
    expect(vista.datos?.hora).toBe(hora);
    expect(voz.decir).toHaveBeenCalledOnce();
    expect(voz.decir.mock.calls[0][0]).toMatch(
      /^No hay conexión con el servidor\. Último estado conocido: /,
    );
    expect(voz.decir.mock.calls[0][1]).toEqual({ urgente: true });

    servidor.caido = false;
    await vi.advanceTimersByTimeAsync(SONDEO_MS);
    expect(vista.conexion).toBe("bien");
    expect(voz.anunciar).toHaveBeenCalledWith("Conexión recuperada.");
  });

  it("criterio 8: si se abre sin red, enseña el último estado guardado", async () => {
    await abrir();
    motor.parar();

    servidor.caido = true;
    await abrir();

    expect(vista.conexion).toBe("sin_red");
    expect(vista.datos?.guardados).toBe(true);
    expect(vista.datos?.resumen).toBe("Habitación 214. Preparada.");

    // Al volver la red, lo que llegó mientras tanto se dice.
    servidor.caido = false;
    servidor.avisos = [ayer, nuevo];
    await vi.advanceTimersByTimeAsync(SONDEO_MS);
    expect(vista.datos?.guardados).toBe(false);
    expect(dicho().at(-1)).toBe(nuevo.texto);
  });

  it("criterio 10: al volver a abrir no se repite lo ya oído", async () => {
    servidor.avisos = [ayer, nuevo];
    await abrir();
    await motor.escanear({ habitacion: "214", tipo: "puerta", id: null });
    motor.parar();
    vi.clearAllMocks();

    await abrir();
    await vi.advanceTimersByTimeAsync(SONDEO_MS);
    await motor.escanear({ habitacion: "214", tipo: "puerta", id: null });

    expect(dicho()).toEqual(["Habitación 214. Preparada."]);
  });

  it("si el código ya no vale, lo dice y deja de preguntar", async () => {
    api.vincular.mockRejectedValue(
      new FalloApi(410, "Esa estancia ya ha terminado."),
    );
    await abrir();

    expect(vista.fallo).toBe("Esa estancia ya ha terminado.");
    expect(dicho()).toEqual(["Esa estancia ya ha terminado."]);

    await vi.advanceTimersByTimeAsync(SONDEO_MS * 2);
    expect(api.vincular).toHaveBeenCalledOnce();
  });

  // --- SPEC-020: deshacer un aviso del perfil ---

  const anotado: Aviso = {
    ...aviso(
      "av-p",
      30,
      "He anotado el cepillo de dientes a la izquierda del lavabo.",
    ),
    tipo: "perfil_actualizado",
    se_puede_deshacer: true,
  };

  it("SPEC-020: si ya no se puede deshacer, lo dice y quita el botón", async () => {
    servidor.avisos = [ayer, anotado];
    await abrir();
    api.deshacerAviso.mockRejectedValue(
      new FalloApi(409, "Este aviso ya está deshecho o no se puede deshacer."),
    );

    expect(await motor.deshacer("av-p")).toBe(true);

    expect(dicho()).toEqual([
      "Este aviso ya está deshecho o no se puede deshacer.",
    ]);
    const enVista = vista.datos?.avisos.find((a) => a.id === "av-p");
    expect(enVista?.se_puede_deshacer).toBe(false);
  });

  it("SPEC-020: sin conexión, lo dice y el botón sigue ahí", async () => {
    servidor.avisos = [ayer, anotado];
    await abrir();
    api.deshacerAviso.mockRejectedValue(SIN_CONEXION);

    expect(await motor.deshacer("av-p")).toBe(false);

    expect(dicho()).toEqual([FRASE_DESHACER_SIN_RED]);
    const enVista = vista.datos?.avisos.find((a) => a.id === "av-p");
    expect(enVista?.se_puede_deshacer).toBe(true);
  });
});
