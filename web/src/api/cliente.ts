// La interfaz del cliente de la API: un método por endpoint del contrato, §6.
// Hay dos implementaciones, la real (real.ts) y el mock (mock.ts). Las
// pantallas usan `api` y no saben cuál tienen.

import type {
  Aviso,
  Checklist,
  CuerpoCaptura,
  CuerpoCargarPerfil,
  CuerpoCerrar,
  CuerpoCheckout,
  CuerpoConfirmacion,
  CuerpoConsentimiento,
  CuerpoCrearEstancia,
  CuerpoIntervencion,
  CuerpoPaso,
  Estado,
  Estancia,
  Ficha,
  Habitacion,
  Intervencion,
  Perfil,
  RespuestaCerrar,
  RespuestaCheckout,
  RespuestaCrearEstancia,
  RespuestaVincular,
  ResumenEstancia,
  Salud,
} from "../contrato/tipos";
import { crearClienteMock } from "./mock";
import { crearClienteReal } from "./real";

export interface ClienteApi {
  // --- Habitación y estancia · SPEC-003 ---
  salud(): Promise<Salud>;
  habitacion(habitacionId: string): Promise<Habitacion>;
  /** Si el código es bueno, lo guarda en el dispositivo para mandarlo en X-Codigo-Estancia. */
  vincular(codigo: string): Promise<RespuestaVincular>;
  estado(estanciaId: string): Promise<Estado>;
  consentimiento(
    estanciaId: string,
    cuerpo: CuerpoConsentimiento,
  ): Promise<Estancia>;
  borrarDatos(estanciaId: string): Promise<void>;
  ficha(habitacionId: string): Promise<Ficha>;
  reiniciar(): Promise<void>;

  // --- Intervenciones · SPEC-005 ---
  crearIntervencion(
    estanciaId: string,
    cuerpo?: CuerpoIntervencion,
  ): Promise<Intervencion>;
  capturarEntrada(
    intervencionId: string,
    zonaId: string,
    cuerpo: CuerpoCaptura,
  ): Promise<Intervencion>;
  fijarEntrada(intervencionId: string): Promise<Checklist>;
  capturarSalida(
    intervencionId: string,
    zonaId: string,
    cuerpo: CuerpoCaptura,
  ): Promise<Checklist>;
  marcarPaso(
    intervencionId: string,
    pasoId: string,
    cuerpo: CuerpoPaso,
  ): Promise<Checklist>;
  confirmar(
    intervencionId: string,
    cuerpo: CuerpoConfirmacion,
  ): Promise<Checklist>;
  checklist(intervencionId: string): Promise<Checklist>;
  /** Si no se puede cerrar, lanza FalloApi con estado 409 y sus `bloqueos`. */
  cerrar(
    intervencionId: string,
    cuerpo: CuerpoCerrar,
  ): Promise<RespuestaCerrar>;

  // --- Avisos · SPEC-006 ---
  avisos(estanciaId: string, desde?: string): Promise<Aviso[]>;

  // --- Perfil y check-out · P1 y P2 ---
  perfil(estanciaId: string): Promise<Perfil>;
  guardarPerfil(estanciaId: string, perfil: Perfil): Promise<Perfil>;
  deshacerAviso(avisoId: string): Promise<Aviso[]>;
  checkout(
    estanciaId: string,
    cuerpo: CuerpoCheckout,
  ): Promise<RespuestaCheckout | null>;
  cargarPerfil(estanciaId: string, cuerpo: CuerpoCargarPerfil): Promise<Perfil>;

  // --- Recepción · SPEC-025 ---
  crearEstancia(cuerpo: CuerpoCrearEstancia): Promise<RespuestaCrearEstancia>;
  estancias(): Promise<ResumenEstancia[]>;
}

export const URL_API_POR_DEFECTO = "http://localhost:8000";

export function crearCliente(): ClienteApi {
  if (import.meta.env.VITE_API_MOCK === "1") return crearClienteMock();
  return crearClienteReal(import.meta.env.VITE_API_URL || URL_API_POR_DEFECTO);
}

/** El cliente que usan las pantallas. */
export const api: ClienteApi = crearCliente();
