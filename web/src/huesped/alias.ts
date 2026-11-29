// El nombre que el huésped da a cada objeto: «mi medicación» (SPEC-019).
//
// Se guarda solo en este móvil, por clase, y nunca va en una petición: el hotel
// ve el nombre genérico de la clase (contrato, §7). Se borra con
// `olvidarHuesped`, al borrar los datos o desvincular.

import { guardarEnDispositivo, leerDelDispositivo } from "../comun/dispositivo";
import type { ClaseObjeto } from "../contrato/tipos";

const CLAVE_ALIAS = "mi-sitio:alias";

export type Alias = Partial<Record<ClaseObjeto, string>>;

export function leerAlias(): Alias {
  const texto = leerDelDispositivo(CLAVE_ALIAS);
  if (texto === null) return {};
  try {
    const valor: unknown = JSON.parse(texto);
    if (typeof valor !== "object" || valor === null) return {};
    return Object.fromEntries(
      Object.entries(valor).filter(([, v]) => typeof v === "string"),
    ) as Alias;
  } catch {
    return {};
  }
}

/** Guarda el alias de la clase. Vacío o solo espacios, lo borra. */
export function guardarAlias(clase: ClaseObjeto, alias: string): Alias {
  const todos = leerAlias();
  if (alias.trim() === "") delete todos[clase];
  else todos[clase] = alias;
  guardarEnDispositivo(
    CLAVE_ALIAS,
    Object.keys(todos).length ? JSON.stringify(todos) : null,
  );
  return todos;
}

export function olvidarAlias(): void {
  guardarEnDispositivo(CLAVE_ALIAS, null);
}
