// La estancia vinculada, para las pantallas del huésped (SPEC-013).
//
// Se guarda en el dispositivo (api/sesion.ts). Aquí está lo que usan las
// pantallas: leerla como hook, decidir adónde mandar al huésped y desvincular
// dejando un mensaje para la pantalla de vincular.

import { useSyncExternalStore } from "react";

import {
  desvincular,
  guardarEstanciaVinculada,
  leerEstanciaVinculada,
  suscribir,
} from "../api/sesion";
import type { Estancia } from "../contrato/tipos";
import { olvidarHuesped } from "../huesped/memoria";

export { guardarEstanciaVinculada, leerEstanciaVinculada };

export const RUTA_VINCULAR = "/huesped/vincular";
export const RUTA_PRIVACIDAD = "/huesped/privacidad";
export const RUTA_INICIO_HUESPED = "/huesped";
export const RUTA_CHECKOUT = "/huesped/checkout";

/** La estancia vinculada. La pantalla se repinta cuando cambia. */
export function useEstanciaVinculada(): Estancia | null {
  return useSyncExternalStore(suscribir, leerEstanciaVinculada);
}

/** Si el huésped ha aceptado qué se guarda. */
export function haAceptado(estancia: Estancia | null): boolean {
  return estancia?.consentimiento?.aceptado === true;
}

/**
 * Adónde hay que mandar al huésped que intenta entrar en `ruta`, o null si
 * puede quedarse.
 *
 * - Sin estancia vinculada, puede estar en vincular o en el resultado de
 *   check-out. Checkout comprueba por sí mismo que haya un resultado.
 * - Vinculado sin haber aceptado, solo puede estar en privacidad.
 * - Vinculado y con el consentimiento dado, vincular ya no se le pide.
 */
export function destinoHuesped(
  ruta: string,
  estancia: Estancia | null,
): string | null {
  const actual = ruta.replace(/\/+$/, "") || "/";
  if (!estancia) {
    return actual === RUTA_VINCULAR || actual === RUTA_CHECKOUT
      ? null
      : RUTA_VINCULAR;
  }
  if (!haAceptado(estancia)) {
    return actual === RUTA_PRIVACIDAD ? null : RUTA_PRIVACIDAD;
  }
  return actual === RUTA_VINCULAR && estancia.estado !== "reservada"
    ? RUTA_INICIO_HUESPED
    : null;
}

/** El código tal como se manda a la API: sin espacios, que llegan al pegarlo. */
export function limpiarCodigo(texto: string): string {
  return texto.replace(/\s+/g, "");
}

// --- Mensaje al desvincular ---
//
// Al desvincular, la guardia de rutas lleva a vincular. Esa pantalla enseña y
// anuncia por qué se ha llegado ahí («Tus datos se han borrado»).

let mensajePendiente: string | null = null;

export function olvidarEstanciaVinculada(): void {
  olvidarHuesped();
  desvincular();
}

/**
 * Desvincula el móvil y deja `mensaje` para que lo diga la pantalla de vincular.
 *
 * Antes olvida lo que el inicio guarda del huésped en el móvil (SPEC-014): la
 * marca del último aviso oído y el último estado conocido.
 */
export function desvincularConMensaje(mensaje: string): void {
  mensajePendiente = mensaje;
  olvidarEstanciaVinculada();
}

/** El mensaje que dejó el último desvincular, sin borrarlo. */
export function verMensajePendiente(): string | null {
  return mensajePendiente;
}

/** Borra el mensaje una vez dicho. */
export function olvidarMensajePendiente(): void {
  mensajePendiente = null;
}
