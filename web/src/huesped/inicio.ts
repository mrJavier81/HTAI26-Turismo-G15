// La lógica del inicio del huésped (SPEC-014), sin pantalla.

import type { Aviso } from "../contrato/tipos";
import type { EtiquetaQR } from "../qr/parsearEtiqueta";

/**
 * El instante de una fecha ISO, en milisegundos. La API manda microsegundos
 * y no todos los navegadores los leen: se recortan a milisegundos.
 */
export function instante(fecha: string): number {
  return Date.parse(fecha.replace(/(\.\d{3})\d+/, "$1"));
}

/** Del más antiguo al más reciente, como los devuelve la API. */
export function ordenarAvisos(avisos: Aviso[]): Aviso[] {
  return [...avisos].sort((a, b) => instante(a.fecha) - instante(b.fecha));
}

/** Para la lista de la pantalla: del más reciente al más antiguo. */
export function masRecientesPrimero(avisos: Aviso[]): Aviso[] {
  return ordenarAvisos(avisos).reverse();
}

/** Junta los avisos conocidos con los que llegan, sin repetir ninguno. */
export function unirAvisos(conocidos: Aviso[], llegados: Aviso[]): Aviso[] {
  const porId = new Map(conocidos.map((aviso) => [aviso.id, aviso]));
  for (const aviso of llegados) porId.set(aviso.id, aviso);
  return ordenarAvisos([...porId.values()]);
}

/**
 * Los avisos posteriores a la marca del último aviso oído, del más antiguo al
 * más reciente. Sin marca, todos.
 */
export function avisosSinOir(avisos: Aviso[], marca: string | null): Aviso[] {
  const limite = marca === null ? -Infinity : instante(marca);
  return ordenarAvisos(avisos).filter(
    (aviso) => instante(aviso.fecha) > limite,
  );
}

/** La marca después de oír `oidos`: la fecha del más reciente. Nunca va hacia atrás. */
export function marcaTrasOir(
  marca: string | null,
  oidos: Aviso[],
): string | null {
  let nueva = marca;
  for (const aviso of oidos) {
    if (nueva === null || instante(aviso.fecha) > instante(nueva)) {
      nueva = aviso.fecha;
    }
  }
  return nueva;
}

/** Cualquier etiqueta de la habitación lleva su número: la de la puerta y las de las zonas. */
export function esDeSuHabitacion(
  etiqueta: EtiquetaQR,
  habitacionId: string,
): boolean {
  return etiqueta.habitacion === habitacionId;
}

/**
 * La frase al escanear la puerta de otra habitación.
 *
 * Es la única frase para el huésped que compone la web: ningún endpoint la
 * devuelve, y así no se pide nada de la otra habitación (spec, «Decisiones
 * al implementar»).
 */
export function fraseOtraPuerta(leida: string, suya: string): string {
  return `Esta es la ${leida}. Tu habitación es la ${suya}.`;
}

/**
 * Lo que se dice al escanear su puerta: el resumen y, después, los avisos que
 * no había oído. Las frases vienen del servidor; aquí solo se juntan.
 */
export function textoAlEscanear(resumen: string, sinOir: Aviso[]): string {
  return [resumen, ...ordenarAvisos(sinOir).map((aviso) => aviso.texto)].join(
    " ",
  );
}

/** Mensaje de la interfaz cuando la API no responde. */
export function fraseSinRed(hora: string | null): string {
  return hora === null
    ? "No hay conexión con el servidor. Se vuelve a intentar cada 10 segundos."
    : `No hay conexión con el servidor. Último estado conocido: ${horaCorta(hora)}.`;
}

/**
 * La hora para enseñar: «11:42» si es de hoy; si no, «3 dic, 11:42».
 * `zonaHoraria` solo hace falta en las pruebas: por defecto, la del móvil.
 */
export function horaCorta(
  fecha: string,
  ahora: Date = new Date(),
  zonaHoraria?: string,
): string {
  const momento = new Date(instante(fecha));
  const dia = (d: Date) =>
    d.toLocaleDateString("es-ES", { timeZone: zonaHoraria });
  const hora = momento.toLocaleTimeString("es-ES", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: zonaHoraria,
  });
  if (dia(momento) === dia(ahora)) return hora;
  const fechaCorta = momento.toLocaleDateString("es-ES", {
    day: "numeric",
    month: "short",
    timeZone: zonaHoraria,
  });
  return `${fechaCorta}, ${hora}`;
}
