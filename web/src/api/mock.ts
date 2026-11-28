// El cliente en memoria (VITE_API_MOCK=1): responde con datos/semilla.json
// sin que la API esté en marcha.
//
// Cubre habitación, vincular, consentimiento, borrar datos, ficha, estado y
// avisos. Cada spec de web le añade las respuestas fijas que necesite, sin
// lógica: el comportamiento de verdad está en la API. Lo que no está aquí
// falla con un FalloApi que dice qué falta.

import type {
  Aviso,
  Checklist,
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

/** Avisos fijos del mock (SPEC-014). En la API los crea el cierre (SPEC-005). */
const AVISOS_MOCK: Aviso[] = [
  {
    id: "av-mock-1",
    estancia_id: "est-demo",
    fecha: "2026-12-03T10:42:00+00:00",
    tipo: "intervencion_cerrada",
    texto: "Limpieza terminada a las 11:42. Todo en su sitio.",
    se_puede_deshacer: false,
  },
];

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

// --- Intervenciones (SPEC-010) ---
//
// El mock recuerda las intervenciones en el dispositivo para que la ficha
// diga cuál está abierta y la captura de entrada sobreviva a una recarga. Solo
// lo justo: la comparación y el checklist de verdad están en la API.

const CLAVE_INTERVENCIONES = "mi-sitio:mock-intervenciones";
let intervencionesEnMemoria: Intervencion[] = [];

function leerIntervenciones(): Intervencion[] {
  try {
    const texto = localStorage.getItem(CLAVE_INTERVENCIONES);
    return texto ? (JSON.parse(texto) as Intervencion[]) : [];
  } catch {
    return intervencionesEnMemoria;
  }
}

function guardarIntervenciones(lista: Intervencion[]): void {
  intervencionesEnMemoria = lista;
  try {
    localStorage.setItem(CLAVE_INTERVENCIONES, JSON.stringify(lista));
  } catch {
    // Queda en memoria mientras la página está abierta.
  }
}

function abiertaDe(estanciaId: string): Intervencion | null {
  return (
    leerIntervenciones().find(
      (i) => i.estancia_id === estanciaId && i.fase !== "cerrada",
    ) ?? null
  );
}

function cambiarIntervencion(
  intervencionId: string,
  cambio: (intervencion: Intervencion) => void,
): Intervencion {
  const lista = leerIntervenciones();
  const intervencion = lista.find((i) => i.id === intervencionId);
  if (!intervencion) {
    throw new FalloApi(404, `No existe la intervención ${intervencionId}.`);
  }
  if (intervencion.fase !== "entrada") {
    throw new FalloApi(
      409,
      "La referencia ya está fijada. Sigue con la captura de salida.",
    );
  }
  cambio(intervencion);
  guardarIntervenciones(lista);
  return structuredClone(intervencion);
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
            "Ese código no existe. Revisa las seis cifras del mensaje de tu reserva.",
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
          intervencion_abierta: estancia ? abiertaDe(estancia.id) : null,
        };
      }),

    // SPEC-013: respuestas fijas. El mock no recuerda el consentimiento ni
    // borra nada; la web guarda la estancia que le devuelve.
    consentimiento: (estanciaId, cuerpo) =>
      responder(() => ({
        ...comoEstancia(buscarEstancia(estanciaId)),
        consentimiento: {
          aceptado: cuerpo.aceptado,
          guardar_perfil: cuerpo.guardar_perfil,
          fecha: new Date().toISOString(),
        },
      })),

    borrarDatos: (estanciaId) =>
      responder(() => {
        buscarEstancia(estanciaId);
      }),
    reiniciar: noEstaEnElMock("reiniciar"),

    // Como la API: si ya hay una abierta, devuelve esa. Cubre todas las zonas.
    crearIntervencion: (estanciaId) =>
      responder((): Intervencion => {
        const estancia = buscarEstancia(estanciaId);
        const abierta = abiertaDe(estancia.id);
        if (abierta) return abierta;
        const habitacion = buscarHabitacion(estancia.habitacion_id);
        const lista = leerIntervenciones();
        const nueva: Intervencion = {
          id: `int-mock-${lista.length + 1}`,
          estancia_id: estancia.id,
          rol: leerRol() === "mantenimiento" ? "mantenimiento" : "limpieza",
          fase: "entrada",
          zonas: habitacion.zonas.map((zona) => zona.id),
          zonas_capturadas: [],
          iniciada_en: new Date().toISOString(),
          cerrada_en: null,
        };
        guardarIntervenciones([...lista, nueva]);
        return structuredClone(nueva);
      }),

    capturarEntrada: (intervencionId, zonaId) =>
      responder(() =>
        cambiarIntervencion(intervencionId, (intervencion) => {
          if (!intervencion.zonas.includes(zonaId)) {
            throw new FalloApi(
              404,
              `La zona ${zonaId} no es de esta intervención.`,
            );
          }
          if (!intervencion.zonas_capturadas.includes(zonaId)) {
            intervencion.zonas_capturadas.push(zonaId);
          }
        }),
      ),

    // Fija la fase; el checklist que devuelve va vacío, sin comparar nada.
    fijarEntrada: (intervencionId) =>
      responder((): Checklist => {
        const intervencion = cambiarIntervencion(intervencionId, (i) => {
          const faltan = i.zonas.filter((z) => !i.zonas_capturadas.includes(z));
          if (faltan.length) {
            throw new FalloApi(
              409,
              `Faltan zonas por capturar: ${faltan.join(", ")}.`,
            );
          }
          i.fase = "salida";
          i.zonas_capturadas = [];
        });
        const estancia = buscarEstancia(intervencion.estancia_id);
        const habitacion = buscarHabitacion(estancia.habitacion_id);
        return {
          intervencion,
          items: [],
          pasos: habitacion.pasos.map((paso) => ({
            paso_id: paso.id,
            nombre: paso.nombre,
            estado: "pendiente",
            obstaculos: [],
          })),
          puede_cerrar: false,
          bloqueos: [],
          requiere_motivo: [],
        };
      }),
    capturarSalida: noEstaEnElMock("capturarSalida"),
    marcarPaso: noEstaEnElMock("marcarPaso"),
    confirmar: noEstaEnElMock("confirmar"),
    checklist: noEstaEnElMock("checklist"),
    cerrar: noEstaEnElMock("cerrar"),

    // Sin `desde`, todos; con `desde`, ninguno nuevo: los fijos ya se han dado.
    avisos: (estanciaId, desde) =>
      responder(() => {
        buscarEstancia(estanciaId);
        return desde
          ? []
          : structuredClone(
              AVISOS_MOCK.filter((aviso) => aviso.estancia_id === estanciaId),
            );
      }),

    perfil: noEstaEnElMock("perfil"),
    guardarPerfil: noEstaEnElMock("guardarPerfil"),
    deshacerAviso: noEstaEnElMock("deshacerAviso"),
    checkout: noEstaEnElMock("checkout"),
    cargarPerfil: noEstaEnElMock("cargarPerfil"),
  };
}
