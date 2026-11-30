// La lógica de «¿Qué hay aquí?» y «¿Dónde está…?» (SPEC-017), sin pantalla.
//
// Las frases para el huésped llegan del servidor en `Estado.frases_objeto` y
// `Estado.frases_zona`: aquí solo se agrupan y se eligen.

import type {
  Estado,
  Habitacion,
  ObjetoEstancia,
  Zona,
} from "../contrato/tipos";
import { parsearRutaEtiqueta, type EtiquetaQR } from "../qr/parsearEtiqueta";

const NOMBRE_AREA: Record<Zona["area"], string> = {
  dormitorio: "Dormitorio",
  bano: "Baño",
};

export interface GrupoZona {
  zona: Zona;
  /** El nombre para el encabezado: «Mesilla derecha». */
  titulo: string;
  objetos: ObjetoEstancia[];
}

export interface GrupoArea {
  area: Zona["area"];
  titulo: string;
  zonas: GrupoZona[];
}

function conMayuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/**
 * Áreas, dentro sus zonas y dentro sus objetos, en el orden de la habitación.
 * Cada objeto va en la zona de su referencia (`zona_id`); los que no tienen
 * zona se devuelven aparte.
 */
export function agrupar(
  habitacion: Habitacion,
  objetos: ObjetoEstancia[],
): { areas: GrupoArea[]; sinZona: ObjetoEstancia[] } {
  const areas: GrupoArea[] = [];
  for (const zona of habitacion.zonas) {
    let area = areas.find((grupo) => grupo.area === zona.area);
    if (!area) {
      area = { area: zona.area, titulo: NOMBRE_AREA[zona.area], zonas: [] };
      areas.push(area);
    }
    area.zonas.push({
      zona,
      titulo: conMayuscula(zona.nombre),
      objetos: objetos.filter((objeto) => objeto.zona_id === zona.id),
    });
  }
  const conZona = new Set(habitacion.zonas.map((zona) => zona.id));
  const sinZona = objetos.filter(
    (objeto) => objeto.zona_id === null || !conZona.has(objeto.zona_id),
  );
  return { areas, sinZona };
}

/** La frase de un objeto. Si el servidor no la manda, su ubicación. */
export function fraseObjeto(estado: Estado, objeto: ObjetoEstancia): string {
  return estado.frases_objeto[objeto.id] ?? objeto.texto ?? "";
}

/**
 * La frase al leer una etiqueta de otra habitación.
 *
 * Como la de la puerta de otra habitación de SPEC-014, la compone la web con
 * los dos números: así no se pide nada de la otra habitación y no se revela
 * nada de ella (criterio 7).
 */
export function fraseOtraHabitacion(leida: string, suya: string): string {
  return `Esta etiqueta es de la habitación ${leida}. Tu habitación es la ${suya}.`;
}

/** Mensajes de la interfaz para etiquetas de su habitación sin objetos. */
export const FRASE_PASO =
  "Esta etiqueta es de una zona de paso: ahí no se anotan objetos.";
export const FRASE_ZONA_DESCONOCIDA =
  "Esta etiqueta no es de ninguna zona de tu habitación. Prueba con otra.";

/**
 * Lo que se dice al leer una etiqueta en «¿Qué hay aquí?»: de una zona, lo
 * que hay; de su puerta, el resumen; de otra habitación, solo eso.
 */
export function fraseAlLeer(etiqueta: EtiquetaQR, estado: Estado): string {
  if (etiqueta.habitacion !== estado.habitacion_id) {
    return fraseOtraHabitacion(etiqueta.habitacion, estado.habitacion_id);
  }
  if (etiqueta.tipo === "puerta") return estado.resumen_voz;
  if (etiqueta.tipo === "paso") return FRASE_PASO;
  return estado.frases_zona[etiqueta.id] ?? FRASE_ZONA_DESCONOCIDA;
}

/**
 * La etiqueta con la que se ha llegado desde la cámara del sistema
 * (`/huesped/objetos?etiqueta=/q/214/zona/mesilla-derecha`), o `null`.
 */
export function etiquetaDeBusqueda(busqueda: string): EtiquetaQR | null {
  const ruta = new URLSearchParams(busqueda).get("etiqueta");
  return ruta ? parsearRutaEtiqueta(ruta) : null;
}

/** Lo que hay que poner en la dirección para llegar con una etiqueta leída. */
export function rutaObjetosCon(rutaEtiqueta: string): string {
  return `/huesped/objetos?${new URLSearchParams({ etiqueta: rutaEtiqueta }).toString()}`;
}
