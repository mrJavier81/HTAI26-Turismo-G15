// datos/semilla.json con sus tipos. Es la misma semilla que carga la API.
//
// Trae campos que la API no devuelve tal cual: el `codigo` de la estancia es
// secreto, el `perfil` tiene su propio endpoint y `objetos_hotel` son los
// objetos por defecto de la habitación.

import datos from "../../../datos/semilla.json";
import type {
  ClaseObjeto,
  Estancia,
  Habitacion,
  Nivel,
  Perfil,
  Posicion,
} from "../contrato/tipos";

export interface ObjetoHotel {
  clase: ClaseObjeto;
  nivel: Nivel;
  noche: boolean;
  zona_id: string;
  posicion: Posicion;
}

export interface HabitacionSemilla extends Habitacion {
  objetos_hotel: ObjetoHotel[];
}

export interface EstanciaSemilla extends Estancia {
  codigo: string;
  perfil: Perfil | null;
}

export interface Semilla {
  habitaciones: HabitacionSemilla[];
  estancias: EstanciaSemilla[];
}

export const semilla = datos as Semilla;
