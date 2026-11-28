// Lo que el móvil recuerda de cada captura (SPEC-010): una miniatura de la foto
// y lo que se vio en ella. Se queda en el dispositivo, en IndexedDB: al
// servidor solo sube el JSON de las detecciones.
//
// La captura de salida (SPEC-011) usa la miniatura de entrada como guía para
// encuadrar, y las zonas de paso (SPEC-012, SPEC-021) guardan aquí las suyas.
// Al cerrar la intervención, se borra todo con `borrarCapturas`.
//
// Si el navegador no deja usar IndexedDB (modo privado, almacenamiento
// bloqueado), se recuerda solo mientras la página está abierta.

import type { Deteccion } from "../contrato/tipos";

export type FaseCaptura = "entrada" | "salida" | "paso";

export interface CapturaLocal {
  intervencion_id: string;
  fase: FaseCaptura;
  /** La zona o la zona de paso. */
  zona_id: string;
  /** JPEG pequeño. null si no hubo foto (todo a mano) o no se pudo reducir. */
  miniatura: Blob | null;
  detecciones: Deteccion[];
  guardada_en: string;
}

const BASE = "mi-sitio";
const ALMACEN = "capturas";
const VERSION = 1;

type Clave = [string, FaseCaptura, string];

function clave(
  c: Pick<CapturaLocal, "intervencion_id" | "fase" | "zona_id">,
): Clave {
  return [c.intervencion_id, c.fase, c.zona_id];
}

// --- Respaldo en memoria ---

const enMemoria = new Map<string, CapturaLocal>();
const claveTexto = (k: Clave) => k.join("\u0000");

// --- IndexedDB ---

let base: Promise<IDBDatabase | null> | null = null;

function abrir(): Promise<IDBDatabase | null> {
  base ??= new Promise((resolver) => {
    try {
      if (typeof indexedDB === "undefined") {
        resolver(null);
        return;
      }
      const peticion = indexedDB.open(BASE, VERSION);
      peticion.onupgradeneeded = () => {
        const db = peticion.result;
        if (!db.objectStoreNames.contains(ALMACEN)) {
          const almacen = db.createObjectStore(ALMACEN, {
            keyPath: ["intervencion_id", "fase", "zona_id"],
          });
          almacen.createIndex("intervencion", "intervencion_id");
        }
      };
      peticion.onsuccess = () => resolver(peticion.result);
      peticion.onerror = () => resolver(null);
      peticion.onblocked = () => resolver(null);
    } catch {
      resolver(null);
    }
  });
  return base;
}

function esperar<T>(peticion: IDBRequest<T>): Promise<T> {
  return new Promise((resolver, rechazar) => {
    peticion.onsuccess = () => resolver(peticion.result);
    peticion.onerror = () => rechazar(peticion.error);
  });
}

async function conAlmacen<T>(
  modo: IDBTransactionMode,
  conIdb: (almacen: IDBObjectStore) => Promise<T>,
  sinIdb: () => T,
): Promise<T> {
  const db = await abrir();
  if (!db) return sinIdb();
  try {
    return await conIdb(db.transaction(ALMACEN, modo).objectStore(ALMACEN));
  } catch {
    return sinIdb();
  }
}

// --- Lo que usan las pantallas ---

/** Guarda la captura de una zona. Si ya había una, la sustituye. */
export async function guardarCaptura(captura: CapturaLocal): Promise<void> {
  enMemoria.set(claveTexto(clave(captura)), captura);
  await conAlmacen(
    "readwrite",
    async (almacen) => {
      await esperar(almacen.put(captura));
    },
    () => undefined,
  );
}

/** La captura de una zona, o null si este móvil no la tiene. */
export async function leerCaptura(
  intervencionId: string,
  fase: FaseCaptura,
  zonaId: string,
): Promise<CapturaLocal | null> {
  const k: Clave = [intervencionId, fase, zonaId];
  return conAlmacen(
    "readonly",
    async (almacen) =>
      ((await esperar(almacen.get(k))) as CapturaLocal | undefined) ??
      enMemoria.get(claveTexto(k)) ??
      null,
    () => enMemoria.get(claveTexto(k)) ?? null,
  );
}

/** Todas las capturas de una intervención; si se da `fase`, solo las de esa fase. */
export async function leerCapturas(
  intervencionId: string,
  fase?: FaseCaptura,
): Promise<CapturaLocal[]> {
  const deMemoria = () =>
    [...enMemoria.values()].filter((c) => c.intervencion_id === intervencionId);
  const todas = await conAlmacen(
    "readonly",
    async (almacen) =>
      (await esperar(
        almacen.index("intervencion").getAll(intervencionId),
      )) as CapturaLocal[],
    deMemoria,
  );
  return fase ? todas.filter((c) => c.fase === fase) : todas;
}

/** Borra todo lo que el móvil guarda de una intervención. */
export async function borrarCapturas(intervencionId: string): Promise<void> {
  for (const [k, c] of enMemoria) {
    if (c.intervencion_id === intervencionId) enMemoria.delete(k);
  }
  await conAlmacen(
    "readwrite",
    async (almacen) => {
      const claves = await esperar(
        almacen.index("intervencion").getAllKeys(intervencionId),
      );
      await Promise.all(claves.map((k) => esperar(almacen.delete(k))));
    },
    () => undefined,
  );
}

// --- Miniatura ---

/**
 * Reduce la foto a un JPEG de `lado` píxeles como mucho en su lado mayor. Se
 * abre con <img>, que respeta la orientación EXIF. Si no se puede, null: la
 * captura sigue sin miniatura.
 */
export async function crearMiniatura(
  foto: Blob,
  lado = 320,
): Promise<Blob | null> {
  const url = URL.createObjectURL(foto);
  try {
    const imagen = new Image();
    imagen.src = url;
    await imagen.decode();
    const escala = Math.min(
      1,
      lado / Math.max(imagen.naturalWidth, imagen.naturalHeight),
    );
    const lienzo = document.createElement("canvas");
    lienzo.width = Math.max(1, Math.round(imagen.naturalWidth * escala));
    lienzo.height = Math.max(1, Math.round(imagen.naturalHeight * escala));
    const contexto = lienzo.getContext("2d");
    if (!contexto) return null;
    contexto.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
    return await new Promise((resolver) =>
      lienzo.toBlob((blob) => resolver(blob), "image/jpeg", 0.7),
    );
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// --- De qué habitación es cada intervención ---
//
// La ruta solo trae el id de la intervención. La ficha (SPEC-009) manda la
// habitación al navegar, y aquí se recuerda para que una recarga no la pierda.

const PREFIJO_HABITACION = "mi-sitio:habitacion-de:";
const habitacionEnMemoria = new Map<string, string>();

export function recordarHabitacion(
  intervencionId: string,
  habitacionId: string,
): void {
  habitacionEnMemoria.set(intervencionId, habitacionId);
  try {
    localStorage.setItem(PREFIJO_HABITACION + intervencionId, habitacionId);
  } catch {
    // Queda en memoria mientras la página está abierta.
  }
}

export function leerHabitacionDe(intervencionId: string): string | null {
  try {
    const valor = localStorage.getItem(PREFIJO_HABITACION + intervencionId);
    if (valor) return valor;
  } catch {
    // Sin localStorage, solo lo de memoria.
  }
  return habitacionEnMemoria.get(intervencionId) ?? null;
}
