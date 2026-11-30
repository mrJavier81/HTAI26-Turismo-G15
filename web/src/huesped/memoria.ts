// Lo que el inicio del huésped recuerda en el dispositivo (SPEC-014):
//
// - La marca del último aviso oído, para no repetirlos al volver a abrir.
// - El último estado conocido, para enseñarlo con su hora si la API no responde.
// - El alias de cada objeto (SPEC-019), que está en ./alias.ts.
//
// Al borrar los datos o desvincular (SPEC-013), llama a `olvidarHuesped`.

import { guardarEnDispositivo, leerDelDispositivo } from "../comun/dispositivo";
import type { Aviso } from "../contrato/tipos";
import { olvidarAlias } from "./alias";

const CLAVE_MARCA = "mi-sitio:aviso-oido";
const CLAVE_ULTIMO = "mi-sitio:ultimo-estado";

/** La marca va con la estancia: otra estancia en el mismo móvil empieza de cero. */
interface Marca {
  estancia_id: string;
  fecha: string;
}

export interface UltimoConocido {
  /** El código de estancia con que se supo: si cambia, no vale. */
  codigo: string;
  estancia_id: string;
  habitacion_id: string;
  resumen_voz: string;
  avisos: Aviso[];
  /** Cuándo se supo, en ISO. */
  hora: string;
}

function leerJson(clave: string): unknown {
  const texto = leerDelDispositivo(clave);
  if (texto === null) return null;
  try {
    return JSON.parse(texto);
  } catch {
    return null;
  }
}

/** La fecha del último aviso oído en esta estancia, o `null`. */
export function leerMarca(estanciaId: string): string | null {
  const marca = leerJson(CLAVE_MARCA) as Partial<Marca> | null;
  return marca?.estancia_id === estanciaId && typeof marca.fecha === "string"
    ? marca.fecha
    : null;
}

export function guardarMarca(estanciaId: string, fecha: string | null): void {
  guardarEnDispositivo(
    CLAVE_MARCA,
    fecha === null
      ? null
      : JSON.stringify({ estancia_id: estanciaId, fecha } satisfies Marca),
  );
}

/** El último estado conocido, si se supo con este mismo código. */
export function leerUltimoConocido(codigo: string): UltimoConocido | null {
  const ultimo = leerJson(CLAVE_ULTIMO) as Partial<UltimoConocido> | null;
  if (
    ultimo?.codigo !== codigo ||
    typeof ultimo.estancia_id !== "string" ||
    typeof ultimo.habitacion_id !== "string" ||
    typeof ultimo.resumen_voz !== "string" ||
    typeof ultimo.hora !== "string" ||
    !Array.isArray(ultimo.avisos)
  ) {
    return null;
  }
  return ultimo as UltimoConocido;
}

export function guardarUltimoConocido(ultimo: UltimoConocido): void {
  guardarEnDispositivo(CLAVE_ULTIMO, JSON.stringify(ultimo));
}

/** Borra del dispositivo la marca, el último estado conocido y los alias. */
export function olvidarHuesped(): void {
  guardarEnDispositivo(CLAVE_MARCA, null);
  guardarEnDispositivo(CLAVE_ULTIMO, null);
  olvidarAlias();
}
