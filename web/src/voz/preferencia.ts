// La preferencia «Voz de la app»: si la app lee en voz alta con
// speechSynthesis, además de anunciarlo al lector de pantalla.
//
// Está apagada por defecto. Desde la web no se puede saber si hay un lector
// de pantalla activo, y con VoiceOver encendido las dos voces se pisan. Por
// eso se pregunta la primera vez (<PreguntaVoz />).

import { useSyncExternalStore } from "react";

import { guardarEnDispositivo, leerDelDispositivo } from "../comun/dispositivo";

export type PreferenciaVoz = "activada" | "desactivada";

const CLAVE = "mi-sitio:voz-app";

const oyentes = new Set<() => void>();

/** `null`: todavía no se ha preguntado. */
export function leerPreferenciaVoz(): PreferenciaVoz | null {
  const valor = leerDelDispositivo(CLAVE);
  return valor === "activada" || valor === "desactivada" ? valor : null;
}

export function guardarPreferenciaVoz(preferencia: PreferenciaVoz): void {
  guardarEnDispositivo(CLAVE, preferencia);
  oyentes.forEach((oyente) => oyente());
}

/** Sin responder a la pregunta, la voz de la app está apagada. */
export function vozActivada(): boolean {
  return leerPreferenciaVoz() === "activada";
}

function suscribir(oyente: () => void): () => void {
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
}

/** La preferencia guardada. La pantalla se repinta cuando cambia. */
export function usePreferenciaVoz(): PreferenciaVoz | null {
  return useSyncExternalStore(suscribir, leerPreferenciaVoz);
}
