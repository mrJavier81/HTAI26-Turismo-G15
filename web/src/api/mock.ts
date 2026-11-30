// El cliente en memoria (VITE_API_MOCK=1): responde con datos/semilla.json
// sin que la API esté en marcha.
//
// Cubre habitación, vincular, consentimiento, borrar datos, ficha, estado,
// avisos, la captura de entrada, el checklist de la captura de salida, las
// confirmaciones y el cierre, y el perfil. Cada spec de web le añade las respuestas fijas
// que necesite, con la lógica justa: el comportamiento de verdad está en la
// API. Lo que no está aquí falla con un FalloApi que dice qué falta.

import type {
  ClaseObstaculo,
  Aviso,
  Checklist,
  ClaseObjeto,
  CuerpoConfirmacion,
  CuerpoCrearEstancia,
  CuerpoPaso,
  Deteccion,
  Estancia,
  Habitacion,
  Intervencion,
  ItemChecklist,
  Nivel,
  ObjetoEstancia,
  ObjetoPerfil,
  PasoChecklist,
  Perfil,
  RespuestaCerrar,
  RespuestaCrearEstancia,
  ResumenEstancia,
} from "../contrato/tipos";
import type { ClienteApi } from "./cliente";
import { FalloApi } from "./errores";
import {
  semilla,
  type EstanciaSemilla,
  type HabitacionSemilla,
} from "./semilla";
import { guardarEnDispositivo, leerDelDispositivo } from "../comun/dispositivo";
import { guardarCodigoEstancia, leerCodigoEstancia, leerRol } from "./sesion";

/** Frase fija del mock. En la API la genera el servidor (SPEC-006). */
const RESUMEN_VOZ_MOCK = "Habitación 214. Todavía no hay ninguna revisión.";

/**
 * Frases fijas del mock para «¿Dónde está…?» y «¿Qué hay aquí?» (SPEC-017),
 * las mismas que da la API antes de la primera intervención. En la API las
 * genera el servidor.
 */
const FRASES_OBJETO_MOCK: Record<string, string> = {
  "obj-mando":
    "El mando está en la mesilla derecha, delante a la izquierda. Todavía no se ha comprobado.",
  "obj-telefono":
    "El teléfono está en el escritorio, a la izquierda. Todavía no se ha comprobado.",
  "obj-vaso":
    "El vaso está en el lavabo, detrás a la derecha. Todavía no se ha comprobado.",
};
const FRASES_ZONA_MOCK: Record<string, string> = {
  "mesilla-derecha": "Mesilla derecha: mando.",
  "mesilla-izquierda": "Mesilla izquierda: no hay nada anotado.",
  escritorio: "Escritorio: teléfono.",
  lavabo: "Lavabo: vaso.",
};

/**
 * Avisos fijos del mock (SPEC-014). En la API los crea el cierre (SPEC-005) y,
 * los que se pueden deshacer, la captura de entrada cuando ve un objeto en otro
 * sitio del que pedía el perfil (SPEC-020).
 */
const AVISOS_MOCK: Aviso[] = [
  {
    id: "av-mock-perfil",
    estancia_id: "est-demo",
    fecha: "2026-12-03T10:15:00+00:00",
    tipo: "perfil_actualizado",
    texto: "He anotado el cepillo de dientes a la izquierda del lavabo.",
    se_puede_deshacer: true,
  },
  {
    id: "av-mock-1",
    estancia_id: "est-demo",
    fecha: "2026-12-03T10:42:00+00:00",
    tipo: "intervencion_cerrada",
    texto: "Limpieza terminada a las 11:42. Todo en su sitio.",
    se_puede_deshacer: false,
  },
];

/** El aviso fijo de cierre: el modelo del que devuelve `cerrar`. */
const AVISO_CIERRE_MOCK = AVISOS_MOCK.find(
  (aviso) => aviso.tipo === "intervencion_cerrada",
)!;

/** Lo que dice la API al deshacer cada aviso fijo que se puede deshacer. */
const DESHECHO_MOCK: Record<string, string> = {
  "av-mock-perfil":
    "Deshecho. El cepillo de dientes vuelve a la derecha del lavabo.",
};

// --- Deshacer avisos (SPEC-020) ---
//
// El mock recuerda en el dispositivo qué avisos se han deshecho y cuándo.

const CLAVE_DESHECHOS = "mi-sitio:mock-deshechos";
let deshechosEnMemoria: Record<string, string> = {};

function leerDeshechos(): Record<string, string> {
  try {
    const texto = localStorage.getItem(CLAVE_DESHECHOS);
    return texto ? (JSON.parse(texto) as Record<string, string>) : {};
  } catch {
    return deshechosEnMemoria;
  }
}

function guardarDeshechos(deshechos: Record<string, string>): void {
  deshechosEnMemoria = deshechos;
  try {
    localStorage.setItem(CLAVE_DESHECHOS, JSON.stringify(deshechos));
  } catch {
    // Queda en memoria mientras la página está abierta.
  }
}

/** Los avisos fijos con lo deshecho aplicado, y un aviso por cada deshecho. */
function avisosMock(): Aviso[] {
  const deshechos = leerDeshechos();
  const fijos = AVISOS_MOCK.map((aviso) => ({
    ...structuredClone(aviso),
    se_puede_deshacer: aviso.se_puede_deshacer && !(aviso.id in deshechos),
  }));
  const nuevos = Object.entries(deshechos).flatMap(([id, fecha]) => {
    const original = AVISOS_MOCK.find((aviso) => aviso.id === id);
    return original
      ? [
          {
            id: `${id}-deshecho`,
            estancia_id: original.estancia_id,
            fecha,
            tipo: "perfil_actualizado" as const,
            texto: DESHECHO_MOCK[id],
            se_puede_deshacer: false,
          },
        ]
      : [];
  });
  const { finalizadas } = leerSalidasDeEstancia();
  return [...fijos, ...nuevos].filter(
    (aviso) => !finalizadas.includes(aviso.estancia_id),
  );
}

