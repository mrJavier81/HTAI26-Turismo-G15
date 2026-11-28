// Lo que el dispositivo recuerda entre recargas: el rol elegido en la portada
// y, para el huésped, el código de su estancia. El cliente de la API lo manda
// en las cabeceras X-Rol y X-Codigo-Estancia.
//
// Si el navegador no deja usar localStorage (modo privado, almacenamiento
// bloqueado), se recuerda solo mientras la página está abierta.

import type { Rol } from "../contrato/tipos";

export const ROLES: readonly Rol[] = [
  "huesped",
  "recepcion",
  "limpieza",
  "mantenimiento",
];

const CLAVE_ROL = "mi-sitio:rol";
const CLAVE_CODIGO = "mi-sitio:codigo-estancia";

const enMemoria = new Map<string, string>();
const oyentes = new Set<() => void>();

function leer(clave: string): string | null {
  try {
    return localStorage.getItem(clave);
  } catch {
    return enMemoria.get(clave) ?? null;
  }
}

function escribir(clave: string, valor: string | null): void {
  try {
    if (valor === null) localStorage.removeItem(clave);
    else localStorage.setItem(clave, valor);
  } catch {
    if (valor === null) enMemoria.delete(clave);
    else enMemoria.set(clave, valor);
  }
  oyentes.forEach((oyente) => oyente());
}

export function esRol(valor: unknown): valor is Rol {
  return ROLES.includes(valor as Rol);
}

export function leerRol(): Rol | null {
  const valor = leer(CLAVE_ROL);
  return esRol(valor) ? valor : null;
}

export function guardarRol(rol: Rol | null): void {
  escribir(CLAVE_ROL, rol);
}

export function leerCodigoEstancia(): string | null {
  return leer(CLAVE_CODIGO);
}

export function guardarCodigoEstancia(codigo: string | null): void {
  escribir(CLAVE_CODIGO, codigo);
}

/** Avisa cuando cambia el rol o el código. Devuelve la función para dejar de escuchar. */
export function suscribir(oyente: () => void): () => void {
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
}
