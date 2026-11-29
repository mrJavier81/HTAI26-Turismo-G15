// Lógica pura del checklist de la captura de salida (SPEC-011). La reutiliza
// el cierre (SPEC-012).
//
// El checklist viene siempre del servidor: aquí no se compara nada. Solo se
// ordena para enseñarlo, se cuenta el progreso y se decide qué anunciar.

import type { ItemChecklist, Zona } from "../contrato/tipos";
import { capitalizar, fraseFaltan } from "./captura";
import { NOMBRE_CLASE } from "./clases";

export type EstadoItem = ItemChecklist["estado"];

/** Cada estado con su icono y su palabra: nunca solo color (WCAG 1.4.1). */
export const ESTADO_ITEM: Record<
  EstadoItem,
  { icono: string; palabra: string }
> = {
  pendiente: { icono: "⏳", palabra: "Pendiente" },
  ok: { icono: "✅", palabra: "En su sitio" },
  movido: { icono: "↔️", palabra: "Movido" },
  falta: { icono: "❌", palabra: "Falta" },
  hecho: { icono: "👍", palabra: "Confirmado a mano" },
  justificado: { icono: "📝", palabra: "Justificado" },
};

/** Ya no hay nada que hacer con el objeto: es lo que cuenta el progreso. */
export function resuelto(item: ItemChecklist): boolean {
  return (
    item.estado === "ok" ||
    item.estado === "hecho" ||
    item.estado === "justificado"
  );
}

/** Movido o sin ver: lleva instrucción y la miniatura de entrada como guía. */
export function hayQueRecolocar(item: ItemChecklist): boolean {
  return item.estado === "movido" || item.estado === "falta";
}

// --- Orden ---

export interface GrupoChecklist {
  /** null: ítems cuya zona esperada no es de la habitación. */
  zona: Zona | null;
  items: ItemChecklist[];
}

/** Los imprescindibles, primero; el resto conserva el orden del servidor. */
function imprescindiblesPrimero(items: ItemChecklist[]): ItemChecklist[] {
  return [
    ...items.filter((item) => item.nivel === "imprescindible"),
    ...items.filter((item) => item.nivel !== "imprescindible"),
  ];
}

/**
 * Los ítems agrupados por la zona en la que deben estar, en el orden de la
 * habitación. Dentro de cada zona, los imprescindibles van primero.
 */
export function agruparChecklist(
  items: ItemChecklist[],
  zonas: Zona[],
): GrupoChecklist[] {
  const ordenados = imprescindiblesPrimero(items);
  const conocidas = new Set(zonas.map((zona) => zona.id));

  const grupos: GrupoChecklist[] = zonas
    .map((zona) => ({
      zona,
      items: ordenados.filter((item) => item.esperado.zona_id === zona.id),
    }))
    .filter((grupo) => grupo.items.length > 0);

  const sinZona = ordenados.filter(
    (item) => !conocidas.has(item.esperado.zona_id),
  );
  if (sinZona.length > 0) grupos.push({ zona: null, items: sinZona });
  return grupos;
}

// --- Progreso ---

/** «4 de 6 en su sitio». */
export function fraseProgreso(items: ItemChecklist[]): string {
  return `${items.filter(resuelto).length} de ${items.length} en su sitio`;
}

/**
 * Las zonas con algún ítem pendiente, en el orden de la habitación: las que
 * falta fotografiar para completar el checklist. Una zona sin objetos que
 * seguir no cuenta, aunque no se haya capturado.
 */
export function zonasPendientes(items: ItemChecklist[], zonas: Zona[]): Zona[] {
  return zonas.filter((zona) =>
    items.some(
      (item) =>
        item.estado === "pendiente" && item.esperado.zona_id === zona.id,
    ),
  );
}

/** Lo que queda antes de ir al cierre, en una frase. */
export function fraseCierre(items: ItemChecklist[], zonas: Zona[]): string {
  if (items.every(resuelto)) return "Todo está en su sitio.";
  const resto = "Lo que no puedas dejar en su sitio se resuelve en el cierre.";
  const pendientes = zonasPendientes(items, zonas);
  return pendientes.length ? `${fraseFaltan(pendientes)} ${resto}` : resto;
}

// --- Anuncios ---

/**
 * Lo que se dice de un ítem. Si hay que recolocarlo, la instrucción del
 * servidor («Mando: está en el escritorio. Va en…»); si no, su nombre y la
 * palabra de su estado: «Mando: en su sitio.».
 */
export function fraseItem(item: ItemChecklist): string {
  if (hayQueRecolocar(item) && item.instruccion) return item.instruccion;
  return `${NOMBRE_CLASE[item.clase]}: ${ESTADO_ITEM[item.estado].palabra.toLowerCase()}.`;
}

/**
 * Los ítems que han cambiado de un checklist al siguiente: los de otro estado
 * y los que siguen movidos pero con otra instrucción (están en otro sitio).
 */
export function cambios(
  antes: ItemChecklist[],
  despues: ItemChecklist[],
): ItemChecklist[] {
  const previos = new Map(antes.map((item) => [item.objeto_id, item]));
  return despues.filter((item) => {
    const previo = previos.get(item.objeto_id);
    return (
      !previo ||
      previo.estado !== item.estado ||
      previo.instruccion !== item.instruccion
    );
  });
}

/**
 * El anuncio tras capturar una zona: cada cambio, con los imprescindibles
 * primero como en la pantalla, y el progreso. «Mando: en su sitio. 4 de 6 en
 * su sitio.» Si nada cambia, también se dice: Rosa ha repetido la foto y
 * espera una respuesta.
 */
export function anuncioCaptura(
  zona: Zona,
  antes: ItemChecklist[],
  despues: ItemChecklist[],
): string {
  const cambiados = imprescindiblesPrimero(cambios(antes, despues));
  const frases = cambiados.length
    ? cambiados.map(fraseItem)
    : [`${capitalizar(zona.nombre)}: sin cambios.`];
  return `${frases.join(" ")} ${fraseProgreso(despues)}.`;
}

/** El texto alternativo de la miniatura: «Foto de entrada de la mesilla derecha». */
export function altMiniatura(zona: Zona): string {
  const deLaZona =
    zona.articulo === "el" ? `del ${zona.nombre}` : `de la ${zona.nombre}`;
  return `Foto de entrada ${deLaZona}`;
}