function buscarHabitacion(habitacionId: string): HabitacionSemilla {
  const habitacion = semilla.habitaciones.find((h) => h.id === habitacionId);
  if (!habitacion) {
    throw new FalloApi(404, `No existe la habitación ${habitacionId}.`);
  }
  return habitacion;
}

// --- Estancias que crea recepción (SPEC-025) ---
//
// Viven en memoria mientras la página está abierta, como en la API.

let estanciasCreadas: EstanciaSemilla[] = [];

/** Las de la semilla y las que ha creado recepción. */
function todasLasEstancias(): EstanciaSemilla[] {
  return [...semilla.estancias, ...estanciasCreadas];
}

/** Vacía las estancias creadas. Para las pruebas. */
export function olvidarEstanciasCreadas(): void {
  estanciasCreadas = [];
}

function exigirRecepcion(): void {
  if (leerRol() !== "recepcion") {
    throw new FalloApi(403, "Con este rol no se puede ver ni hacer esto.");
  }
}

function leerFecha(texto: string, campo: string): string {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(texto) ||
    Number.isNaN(Date.parse(`${texto}T00:00:00Z`))
  ) {
    throw new FalloApi(
      422,
      `La fecha ${campo} no es válida. Escríbela como año-mes-día, por ejemplo 2026-12-03.`,
    );
  }
  return texto;
}

function codigoLibre(habitacionId: string): string {
  const usados = new Set(todasLasEstancias().map((e) => e.codigo));
  for (let n = 1; n < 1000; n++) {
    const codigo = `${habitacionId}${String(n).padStart(3, "0")}`;
    if (!usados.has(codigo)) return codigo;
  }
  throw new FalloApi(409, "No quedan códigos libres para esta habitación.");
}

function crearEstanciaMock(
  cuerpo: CuerpoCrearEstancia,
): RespuestaCrearEstancia {
  exigirRecepcion();
  const habitacion = semilla.habitaciones.find(
    (h) => h.id === cuerpo.habitacion_id.trim(),
  );
  if (!habitacion) {
    throw new FalloApi(
      404,
      `La habitación «${cuerpo.habitacion_id}» no tiene Mi Sitio. Elige una de la lista.`,
    );
  }
  const desde = leerFecha(cuerpo.desde, "de llegada");
  const hasta = leerFecha(cuerpo.hasta, "de salida");
  if (hasta < desde) {
    throw new FalloApi(
      422,
      "La fecha de salida va antes que la de llegada. Cambia una de las dos.",
    );
  }
  const codigo = codigoLibre(habitacion.id);
  const estancia: EstanciaSemilla = {
    id: `est-${codigo}`,
    habitacion_id: habitacion.id,
    desde,
    hasta,
    estado: "reservada",
    consentimiento: null,
    codigo,
    perfil: null,
  };
  estanciasCreadas.push(estancia);
  return { estancia: comoEstancia(estancia), codigo };
}

function resumenMock(estancia: EstanciaSemilla): ResumenEstancia {
  const objetos = objetosIniciales(
    buscarHabitacion(estancia.habitacion_id),
    perfilDe(estancia),
  );
  const cuantos = (nivel: Nivel) =>
    objetos.filter((o) => o.nivel === nivel).length;
  return {
    estancia: comoEstancia(estancia),
    codigo: estancia.codigo,
    ultima_intervencion: null,
    objetos: {
      imprescindible: cuantos("imprescindible"),
      importante: cuantos("importante"),
      secundario: cuantos("secundario"),
    },
    avisos: avisosMock().filter((a) => a.estancia_id === estancia.id).length,
  };
}

