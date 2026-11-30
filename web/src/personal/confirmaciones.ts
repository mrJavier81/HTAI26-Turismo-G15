// Lógica pura de las confirmaciones y el cierre (SPEC-012).
//
// Qué bloquea el cierre lo decide el servidor y lo dice con sus frases
// (`bloqueos`). Aquí solo está lo que la pantalla necesita para preguntar y
// para contar lo que pasa: los motivos de un cambio justificado, los de un
// importante que se queda sin resolver y qué se anuncia tras cada toque.

import type {
  Aviso,
  Checklist,
  CuerpoCerrar,
  Intervencion,
  ItemChecklist,
  Motivo,
  PasoChecklist,
  Zona,
} from "../contrato/tipos";
import {
  ARTICULO_OBJETO,
  capitalizar,
  enumerar,
  NOMBRE_OBJETO,
} from "./captura";
import { ESTADO_ITEM, fraseProgreso } from "./checklist";
import { NOMBRE_CLASE } from "./clases";

/** Lo que dicen las tres pantallas de una intervención que ya se cerró (criterio 9). */
export const INTERVENCION_CERRADA =
  "Esta intervención ya está cerrada. Para volver a revisar la habitación, abre una nueva desde la ficha.";

// --- Cambio justificado ---

/** Si el motivo lleva una zona nueva: nunca, si se quiere o siempre. */
export type PideZona = "no" | "opcional" | "si";

export interface DatosMotivo {
  motivo: Motivo;
  texto: string;
  /** Ayuda visual: siempre va con el texto al lado. */
  icono: string;
  zona: PideZona;
}

const DATOS_MOTIVO: Record<Motivo, Omit<DatosMotivo, "motivo">> = {
  retirado_para_lavar: {
    texto: "Retirado para lavar",
    icono: "🧺",
    zona: "no",
  },
  colgado_guardado: {
    texto: "Colgado o guardado",
    icono: "🧥",
    zona: "opcional",
  },
  apartado_del_paso: { texto: "Apartado del paso", icono: "↪️", zona: "si" },
  en_reparacion: { texto: "En reparación", icono: "🔧", zona: "no" },
  sustituido: { texto: "Sustituido", icono: "🔄", zona: "no" },
};

/** Los cinco motivos, en el orden de la spec. */
export const MOTIVOS: readonly DatosMotivo[] = (
  Object.keys(DATOS_MOTIVO) as Motivo[]
).map((motivo) => ({ motivo, ...DATOS_MOTIVO[motivo] }));

/** Las zonas a las que se puede haber llevado el objeto: todas menos la suya. */
export function zonasNuevas(item: ItemChecklist, zonas: Zona[]): Zona[] {
  return zonas.filter((zona) => zona.id !== item.esperado.zona_id);
}

/** La zona nueva de un ítem justificado, si la tiene. */
export function zonaNueva(item: ItemChecklist, zonas: Zona[]): Zona | null {
  if (item.estado !== "justificado" || !item.nueva_zona_id) return null;
  return zonas.find((zona) => zona.id === item.nueva_zona_id) ?? null;
}

// --- Estados ---

/**
 * La palabra del estado, con su motivo: «Justificado: retirado para lavar».
 *
 * En una intervención de mantenimiento, `en_reparacion` se llama como su
 * botón: «Justificado: no disponible» (SPEC-022).
 */
export function palabraEstado(
  item: ItemChecklist,
  rol: Intervencion["rol"] = "limpieza",
): string {
  const palabra = ESTADO_ITEM[item.estado].palabra;
  if (item.estado !== "justificado" || !item.motivo) return palabra;
  const motivo =
    rol === "mantenimiento" && item.motivo === "en_reparacion"
      ? "no disponible"
      : DATOS_MOTIVO[item.motivo].texto.toLowerCase();
  return `${palabra}: ${motivo}`;
}

/** Cada estado de una zona de paso, con icono y palabra: nunca solo color. */
export const ESTADO_PASO: Record<
  PasoChecklist["estado"],
  { icono: string; palabra: string }
> = {
  pendiente: { icono: "⏳", palabra: "Pendiente" },
  despejado: { icono: "✅", palabra: "Despejado" },
  obstaculo: { icono: "⚠️", palabra: "Con obstáculo" },
};

/** «Despejado», o «Con obstáculo: maleta y silla» si se sabe cuál. */
export function palabraPaso(paso: PasoChecklist): string {
  const palabra = ESTADO_PASO[paso.estado].palabra;
  if (paso.estado !== "obstaculo" || !paso.obstaculos.length) return palabra;
  return `${palabra}: ${enumerar(paso.obstaculos)}`;
}

