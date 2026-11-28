// El cliente en memoria (VITE_API_MOCK=1): responde con datos/semilla.json
// sin que la API esté en marcha.
//
// Cubre habitación, vincular, ficha y estado. Cada spec de web le añade las
// respuestas fijas que necesite, sin lógica: el comportamiento de verdad está
// en la API. Lo que no está aquí falla con un FalloApi que dice qué falta.

import type {
  Estancia,
  Habitacion,
  Intervencion,
  ObjetoEstancia,
} from "../contrato/tipos";
import type { ClienteApi } from "./cliente";
import { FalloApi } from "./errores";
import {
  semilla,
  type EstanciaSemilla,
  type HabitacionSemilla,
} from "./semilla";
import { guardarCodigoEstancia, leerRol } from "./sesion";

/** Frase fija del mock. En la API la genera el servidor (SPEC-006). */
const RESUMEN_VOZ_MOCK = "Habitación 214. Todavía no hay ninguna revisión.";

function buscarHabitacion(habitacionId: string): HabitacionSemilla {
  const habitacion = semilla.habitaciones.find((h) => h.id === habitacionId);
  if (!habitacion) {
    throw new FalloApi(404, `No existe la habitación ${habitacionId}.`);
  }
  return habitacion;
}

function buscarEstancia(estanciaId: string): EstanciaSemilla {
  const estancia = semilla.estancias.find((e) => e.id === estanciaId);
  if (!estancia)
    throw new FalloApi(404, `No existe la estancia ${estanciaId}.`);
  return estancia;
}

/** La habitación tal como la devuelve la API: sin los objetos por defecto. */
function comoHabitacion(habitacion: HabitacionSemilla): Habitacion {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { objetos_hotel, ...resto } = habitacion;
  return structuredClone(resto);
}

/** La estancia tal como la devuelve la API: sin código ni perfil. */
function comoEstancia(estancia: EstanciaSemilla): Estancia {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { codigo, perfil, ...resto } = estancia;
  return structuredClone(resto);
}

/** Antes de la primera intervención: los objetos del hotel en su sitio por defecto. */
function objetosIniciales(habitacion: HabitacionSemilla): ObjetoEstancia[] {
  return habitacion.objetos_hotel.map((objeto) => ({
    id: `obj-${objeto.clase}`,
    clase: objeto.clase,
    origen: "hotel",
    nivel: objeto.nivel,
    noche: objeto.noche,
    zona_id: objeto.zona_id,
    posicion: { ...objeto.posicion },
    cx: null,
    cy: null,
    texto: null,
    situacion: "sin_confirmar",
    nota: null,
    confirmado_en: null,
    confirmado_por: null,
  }));
}

function noEstaEnElMock(metodo: string): () => Promise<never> {
  return () =>
    Promise.reject(
      new FalloApi(
        501,
        `El mock no tiene respuesta para «${metodo}». Añádela en web/src/api/mock.ts.`,
      ),
    );
}

/** Ejecuta `respuesta` como si viniera de la red: los fallos llegan como promesa rechazada. */
async function responder<T>(respuesta: () => T): Promise<T> {
  return respuesta();
}

export function crearClienteMock(): ClienteApi {
  return {
    salud: () => responder(() => ({ estado: "ok" as const })),

    habitacion: (habitacionId) =>
      responder(() => comoHabitacion(buscarHabitacion(habitacionId))),

    vincular: (codigo) =>
      responder(() => {
        const estancia = semilla.estancias.find((e) => e.codigo === codigo);
        if (!estancia) {
          throw new FalloApi(
            404,
            "Ese código no corresponde a ninguna estancia. Revísalo y vuelve a escribirlo.",
          );
        }
        if (estancia.estado === "finalizada") {
          throw new FalloApi(410, "Esa estancia ya ha terminado.");
        }
        guardarCodigoEstancia(codigo);
        return {
          estancia: comoEstancia(estancia),
          habitacion: comoHabitacion(buscarHabitacion(estancia.habitacion_id)),
        };
      }),

    estado: (estanciaId) =>
      responder(() => {
        const estancia = buscarEstancia(estanciaId);
        return {
          estancia_id: estancia.id,
          habitacion_id: estancia.habitacion_id,
          resumen_voz: RESUMEN_VOZ_MOCK,
          ultima_intervencion: null,
          objetos: objetosIniciales(buscarHabitacion(estancia.habitacion_id)),
        };
      }),

    ficha: (habitacionId) =>
      responder(() => {
        const habitacion = buscarHabitacion(habitacionId);
        const estancia = semilla.estancias.find(
          (e) => e.habitacion_id === habitacionId && e.estado === "activa",
        );
        const perfil = estancia?.perfil;
        return {
          habitacion_id: habitacion.id,
          estancia_id: estancia?.id ?? null,
          insignias: {
            imprescindibles:
              perfil?.objetos.filter((o) => o.nivel === "imprescindible")
                .length ?? 0,
            pasos_despejados: perfil?.pasos_despejados.length ?? 0,
            avisar_antes: perfil?.preferencias.avisar_antes ?? false,
          },
          objetos: estancia ? objetosIniciales(habitacion) : [],
          pasos: structuredClone(habitacion.pasos),
          no_tocar: [...(perfil?.preferencias.no_tocar ?? [])],
          intervencion_abierta: null,
        };
      }),

    consentimiento: noEstaEnElMock("consentimiento"),
    borrarDatos: noEstaEnElMock("borrarDatos"),
    reiniciar: noEstaEnElMock("reiniciar"),

    // Respuesta fija (SPEC-009): una intervención nueva, en la entrada, que
    // cubre todas las zonas. El mock no la recuerda: la ficha sigue diciendo
    // que no hay ninguna abierta.
    crearIntervencion: (estanciaId) =>
      responder((): Intervencion => {
        const estancia = buscarEstancia(estanciaId);
        const habitacion = buscarHabitacion(estancia.habitacion_id);
        return {
          id: "int-mock",
          estancia_id: estancia.id,
          rol: leerRol() === "mantenimiento" ? "mantenimiento" : "limpieza",
          fase: "entrada",
          zonas: habitacion.zonas.map((zona) => zona.id),
          zonas_capturadas: [],
          iniciada_en: new Date().toISOString(),
          cerrada_en: null,
        };
      }),
    capturarEntrada: noEstaEnElMock("capturarEntrada"),
    fijarEntrada: noEstaEnElMock("fijarEntrada"),
    capturarSalida: noEstaEnElMock("capturarSalida"),
    marcarPaso: noEstaEnElMock("marcarPaso"),
    confirmar: noEstaEnElMock("confirmar"),
    checklist: noEstaEnElMock("checklist"),
    cerrar: noEstaEnElMock("cerrar"),

    avisos: noEstaEnElMock("avisos"),

    perfil: noEstaEnElMock("perfil"),
    guardarPerfil: noEstaEnElMock("guardarPerfil"),
    deshacerAviso: noEstaEnElMock("deshacerAviso"),
    checkout: noEstaEnElMock("checkout"),
    cargarPerfil: noEstaEnElMock("cargarPerfil"),
  };
}
