// La voz de la app para el huésped (SPEC-014). La usan todas sus pantallas.
//
// `decir` lo anuncia siempre por la región aria-live, que lee el lector de
// pantalla. Si la voz de la app está activada, además lo dice en voz alta con
// speechSynthesis. Con VoiceOver o TalkBack y la voz de la app apagada, se
// oye una sola vez.

import { anunciar, type OpcionesAnuncio } from "./anunciar";
import { vozActivada } from "./preferencia";

export interface OpcionesDecir extends OpcionesAnuncio {
  velocidad?: number;
}

let ultimo: { texto: string; opciones: OpcionesDecir } | null = null;

function sintesis(): SpeechSynthesis | null {
  if (
    typeof window === "undefined" ||
    !("speechSynthesis" in window) ||
    typeof SpeechSynthesisUtterance === "undefined"
  ) {
    return null;
  }
  return window.speechSynthesis;
}

/** Una voz en español de España si la hay; si no, cualquiera en español. */
function vozEspanola(
  voces: SpeechSynthesisVoice[],
): SpeechSynthesisVoice | null {
  const idioma = (voz: SpeechSynthesisVoice) =>
    voz.lang.replace("_", "-").toLowerCase();
  return (
    voces.find((voz) => idioma(voz) === "es-es") ??
    voces.find((voz) => idioma(voz).startsWith("es")) ??
    null
  );
}

function hablar(texto: string, velocidad: number): void {
  const voz = sintesis();
  if (!voz) return;
  // Lo nuevo sustituye a lo que estuviera diciendo: no se acumulan frases.
  voz.cancel();
  const frase = new SpeechSynthesisUtterance(texto);
  frase.lang = "es-ES";
  frase.rate = velocidad;
  const espanola = vozEspanola(voz.getVoices());
  if (espanola) frase.voice = espanola;
  voz.speak(frase);
}

/**
 * Dice `texto` al huésped: por la región aria-live y, si la voz de la app
 * está activada, también en voz alta.
 *
 * En iPhone, speechSynthesis no suena hasta que la persona toca algo. Si se
 * llama dentro de un toque, ese toque lo desbloquea.
 */
export function decir(texto: string, opciones: OpcionesDecir = {}): void {
  ultimo = { texto, opciones };
  anunciar(texto, opciones);
  if (vozActivada()) hablar(texto, opciones.velocidad ?? 1);
}

/** Vuelve a decir lo último. Devuelve `false` si todavía no se ha dicho nada. */
export function repetir(): boolean {
  if (!ultimo) return false;
  decir(ultimo.texto, ultimo.opciones);
  return true;
}

/** Corta lo que esté diciendo la voz de la app. */
export function callar(): void {
  sintesis()?.cancel();
}

/**
 * Olvida lo último dicho: «Repetir» ya no lo repite. Para cuando se sale de
 * las pantallas del huésped (SPEC-015), y para las pruebas.
 */
export function olvidarUltimo(): void {
  ultimo = null;
}
