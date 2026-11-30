// Lo que cuenta la pantalla de privacidad (SPEC-013). Sale de las tablas de
// privacidad de la propuesta, reescrito para oírse: frases cortas, una idea
// por frase. La pantalla lo pinta y «Escuchar» lo lee en este mismo orden.
//
// Si cambias algo, que siga diciendo lo que pide el criterio 5 de la spec:
// textoPrivacidad.test.ts lo comprueba.

export interface SeccionPrivacidad {
  titulo: string;
  frases: string[];
}

export const SECCIONES_PRIVACIDAD: readonly SeccionPrivacidad[] = [
  {
    titulo: "Qué guardamos",
    frases: [
      "Dónde quieres tus cosas en la habitación: qué objeto, en qué zona y en qué posición.",
      "Qué zonas de paso quieres siempre libres.",
      "Si quieres que te avisemos antes de limpiar.",
      "Cuándo se ha revisado tu habitación y cómo ha quedado.",
    ],
  },
  {
    titulo: "Qué no guardamos",
    frases: [
      "No guardamos el tipo de discapacidad. Tampoco ningún dato de salud.",
      "Las fotos de la habitación no salen del móvil del personal.",
      "Al servidor solo llega qué objeto hay, en qué zona y en qué posición.",
    ],
  },
  {
    titulo: "Quién lo ve",
    frases: [
      "Tú ves todo lo tuyo, en tu móvil.",
      "Recepción ve tu habitación, su estado, cuántos objetos hay y los avisos.",
      "Limpieza ve dónde va cada objeto y qué zonas de paso tiene que dejar libres.",
      "Mantenimiento ve los objetos del hotel. Los tuyos los ve como «no tocar».",
      "Limpieza y mantenimiento no ven tu nombre.",
    ],
  },
  {
    titulo: "Cuánto tiempo",
    frases: [
      "Al finalizar la estancia se borran tus datos.",
      "En ese momento puedes elegir conservar las ubicaciones de tus objetos para otra visita.",
      "Durante la estancia puedes volver a Privacidad para borrar tus datos.",
    ],
  },
];

/** El texto en trozos, en el orden en que se lee en voz alta. */
export function trozosParaLeer(
  secciones: readonly SeccionPrivacidad[] = SECCIONES_PRIVACIDAD,
): string[] {
  return secciones.flatMap((s) => [`${s.titulo}.`, ...s.frases]);
}