/** Una zona de paso que aún no está despejada: lleva su botón. */
export function pasoSinDespejar(paso: PasoChecklist): boolean {
  return paso.estado !== "despejado";
}

// --- Importantes que se quedan sin resolver ---

/**
 * La lista corta de la spec. Va sin texto libre: se manda la etiqueta.
 *
 * El servidor reconoce las dos primeras por su texto (SPEC-028): si cambian
 * aquí, cambian también en `ETIQUETAS_NO_ENCONTRADO` de
 * `api/app/dominio/textos.py`. Una prueba de la API lo comprueba.
 */
export const MOTIVOS_PENDIENTE: readonly string[] = [
  "No lo encuentro",
  "El huésped se lo ha llevado",
  "Otro",
];

/** Los importantes sin resolver: para cerrar, cada uno necesita un motivo. */
export function pidenMotivo(checklist: Checklist): ItemChecklist[] {
  return checklist.items.filter((item) =>
    checklist.requiere_motivo.includes(item.objeto_id),
  );
}

/** De los que piden motivo, los que aún no lo tienen. */
export function sinMotivo(
  checklist: Checklist,
  elegidos: Record<string, string>,
): ItemChecklist[] {
  return pidenMotivo(checklist).filter((item) => !elegidos[item.objeto_id]);
}

/**
 * El cuerpo de `POST …/cerrar`: solo los motivos de lo que sigue sin
 * resolver. Si un objeto se resolvió después de elegir motivo, no se manda.
 */
export function cuerpoCerrar(
  checklist: Checklist,
  elegidos: Record<string, string>,
): CuerpoCerrar {
  const motivos: Record<string, string> = {};
  for (const item of pidenMotivo(checklist)) {
    const motivo = elegidos[item.objeto_id];
    if (motivo) motivos[item.objeto_id] = motivo;
  }
  return { motivos };
}

/** «el mando», «la botella». */
function conArticulo(item: ItemChecklist): string {
  return `${ARTICULO_OBJETO[item.clase]} ${NOMBRE_OBJETO[item.clase]}`;
}

/** La pregunta de cada importante: «Mando: ¿por qué se queda sin resolver?». */
export function preguntaMotivo(item: ItemChecklist): string {
  return `${NOMBRE_CLASE[item.clase]}: ¿por qué se queda sin resolver?`;
}

/** El error de un importante sin motivo: qué falta y cómo arreglarlo. */
export function errorSinMotivo(item: ItemChecklist): string {
  return `Elige por qué ${conArticulo(item)} se queda sin resolver, o resuélvelo arriba con «Hecho» o «Cambio justificado».`;
}

// --- Anuncios ---

/** «Botella: confirmado a mano. 3 de 5 en su sitio.» */
export function anuncioConfirmacion(
  item: ItemChecklist,
  items: ItemChecklist[],
  rol: Intervencion["rol"] = "limpieza",
): string {
  // Con coma: «justificado: retirado para lavar» tras el nombre sonaría a dos listas.
  const palabra = palabraEstado(item, rol).toLowerCase().replace(": ", ", ");
  return `${NOMBRE_CLASE[item.clase]}: ${palabra}. ${fraseProgreso(items)}.`;
}

/** «De la cama al baño». */
export function nombrePaso(paso: PasoChecklist): string {
  return capitalizar(paso.nombre);
}

/** «De la cama al baño: despejado.» */
export function anuncioPaso(paso: PasoChecklist): string {
  return `${nombrePaso(paso)}: ${palabraPaso(paso).toLowerCase()}.`;
}

/** La entrada de la lista de bloqueos. Las frases que la siguen son del servidor. */
export const NO_SE_PUEDE_CERRAR = "Todavía no se puede cerrar la habitación.";

/** «Todavía no se puede cerrar la habitación. Falta confirmar la botella (imprescindible).» */
export function anuncioBloqueos(bloqueos: string[]): string {
  return [NO_SE_PUEDE_CERRAR, ...bloqueos].join(" ");
}

/** Al cerrar sin haberlo elegido: «… Falta elegir un motivo: mando y vaso.» */
export function anuncioSinMotivo(items: ItemChecklist[]): string {
  const objetos = enumerar(items.map((item) => NOMBRE_OBJETO[item.clase]));
  return `${NO_SE_PUEDE_CERRAR} Falta elegir un motivo: ${objetos}.`;
}

export const AVISO_ENVIADO = "Aviso enviado al huésped";

/** El texto del aviso es el del servidor, literal. */
export function anuncioCerrada(aviso: Aviso): string {
  return `${AVISO_ENVIADO}. ${aviso.texto}`;
}