function buscarEstancia(estanciaId: string): EstanciaSemilla {
  const estancia = todasLasEstancias().find((e) => e.id === estanciaId);
  if (!estancia)
    throw new FalloApi(404, `No existe la estancia ${estanciaId}.`);
  if (leerSalidasDeEstancia().finalizadas.includes(estanciaId))
    throw new FalloApi(
      410,
      "Esta estancia ha terminado. Vincula tu nueva estancia.",
    );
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

/**
 * Antes de la primera intervención: los objetos del hotel en su sitio por
 * defecto, o donde pida el perfil, y los personales del perfil que tienen
 * zona (SPEC-019).
 */
function objetosIniciales(
  habitacion: HabitacionSemilla,
  perfil: Perfil | null,
): ObjetoEstancia[] {
  const preferencias = perfil?.objetos ?? [];
  const delHotel = habitacion.objetos_hotel.map((objeto): ObjetoEstancia => {
    const preferencia = preferencias.find(
      (o) => o.origen === "hotel" && o.clase === objeto.clase,
    );
    const conSitio = preferencia?.zona_id && preferencia.posicion;
    return {
      id: `obj-${objeto.clase}`,
      clase: objeto.clase,
      origen: "hotel",
      nivel: preferencia?.nivel ?? objeto.nivel,
      noche: preferencia?.noche ?? objeto.noche,
      zona_id: conSitio ? preferencia.zona_id : objeto.zona_id,
      posicion: { ...(conSitio ? preferencia.posicion! : objeto.posicion) },
      cx: null,
      cy: null,
      texto: null,
      situacion: "sin_confirmar",
      nota: null,
      confirmado_en: null,
      confirmado_por: null,
    };
  });
  const ids = new Set(delHotel.map((o) => o.id));
  const personales = preferencias
    .filter((o) => o.origen === "personal" && o.zona_id && o.posicion)
    .map((o): ObjetoEstancia => {
      let id = `obj-${o.clase}`;
      for (let n = 2; ids.has(id); n++) id = `obj-${o.clase}-${n}`;
      ids.add(id);
      return {
        id,
        clase: o.clase,
        origen: "personal",
        nivel: o.nivel,
        noche: o.noche,
        zona_id: o.zona_id,
        posicion: { ...o.posicion! },
        cx: null,
        cy: null,
        texto: null,
        situacion: "sin_confirmar",
        nota: null,
        confirmado_en: null,
        confirmado_por: null,
      };
    });
  return [...delHotel, ...personales];
}

// --- Perfil (SPEC-019) ---
//
// El mock recuerda en el dispositivo el perfil que se guarda, por estancia.
// Sin comprobarlo: eso lo hace la API.

const CLAVE_PERFILES = "mi-sitio:mock-perfiles";
let perfilesEnMemoria: Record<string, Perfil> = {};

function leerPerfiles(): Record<string, Perfil> {
  try {
    const texto = localStorage.getItem(CLAVE_PERFILES);
    return texto ? (JSON.parse(texto) as Record<string, Perfil>) : {};
  } catch {
    return perfilesEnMemoria;
  }
}

function perfilDe(estancia: EstanciaSemilla): Perfil | null {
  return leerPerfiles()[estancia.id] ?? estancia.perfil;
}

function guardarPerfilMock(estanciaId: string, perfil: Perfil): void {
  const perfiles = { ...leerPerfiles(), [estanciaId]: structuredClone(perfil) };
  perfilesEnMemoria = perfiles;
  try {
    localStorage.setItem(CLAVE_PERFILES, JSON.stringify(perfiles));
  } catch {
    // Queda en memoria mientras la página está abierta.
  }
}

const PERFIL_VACIO: Perfil = {
  objetos: [],
  pasos_despejados: [],
  preferencias: { avisar_antes: false, no_tocar: [] },
};

interface SalidasDeEstancia {
  finalizadas: string[];
  perfiles: Record<string, ObjetoPerfil[]>;
}
const CLAVE_CHECKOUT = "mi-sitio:mock-checkout";
function leerSalidasDeEstancia(): SalidasDeEstancia {
  const texto = leerDelDispositivo(CLAVE_CHECKOUT);
  return texto ? JSON.parse(texto) : { finalizadas: [], perfiles: {} };
}

function exigirHuesped(estancia: EstanciaSemilla) {
  if (leerRol() !== "huesped" || leerCodigoEstancia() !== estancia.codigo)
    throw new FalloApi(403, "Vuelve a vincular tu estancia para continuar.");
}

function objetosParaVolver(estancia: EstanciaSemilla): ObjetoPerfil[] {
  const perfil = perfilDe(estancia);
  const objetos = new Map(
    (perfil?.objetos ?? []).map((o) => [o.clase, structuredClone(o)]),
  );
  const hotel = buscarHabitacion(estancia.habitacion_id).objetos_hotel;
  const trabajos = leerTrabajos();
  for (const intervencion of leerIntervenciones()) {
    if (
      intervencion.estancia_id !== estancia.id ||
      intervencion.fase === "entrada"
    )
      continue;
    const entrada = trabajos[intervencion.id]?.entrada;
    if (!entrada) continue;
    for (const objeto of objetos.values()) {
      if (objeto.zona_id && Object.hasOwn(entrada, objeto.zona_id)) {
        objeto.zona_id = null;
        objeto.posicion = null;
      }
    }
    for (const [zona_id, detecciones] of Object.entries(entrada)) {
      for (const deteccion of detecciones) {
        if (!Object.hasOwn(CON_ARTICULO, deteccion.clase)) continue;
        const clase = deteccion.clase as ClaseObjeto;
        const original = hotel.find((o) => o.clase === clase);
        const anterior = objetos.get(clase);
        objetos.set(clase, {
          clase,
          origen: anterior?.origen ?? (original ? "hotel" : "personal"),
          nivel: anterior?.nivel ?? original?.nivel ?? "importante",
          noche: anterior?.noche ?? original?.noche ?? false,
          zona_id,
          posicion: deteccion.posicion,
        });
      }
    }
  }
  return [...objetos.values()];
}

// --- Intervenciones (SPEC-010) ---
//
// El mock recuerda las intervenciones en el dispositivo para que la ficha
// diga cuál está abierta y las capturas sobrevivan a una recarga. Solo lo
// justo: la comparación y el checklist de verdad están en la API.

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

/** Como la API: 409 con lo que toca hacer si la intervención no está en esa fase. */
function exigirFase(intervencion: Intervencion, fase: "entrada" | "salida") {
  if (intervencion.fase === fase) return;
  if (intervencion.fase === "cerrada") {
    throw new FalloApi(
      409,
      "Esta intervención ya está cerrada. Para volver a revisar la habitación, abre una nueva.",
    );
  }
  throw new FalloApi(
    409,
    intervencion.fase === "entrada"
      ? "Aún estás en la captura de entrada. Captura todas las zonas y fija la referencia antes de seguir."
      : "La referencia ya está fijada. Sigue con la captura de salida.",
  );
}

function cambiarIntervencion(
  intervencionId: string,
  cambio: (intervencion: Intervencion) => void,
  fase: "entrada" | "salida" = "entrada",
): Intervencion {
  const lista = leerIntervenciones();
  const intervencion = lista.find((i) => i.id === intervencionId);
  if (!intervencion) {
    throw new FalloApi(404, `No existe la intervención ${intervencionId}.`);
  }
  exigirFase(intervencion, fase);
  cambio(intervencion);
  guardarIntervenciones(lista);
  return structuredClone(intervencion);
}

/** Apunta la zona como capturada en la fase actual. 404 si no es de la intervención. */
function capturarZona(intervencion: Intervencion, zonaId: string): void {
  if (!intervencion.zonas.includes(zonaId)) {
    throw new FalloApi(404, `La zona ${zonaId} no es de esta intervención.`);
  }
  if (!intervencion.zonas_capturadas.includes(zonaId)) {
    intervencion.zonas_capturadas.push(zonaId);
  }
}

// --- Checklist de la captura de salida (SPEC-011) ---
//
// Tres checklists fijos, sin comparar nada: el mock no mira las detecciones.
// Todo pendiente; tras la primera captura de la mesilla derecha, el mando
// movido al escritorio; al repetirla, todo en su sitio. Los ítems de las demás
// zonas pasan a «ok» en cuanto se captura la suya. Las frases son las que
// daría la API (SPEC-006).

const ITEMS_MOCK: ItemChecklist[] = [
  {
    objeto_id: "obj-mando",
    clase: "mando",
    origen: "hotel",
    nivel: "importante",
    esperado: {
      zona_id: "mesilla-derecha",
      posicion: { lateral: "izquierda", fondo: "delante" },
      texto: "mesilla derecha, delante a la izquierda",
    },
    estado: "pendiente",
    visto: null,
    instruccion: null,
    motivo: null,
    nueva_zona_id: null,
    nota: null,
  },
  {
    objeto_id: "obj-botella",
    clase: "botella",
    origen: "personal",
    nivel: "imprescindible",
    esperado: {
      zona_id: "mesilla-derecha",
      posicion: { lateral: "derecha", fondo: "centro" },
      texto: "mesilla derecha, a la derecha",
    },
    estado: "pendiente",
    visto: null,
    instruccion: null,
    motivo: null,
    nueva_zona_id: null,
    nota: null,
  },
  {
    objeto_id: "obj-telefono",
    clase: "telefono",
    origen: "hotel",
    nivel: "importante",
    esperado: {
      zona_id: "escritorio",
      posicion: { lateral: "izquierda", fondo: "centro" },
      texto: "escritorio, a la izquierda",
    },
    estado: "pendiente",
    visto: null,
    instruccion: null,
    motivo: null,
    nueva_zona_id: null,
    nota: null,
  },
  {
    objeto_id: "obj-vaso",
    clase: "vaso",
    origen: "hotel",
    nivel: "importante",
    esperado: {
      zona_id: "lavabo",
      posicion: { lateral: "derecha", fondo: "detras" },
      texto: "lavabo, detrás a la derecha",
    },
    estado: "pendiente",
    visto: null,
    instruccion: null,
    motivo: null,
    nueva_zona_id: null,
    nota: null,
  },
  {
    objeto_id: "obj-cepillo",
    clase: "cepillo",
    origen: "personal",
    nivel: "importante",
    esperado: {
      zona_id: "lavabo",
      posicion: { lateral: "izquierda", fondo: "centro" },
      texto: "lavabo, a la izquierda",
    },
    estado: "pendiente",
    visto: null,
    instruccion: null,
    motivo: null,
    nueva_zona_id: null,
    nota: null,
  },
];

/** El mando, tras la primera captura de salida de su zona. */
const MANDO_MOVIDO: Pick<ItemChecklist, "estado" | "visto" | "instruccion"> = {
  estado: "movido",
  visto: {
    zona_id: "escritorio",
    posicion: { lateral: "centro", fondo: "centro" },
    texto: "escritorio, en el centro",
  },
  instruccion:
    "Mando: está en el escritorio. Va en la mesilla derecha, delante a la izquierda.",
};

// Cuántas veces se ha capturado cada zona en la salida, por intervención: es
// lo único que decide cuál de los checklists fijos toca.
const CLAVE_SALIDAS = "mi-sitio:mock-salidas";
type Salidas = Record<string, Record<string, number>>;
let salidasEnMemoria: Salidas = {};

function leerSalidas(): Salidas {
  try {
    const texto = localStorage.getItem(CLAVE_SALIDAS);
    return texto ? (JSON.parse(texto) as Salidas) : {};
  } catch {
    return salidasEnMemoria;
  }
}

function anotarSalida(intervencionId: string, zonaId: string): void {
  const salidas = leerSalidas();
  const veces = (salidas[intervencionId] ??= {});
  veces[zonaId] = (veces[zonaId] ?? 0) + 1;
  guardarSalidas(salidas);
}

function guardarSalidas(salidas: Salidas) {
  salidasEnMemoria = salidas;
  try {
    localStorage.setItem(CLAVE_SALIDAS, JSON.stringify(salidas));
  } catch {
    // Queda en memoria mientras la página está abierta.
  }
}

// --- Confirmaciones, zonas de paso y cierre (SPEC-012) ---
//
// El mock recuerda lo que Rosa confirma a mano y las zonas de paso que marca,
// y con eso dice si se puede cerrar. Es la única lógica que tiene: sin ella no
// se puede recorrer el cierre sin la API. Las frases de bloqueo son las que
// daría la API (SPEC-006) y el aviso del cierre es fijo.

interface TrabajoMock {
  entrada?: Record<string, Deteccion[]>;
  /** Por `objeto_id`: la última confirmación sustituye a la anterior. */
  confirmaciones: Record<string, CuerpoConfirmacion>;
  /** Por `paso_id`. */
  pasos: Record<string, CuerpoPaso>;
}

const CLAVE_TRABAJOS = "mi-sitio:mock-trabajos";
type Trabajos = Record<string, TrabajoMock>;
let trabajosEnMemoria: Trabajos = {};

function leerTrabajos(): Trabajos {
  try {
    const texto = localStorage.getItem(CLAVE_TRABAJOS);
    return texto ? (JSON.parse(texto) as Trabajos) : {};
  } catch {
    return trabajosEnMemoria;
  }
}

function cambiarTrabajo(
  intervencionId: string,
  cambio: (trabajo: TrabajoMock) => void,
): void {
  const trabajos = leerTrabajos();
  cambio((trabajos[intervencionId] ??= { confirmaciones: {}, pasos: {} }));
  guardarTrabajos(trabajos);
}

function guardarTrabajos(trabajos: Trabajos) {
  trabajosEnMemoria = trabajos;
  try {
    localStorage.setItem(CLAVE_TRABAJOS, JSON.stringify(trabajos));
  } catch {
    // Queda en memoria mientras la página está abierta.
  }
}

const CON_ARTICULO: Record<ClaseObjeto, string> = {
  mando: "el mando",
  telefono: "el teléfono",
  botella: "la botella",
  vaso: "el vaso",
  cepillo: "el cepillo de dientes",
  libro: "el libro",
};

// SPEC-021: lo que el servidor dice de los obstáculos de una zona de paso
// (`textos.instruccion_paso` y `textos.bloqueo_paso`), para que la demo sin
// API diga lo mismo.
const UN_OBSTACULO: Record<ClaseObstaculo, string> = {
  silla: "una silla",
  maleta: "una maleta",
  mochila: "una mochila",
  bolso: "un bolso",
};

function hayEnElPaso(nombre: string, obstaculos: ClaseObstaculo[]): string {
  const partes = obstaculos.map((o) => UN_OBSTACULO[o]);
  const lista =
    partes.length > 1
      ? `${partes.slice(0, -1).join(", ")} y ${partes.at(-1)}`
      : partes.join("");
  return `Hay ${lista} en el paso ${nombre}`;
}

function instruccionPaso(nombre: string, obstaculos: ClaseObstaculo[]): string {
  const unicos = [...new Set(obstaculos)];
  if (unicos.length === 0) {
    return `El paso ${nombre} no está despejado. Despéjalo y repite la foto.`;
  }
  const femenino = unicos.every((o) => o !== "bolso");
  const pronombre =
    unicos.length === 1 ? (femenino ? "la" : "lo") : femenino ? "las" : "los";
  return `${hayEnElPaso(nombre, unicos)}. Apárta${pronombre} y repite la foto.`;
}

function bloqueoPaso(paso: PasoChecklist): string {
  const unicos = [...new Set(paso.obstaculos)];
  return unicos.length
    ? `${hayEnElPaso(paso.nombre, unicos)}.`
    : `Falta confirmar la zona de paso ${paso.nombre}.`;
}

const NO_SE_PUEDE_CERRAR = "Todavía no se puede cerrar la habitación.";

function habitacionDe(intervencion: Intervencion): HabitacionSemilla {
  return buscarHabitacion(
    buscarEstancia(intervencion.estancia_id).habitacion_id,
  );
}

/** Como la API: una confirmación manda sobre lo que se vio en la foto. */
function conConfirmacion(
  item: ItemChecklist,
  confirmacion: CuerpoConfirmacion | undefined,
): ItemChecklist {
  if (!confirmacion) return item;
  if (confirmacion.tipo === "hecho") {
    return { ...item, estado: "hecho", instruccion: null };
  }
  return {
    ...item,
    estado: "justificado",
    instruccion: null,
    motivo: confirmacion.motivo,
    nueva_zona_id: confirmacion.nueva_zona_id,
    // La nota solo acompaña a «No disponible» (SPEC-022).
    nota:
      confirmacion.motivo === "en_reparacion"
        ? confirmacion.nota?.trim() || null
        : null,
  };
}

/**
 * El aviso de mantenimiento, como lo compone la API (`textos.aviso_cierre`,
 * SPEC-022), para que la demo sin API diga lo mismo: primero lo sustituido,
 * con dónde está, y después lo que no está disponible, con su nota. La hora
 * es fija, como la del aviso de limpieza.
 */
function avisoMantenimiento(
  items: ItemChecklist[],
  habitacion: HabitacionSemilla,
): string {
  const justificados = items.filter((item) => item.estado === "justificado");
  const sustituidos = justificados
    .filter((item) => item.motivo === "sustituido")
    .map((item) => {
      const zona = habitacion.zonas.find((z) => z.id === item.esperado.zona_id);
      const sitio = `${zona ? `${zona.articulo} ` : ""}${item.esperado.texto}`;
      return `Se ha sustituido ${CON_ARTICULO[item.clase]}; está en ${sitio}.`;
    });
  const noDisponibles = justificados
    .filter((item) => item.motivo === "en_reparacion")
    .map((item) => {
      const sujeto = CON_ARTICULO[item.clase];
      const nota = item.nota?.replace(/\.+$/, "").trim();
      return `${sujeto[0].toUpperCase()}${sujeto.slice(1)} no está disponible${nota ? `: ${nota}` : ""}.`;
    });
  const frases = [...sustituidos, ...noDisponibles];
  return `Mantenimiento ha terminado a las 16:05. ${frases.join(" ") || "Todo en su sitio."}`;
}

/**
 * Como la API (contrato, §7): mantenimiento y recepción reciben los objetos
 * personales solo con `origen`, `zona_id` y `situacion`, y con un `id` que no
 * dice qué son.
 */
function objetosParaRol(objetos: ObjetoEstancia[]): ObjetoEstancia[] {
  const rol = leerRol();
  if (rol !== "mantenimiento" && rol !== "recepcion") return objetos;
  let n = 0;
  return objetos.map((objeto) => {
    if (objeto.origen !== "personal") return objeto;
    n += 1;
    // Lo que falta no viaja: la ficha lo pinta como «no tocar» (`esReservado`).
    return {
      id: `personal-${n}`,
      origen: objeto.origen,
      zona_id: objeto.zona_id,
      situacion: objeto.situacion,
    } as ObjetoEstancia;
  });
}

/**
 * El checklist fijo que toca, con lo confirmado a mano encima. `motivos` son
 * los que llegan al cerrar: un importante sin resolver deja de pedir el suyo.
 */
function checklistMock(
  intervencion: Intervencion,
  motivos: Record<string, string> = {},
): Checklist {
  const veces = leerSalidas()[intervencion.id] ?? {};
  const trabajo = leerTrabajos()[intervencion.id];
  const items = structuredClone(ITEMS_MOCK)
    .filter((item) => intervencion.zonas.includes(item.esperado.zona_id))
    // Como la API: el checklist de mantenimiento no lleva lo personal (SPEC-022).
    .filter(
      (item) => intervencion.rol !== "mantenimiento" || item.origen === "hotel",
    )
    .map((item): ItemChecklist => {
      const capturas = veces[item.esperado.zona_id] ?? 0;
      if (capturas === 0) return item;
      if (item.clase === "mando" && capturas === 1) {
        return { ...item, ...structuredClone(MANDO_MOVIDO) };
      }
      return { ...item, estado: "ok", visto: { ...item.esperado } };
    })
    .map((item) =>
      conConfirmacion(item, trabajo?.confirmaciones[item.objeto_id]),
    );
  const pasos = habitacionDe(intervencion).pasos.map((paso): PasoChecklist => {
    const marcado = trabajo?.pasos[paso.id];
    const obstaculos =
      marcado && !marcado.despejado ? [...marcado.obstaculos] : [];
    return {
      paso_id: paso.id,
      nombre: paso.nombre,
      estado: !marcado
        ? "pendiente"
        : marcado.despejado
          ? "despejado"
          : "obstaculo",
      obstaculos,
      instruccion:
        marcado && !marcado.despejado
          ? instruccionPaso(paso.nombre, obstaculos)
          : null,
    };
  });

  // Bloquean los imprescindibles sin resolver y las zonas de paso sin
  // despejar; un importante sin resolver pide un motivo.
  const bloqueos: string[] = [];
  const requiere_motivo: string[] = [];
  for (const item of items) {
    if (["ok", "hecho", "justificado"].includes(item.estado)) continue;
    if (item.nivel === "imprescindible") {
      bloqueos.push(
        `Falta confirmar ${CON_ARTICULO[item.clase]} (imprescindible).`,
      );
    } else if (!motivos[item.objeto_id]?.trim()) {
      requiere_motivo.push(item.objeto_id);
    }
  }
  for (const paso of pasos) {
    if (paso.estado !== "despejado") {
      bloqueos.push(bloqueoPaso(paso));
    }
  }
  return {
    intervencion,
    items,
    pasos,
    puede_cerrar: bloqueos.length === 0 && requiere_motivo.length === 0,
    bloqueos,
    requiere_motivo,
  };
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
        const estancia = todasLasEstancias().find((e) => e.codigo === codigo);
        if (!estancia) {
          throw new FalloApi(
            404,
            "Ese código no existe. Revisa las seis cifras del mensaje de tu reserva.",
          );
        }
        if (
          estancia.estado === "finalizada" ||
          leerSalidasDeEstancia().finalizadas.includes(estancia.id)
        ) {
          throw new FalloApi(410, "Esa estancia ya ha terminado.");
        }
        guardarCodigoEstancia(codigo);
        return {
          estancia: comoEstancia(estancia),
          habitacion: comoHabitacion(buscarHabitacion(estancia.habitacion_id)),
        };
      }),

    checkout: (estanciaId, cuerpo) =>
      responder(() => {
        const estancia = buscarEstancia(estanciaId);
        exigirHuesped(estancia);
        const salidas = leerSalidasDeEstancia();
        let codigo: string | null = null;
        if (cuerpo.perfil === "guardar") {
          const letras = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
          do {
            codigo =
              "MS-" +
              Array.from(
                crypto.getRandomValues(new Uint8Array(6)),
                (n) => letras[n % letras.length],
              ).join("");
          } while (Object.hasOwn(salidas.perfiles, codigo));
          salidas.perfiles[codigo] = objetosParaVolver(estancia);
        }
        salidas.finalizadas.push(estanciaId);
        guardarEnDispositivo(CLAVE_CHECKOUT, JSON.stringify(salidas));
        guardarPerfilMock(estanciaId, PERFIL_VACIO);
        const intervenciones = leerIntervenciones();
        const trabajos = leerTrabajos();
        const capturas = leerSalidas();
        for (const i of intervenciones.filter(
          (i) => i.estancia_id === estanciaId,
        )) {
          delete trabajos[i.id];
          delete capturas[i.id];
        }
        guardarTrabajos(trabajos);
        guardarSalidas(capturas);
        guardarIntervenciones(
          intervenciones.filter((i) => i.estancia_id !== estanciaId),
        );
        return codigo ? { codigo_perfil: codigo } : null;
      }),
    cargarPerfil: (estanciaId, cuerpo) =>
      responder(() => {
        exigirHuesped(buscarEstancia(estanciaId));
        const salidas = leerSalidasDeEstancia();
        const codigo = cuerpo.codigo_perfil.trim().toUpperCase();
        if (!Object.hasOwn(salidas.perfiles, codigo))
          throw new FalloApi(
            404,
            "Ese código de vinculación no existe. Revísalo y vuelve a intentarlo.",
          );
        if (leerIntervenciones().some((i) => i.estancia_id === estanciaId))
          throw new FalloApi(
            409,
            "La habitación ya tiene una intervención. Consulta tu perfil desde el inicio.",
          );
        const perfil = structuredClone(PERFIL_VACIO);
        perfil.objetos = salidas.perfiles[codigo];
        guardarPerfilMock(estanciaId, perfil);
        return perfil;
      }),

    estado: (estanciaId) =>
      responder(() => {
        const estancia = buscarEstancia(estanciaId);
        return {
          estancia_id: estancia.id,
          habitacion_id: estancia.habitacion_id,
          resumen_voz: RESUMEN_VOZ_MOCK,
          ultima_intervencion: null,
          objetos: objetosIniciales(
            buscarHabitacion(estancia.habitacion_id),
            perfilDe(estancia),
          ),
          frases_objeto: { ...FRASES_OBJETO_MOCK },
          frases_zona: { ...FRASES_ZONA_MOCK },
        };
      }),

    ficha: (habitacionId) =>
      responder(() => {
        const habitacion = buscarHabitacion(habitacionId);
        const estancia = semilla.estancias.find(
          (e) =>
            e.habitacion_id === habitacionId &&
            e.estado === "activa" &&
            !leerSalidasDeEstancia().finalizadas.includes(e.id),
        );
        const perfil = estancia ? perfilDe(estancia) : null;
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
          objetos: estancia
            ? objetosParaRol(objetosIniciales(habitacion, perfil))
            : [],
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

    // Como la API: si ya hay una abierta, devuelve esa. Sin `zonas`, las cubre
    // todas; con ellas (mantenimiento, SPEC-022), solo esas, en el orden de la
    // habitación.
    crearIntervencion: (estanciaId, cuerpo) =>
      responder((): Intervencion => {
        const estancia = buscarEstancia(estanciaId);
        const abierta = abiertaDe(estancia.id);
        if (abierta) return abierta;
        const habitacion = buscarHabitacion(estancia.habitacion_id);
        const todas = habitacion.zonas.map((zona) => zona.id);
        const pedidas = cuerpo?.zonas?.length ? cuerpo.zonas : todas;
        const desconocida = pedidas.find((zonaId) => !todas.includes(zonaId));
        if (desconocida) {
          throw new FalloApi(
            404,
            `No existe la zona ${desconocida} en esta habitación.`,
          );
        }
        const lista = leerIntervenciones();
        const nueva: Intervencion = {
          id: `int-mock-${crypto.randomUUID()}`,
          estancia_id: estancia.id,
          rol: leerRol() === "mantenimiento" ? "mantenimiento" : "limpieza",
          fase: "entrada",
          zonas: todas.filter((zonaId) => pedidas.includes(zonaId)),
          zonas_capturadas: [],
          iniciada_en: new Date().toISOString(),
          cerrada_en: null,
        };
        guardarIntervenciones([...lista, nueva]);
        return structuredClone(nueva);
      }),

    capturarEntrada: (intervencionId, zonaId, cuerpo) =>
      responder(() => {
        const actualizada = cambiarIntervencion(
          intervencionId,
          (intervencion) => capturarZona(intervencion, zonaId),
        );
        cambiarTrabajo(intervencionId, (trabajo) => {
          (trabajo.entrada ??= {})[zonaId] = structuredClone(
            cuerpo.detecciones,
          );
        });
        return actualizada;
      }),

    // Fija la fase y devuelve el checklist fijo con todo pendiente.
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
        return checklistMock(intervencion);
      }),

    // SPEC-011: apunta la zona y devuelve el checklist fijo que toca.
    capturarSalida: (intervencionId, zonaId) =>
      responder((): Checklist => {
        const intervencion = cambiarIntervencion(
          intervencionId,
          (i) => capturarZona(i, zonaId),
          "salida",
        );
        anotarSalida(intervencionId, zonaId);
        return checklistMock(intervencion);
      }),

    // SPEC-012: recuerda la zona de paso y devuelve el checklist.
    marcarPaso: (intervencionId, pasoId, cuerpo) =>
      responder((): Checklist => {
        const intervencion = cambiarIntervencion(
          intervencionId,
          (i) => {
            if (!habitacionDe(i).pasos.some((paso) => paso.id === pasoId)) {
              throw new FalloApi(
                404,
                `No existe la zona de paso ${pasoId} en esta habitación.`,
              );
            }
          },
          "salida",
        );
        cambiarTrabajo(intervencionId, (trabajo) => {
          trabajo.pasos[pasoId] = structuredClone(cuerpo);
        });
        return checklistMock(intervencion);
      }),

    // SPEC-012: recuerda la confirmación y devuelve el checklist.
    confirmar: (intervencionId, cuerpo) =>
      responder((): Checklist => {
        const intervencion = cambiarIntervencion(
          intervencionId,
          (i) => {
            const enChecklist = checklistMock(i).items.some(
              (item) => item.objeto_id === cuerpo.objeto_id,
            );
            if (!enChecklist) {
              throw new FalloApi(
                404,
                `El objeto ${cuerpo.objeto_id} no está en el checklist de esta intervención.`,
              );
            }
            const zonaId =
              cuerpo.tipo === "justificado" ? cuerpo.nueva_zona_id : null;
            if (
              zonaId !== null &&
              !habitacionDe(i).zonas.some((zona) => zona.id === zonaId)
            ) {
              throw new FalloApi(
                404,
                `No existe la zona ${zonaId} en esta habitación.`,
              );
            }
          },
          "salida",
        );
        cambiarTrabajo(intervencionId, (trabajo) => {
          trabajo.confirmaciones[cuerpo.objeto_id] = structuredClone(cuerpo);
        });
        return checklistMock(intervencion);
      }),
    checklist: (intervencionId) =>
      responder((): Checklist => {
        const intervencion = leerIntervenciones().find(
          (i) => i.id === intervencionId,
        );
        if (!intervencion) {
          throw new FalloApi(
            404,
            `No existe la intervención ${intervencionId}.`,
          );
        }
        if (intervencion.fase === "entrada") {
          throw new FalloApi(
            409,
            "Aún no hay checklist: termina la captura de entrada y fija la referencia.",
          );
        }
        return checklistMock(intervencion);
      }),

    // SPEC-012: como la API, 409 con los bloqueos si no se puede cerrar. Si se
    // puede, cierra y devuelve un aviso fijo: el de verdad lo compone la API.
    // El de mantenimiento cuenta lo sustituido y lo no disponible (SPEC-022).
    cerrar: (intervencionId, cuerpo) =>
      responder((): RespuestaCerrar => {
        let items: ItemChecklist[] = [];
        const intervencion = cambiarIntervencion(
          intervencionId,
          (i) => {
            const estado = checklistMock(i, cuerpo.motivos);
            items = estado.items;
            if (!estado.puede_cerrar) {
              throw new FalloApi(
                409,
                estado.requiere_motivo.length
                  ? `${NO_SE_PUEDE_CERRAR} Hay objetos importantes sin resolver: confírmalos o escribe por qué no están.`
                  : NO_SE_PUEDE_CERRAR,
                estado.bloqueos,
              );
            }
            i.fase = "cerrada";
            i.cerrada_en = new Date().toISOString();
          },
          "salida",
        );
        return {
          intervencion,
          aviso: {
            ...structuredClone(AVISO_CIERRE_MOCK),
            id: `av-${intervencion.id}`,
            estancia_id: intervencion.estancia_id,
            fecha: intervencion.cerrada_en ?? new Date().toISOString(),
            ...(intervencion.rol === "mantenimiento" && {
              texto: avisoMantenimiento(items, habitacionDe(intervencion)),
            }),
          },
        };
      }),

    // Sin `desde`, todos; con `desde`, solo los posteriores.
    avisos: (estanciaId, desde) =>
      responder(() => {
        buscarEstancia(estanciaId);
        const limite = desde ? Date.parse(desde) : -Infinity;
        return avisosMock()
          .filter((aviso) => aviso.estancia_id === estanciaId)
          .filter((aviso) => Date.parse(aviso.fecha) > limite)
          .sort((a, b) => Date.parse(a.fecha) - Date.parse(b.fecha));
      }),

    perfil: (estanciaId) =>
      responder(() =>
        structuredClone(perfilDe(buscarEstancia(estanciaId)) ?? PERFIL_VACIO),
      ),
    guardarPerfil: (estanciaId, perfil) =>
      responder(() => {
        buscarEstancia(estanciaId);
        guardarPerfilMock(estanciaId, perfil);
        return structuredClone(perfil);
      }),
    deshacerAviso: (avisoId) =>
      responder(() => {
        const aviso = avisosMock().find((a) => a.id === avisoId);
        if (!aviso) {
          throw new FalloApi(
            404,
            "No encuentro ese aviso. Vuelve al inicio para ver los avisos al día.",
          );
        }
        if (!aviso.se_puede_deshacer) {
          throw new FalloApi(
            409,
            "Este aviso ya está deshecho o no se puede deshacer.",
          );
        }
        // Después de los fijos, aunque el reloj del móvil vaya por detrás.
        const ultimo = Math.max(...AVISOS_MOCK.map((a) => Date.parse(a.fecha)));
        const fecha = new Date(Math.max(Date.now(), ultimo + 60_000));
        guardarDeshechos({
          ...leerDeshechos(),
          [avisoId]: fecha.toISOString(),
        });
        return avisosMock().filter(
          (a) => a.id === avisoId || a.id === `${avisoId}-deshecho`,
        );
      }),
    checkout: noEstaEnElMock("checkout"),
    cargarPerfil: noEstaEnElMock("cargarPerfil"),

    crearEstancia: (cuerpo) => responder(() => crearEstanciaMock(cuerpo)),
    estancias: () =>
      responder(() => {
        exigirRecepcion();
        return todasLasEstancias()
          .sort((a, b) => b.desde.localeCompare(a.desde))
          .map(resumenMock);
      }),
  };
}
