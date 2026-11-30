// Cómo se lee en el panel de recepción cada dato de una estancia (SPEC-025).
// Son frases para el personal, no para el huésped.

import type {
  Estancia,
  ObjetosPorNivel,
  UltimaIntervencion,
} from "../contrato/tipos";
import { NOMBRE_ROL } from "../comun/roles";

const ESTADO: Record<Estancia["estado"], string> = {
  reservada: "Reservada",
  activa: "Activa",
  finalizada: "Finalizada",
};

export function textoEstado(estado: Estancia["estado"]): string {
  return ESTADO[estado];
}

/** "2026-12-03" → "3 de diciembre de 2026". Si no es una fecha, tal cual. */
export function textoFecha(iso: string): string {
  const fecha = new Date(`${iso.slice(0, 10)}T12:00:00Z`);
  if (Number.isNaN(fecha.getTime())) return iso;
  return fecha.toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function textoFechas(estancia: Estancia): string {
  return `Del ${textoFecha(estancia.desde)} al ${textoFecha(estancia.hasta)}`;
}

export function textoUltima(ultima: UltimaIntervencion | null): string {
  if (!ultima) return "Sin revisar todavía";
  const fecha = new Date(ultima.cerrada_en);
  const cuando = Number.isNaN(fecha.getTime())
    ? ultima.cerrada_en
    : `el ${fecha.toLocaleDateString("es-ES", { day: "numeric", month: "long" })} a las ${fecha.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}`;
  const como = ultima.todo_en_su_sitio ? "todo en su sitio" : "con cambios";
  return `${NOMBRE_ROL[ultima.rol]}, ${cuando}: ${como}`;
}

function contar(n: number, singular: string, plural: string): string {
  return `${n} ${n === 1 ? singular : plural}`;
}

export function textoObjetos(objetos: ObjetosPorNivel): string {
  const total =
    objetos.imprescindible + objetos.importante + objetos.secundario;
  if (total === 0) return "Ninguno";
  return [
    contar(objetos.imprescindible, "imprescindible", "imprescindibles"),
    contar(objetos.importante, "importante", "importantes"),
    contar(objetos.secundario, "secundario", "secundarios"),
  ].join(", ");
}

export function textoAvisos(avisos: number): string {
  return avisos === 0 ? "Ninguno" : contar(avisos, "aviso", "avisos");
}
