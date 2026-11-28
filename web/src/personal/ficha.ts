// La lógica de la ficha de la habitación (SPEC-009), sin pantalla.

import type {
  Ficha,
  Habitacion,
  Intervencion,
  ObjetoEstancia,
  Zona,
} from "../contrato/tipos";

export interface GrupoZona {
  /** null: objetos sin sitio fijo, o con una zona que la habitación no tiene. */
  zona: Zona | null;
  noTocar: boolean;
  objetos: ObjetoEstancia[];
}

/**
 * Un objeto personal tal como le llega a mantenimiento: solo con `id`,
 * `origen`, `zona_id` y `situacion` (contrato, §7). Sin clase ni nivel.
 */
export function esReservado(objeto: ObjetoEstancia): boolean {
  return !objeto.clase;
}

/** Imprescindibles primero, luego importantes y, al final, los reservados. */
function orden(objeto: ObjetoEstancia): number {
  if (esReservado(objeto)) return 2;
  return objeto.nivel === "imprescindible" ? 0 : 1;
}

/**
 * Los objetos de la ficha agrupados por zona, en el orden de la habitación.
 *
 * - Los secundarios no salen.
 * - Dentro de cada zona, los imprescindibles van primero.
 * - Sale cada zona con objetos y cada zona marcada como «no tocar», aunque esté vacía.
 * - Al final, un grupo con lo que no tiene una zona de la habitación.
 */
export function agruparPorZona(ficha: Ficha, zonas: Zona[]): GrupoZona[] {
  const visibles = ficha.objetos
    .filter((objeto) => objeto.nivel !== "secundario")
    .sort((a, b) => orden(a) - orden(b));
  const noTocar = new Set(ficha.no_tocar);
  const conocidas = new Set(zonas.map((zona) => zona.id));

  const grupos: GrupoZona[] = zonas
    .map((zona) => ({
      zona,
      noTocar: noTocar.has(zona.id),
      objetos: visibles.filter((objeto) => objeto.zona_id === zona.id),
    }))
    .filter((grupo) => grupo.noTocar || grupo.objetos.length > 0);

  const sinSitio = visibles.filter(
    (objeto) => objeto.zona_id === null || !conocidas.has(objeto.zona_id),
  );
  if (sinSitio.length > 0) {
    grupos.push({ zona: null, noTocar: false, objetos: sinSitio });
  }
  return grupos;
}

/**
 * Cuántos imprescindibles cuenta la insignia que no salen en la lista.
 *
 * Antes de la primera captura de entrada, la API no manda los objetos
 * personales: aparecen cuando la captura los ve. Los reservados cuentan como
 * localizados, porque mantenimiento no puede saber su nivel.
 */
export function imprescindiblesSinLocalizar(ficha: Ficha): number {
  const localizados = ficha.objetos.filter(
    (objeto) => esReservado(objeto) || objeto.nivel === "imprescindible",
  ).length;
  return Math.max(0, ficha.insignias.imprescindibles - localizados);
}

/**
 * Lo que la ficha manda en el estado de la ruta al ir a la intervención, con
 * «Empezar» o con «Continuar». La captura de entrada (SPEC-010) y la de salida
 * (SPEC-011) sacan de aquí los nombres de las zonas y el número de la
 * habitación, que la intervención no trae. Si se llega sin pasar por la ficha
 * (enlace directo, otra pestaña), no hay estado: cada pantalla decide qué hacer.
 */
export interface EstadoIntervencion {
  habitacion: Habitacion;
}

/** Adónde lleva «Continuar»: a la captura de la fase en la que está. */
export function rutaIntervencion(intervencion: Intervencion): string | null {
  const id = encodeURIComponent(intervencion.id);
  switch (intervencion.fase) {
    case "entrada":
      return `/personal/intervencion/${id}/entrada`;
    case "salida":
      return `/personal/intervencion/${id}/salida`;
    case "cerrada":
      return null;
  }
}

/**
 * Lo que se anuncia cuando la ficha termina de cargar (WCAG 4.1.3). Se llega
 * a la ficha sin un toque cuando el lector QR lee la puerta, y VoiceOver no
 * siempre lee el título enfocado; así sabe dónde está. Dice lo mismo que el
 * resumen que se ve arriba de la ficha.
 */
export function anuncioFicha(habitacion: Habitacion, ficha: Ficha): string {
  if (ficha.estancia_id === null) {
    return `${habitacion.nombre}. Esta habitación no tiene Mi Sitio.`;
  }
  const { insignias } = ficha;
  const partes = [
    contar(insignias.imprescindibles, "imprescindible", "imprescindibles"),
    contar(insignias.pasos_despejados, "zona de paso", "zonas de paso"),
  ];
  if (insignias.avisar_antes) partes.push("avisar antes de entrar");
  const abierta = ficha.intervencion_abierta;
  const intervencion =
    abierta && abierta.fase !== "cerrada"
      ? ` Hay una intervención abierta, en la captura de ${abierta.fase}.`
      : "";
  return `Ficha de la ${habitacion.nombre.toLowerCase()}: ${partes.join(", ")}.${intervencion}`;
}

/**
 * Lo que se espera entre leer una etiqueta y abrir la ficha. En ese tiempo el
 * lector dice y escribe «Etiqueta leída. Habitación 214.». Al abrir la ficha,
 * el foco va al título y VoiceOver corta lo que estaba diciendo: la frase
 * tiene que caber, con margen, antes de cambiar de pantalla. Con 2,5 s y una
 * frase más larga se cortaba a veces en el iPhone.
 */
export const ESPERA_TRAS_LEER_MS = 3000;

/**
 * Cómo dice el lector la etiqueta leída. Corta a propósito: cualquier etiqueta
 * lleva a la ficha de su habitación, así que basta con el número.
 */
export function describirLectura(habitacion: string): string {
  return `Habitación ${habitacion}`;
}

/** «mesilla derecha» → «Mesilla derecha», para títulos y listas. */
export function conMayuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** «1 imprescindible», «2 imprescindibles». */
export function contar(
  cantidad: number,
  singular: string,
  plural: string,
): string {
  return `${cantidad} ${cantidad === 1 ? singular : plural}`;
}
