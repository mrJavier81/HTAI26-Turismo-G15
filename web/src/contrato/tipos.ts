// Tipos del contrato (specs/CONTRATO.md, §2 y §6).
//
// Copian api/app/contrato.py con los mismos nombres de tipo y de campo; la
// prueba api/tests/test_contrato.py lo comprueba. Se cambian solo en un PR de
// contrato, junto con contrato.py y CONTRATO.md.
//
// Un campo por línea y sin objetos en línea: los objetos anidados tienen su
// propia interfaz. Las fechas son texto ISO 8601.

// --- Vocabulario cerrado ---

export type Rol = "huesped" | "recepcion" | "limpieza" | "mantenimiento";
export type Nivel = "imprescindible" | "importante" | "secundario";
export type ClaseObjeto =
  "mando" | "telefono" | "botella" | "vaso" | "cepillo" | "libro";
export type ClaseObstaculo = "silla" | "maleta" | "mochila" | "bolso";
export type Origen = "hotel" | "personal";
export type Motivo =
  | "retirado_para_lavar"
  | "colgado_guardado"
  | "apartado_del_paso"
  | "en_reparacion"
  | "sustituido";

export interface Posicion {
  lateral: "izquierda" | "centro" | "derecha";
  fondo: "delante" | "centro" | "detras";
}

// --- Habitación: fija, viene de la semilla ---

export interface Zona {
  id: string;
  nombre: string;
  articulo: "el" | "la";
  area: "dormitorio" | "bano";
}

export interface Paso {
  id: string;
  nombre: string;
}

export interface Riesgo {
  id: string;
  area: string;
  frase: string;
}

export interface PasoRecorrido {
  orden: number;
  texto: string;
  zona_id: string | null;
  riesgo_id: string | null;
}

export interface Habitacion {
  id: string; // "214"
  nombre: string; // "Habitación 214"
  planta: string;
  tipo: string;
  descripcion_audio: string;
  zonas: Zona[];
  pasos: Paso[];
  riesgos: Riesgo[];
  recorrido: PasoRecorrido[];
}

// --- Estancia y perfil ---

export interface Consentimiento {
  aceptado: boolean;
  guardar_perfil: boolean;
  fecha: string;
}

export interface Estancia {
  id: string;
  habitacion_id: string;
  desde: string; // "2026-12-03"
  hasta: string;
  estado: "reservada" | "activa" | "finalizada";
  consentimiento: Consentimiento | null;
}

export interface ObjetoPerfil {
  clase: ClaseObjeto;
  origen: Origen;
  nivel: Nivel;
  noche: boolean;
  zona_id: string | null; // null = donde lo deje
  posicion: Posicion | null;
}

export interface Preferencias {
  avisar_antes: boolean;
  no_tocar: string[]; // ids de zona
}

export interface Perfil {
  objetos: ObjetoPerfil[];
  pasos_despejados: string[]; // ids de paso
  preferencias: Preferencias;
}

// --- Objetos de una estancia: la referencia y lo último que se sabe ---

export interface ObjetoEstancia {
  id: string;
  clase: ClaseObjeto;
  origen: Origen;
  nivel: Nivel;
  noche: boolean;
  zona_id: string | null; // referencia: dónde debe estar
  posicion: Posicion | null;
  cx: number | null; // centro en la foto de referencia, de 0 a 1
  cy: number | null;
  texto: string | null; // "mesilla derecha, delante a la izquierda"
  situacion:
    | "sin_confirmar"
    | "en_su_sitio"
    | "no_estaba"
    | "retirado"
    | "no_disponible";
  nota: string | null; // "retirado para lavar"
  confirmado_en: string | null;
  confirmado_por: Rol | null;
}

// --- Lo que manda el móvil tras analizar una foto ---

export interface Deteccion {
  clase: ClaseObjeto | ClaseObstaculo;
  confianza: number; // de 0 a 1
  posicion: Posicion;
  cx: number; // centro de la caja en la foto, de 0 a 1
  cy: number;
}

// --- Intervención y checklist ---

export interface Intervencion {
  id: string;
  estancia_id: string;
  rol: "limpieza" | "mantenimiento";
  fase: "entrada" | "salida" | "cerrada";
  zonas: string[]; // zonas que cubre; limpieza, todas
  zonas_capturadas: string[]; // en la fase actual
  iniciada_en: string;
  cerrada_en: string | null;
}

export interface Ubicacion {
  zona_id: string;
  posicion: Posicion;
  texto: string;
}

export interface ItemChecklist {
  objeto_id: string;
  clase: ClaseObjeto;
  origen: Origen;
  nivel: "imprescindible" | "importante"; // los secundarios no salen
  esperado: Ubicacion;
  estado: "pendiente" | "ok" | "movido" | "falta" | "hecho" | "justificado";
  visto: Ubicacion | null;
  instruccion: string | null;
  motivo: Motivo | null;
  nueva_zona_id: string | null;
  nota: string | null; // "vuelve mañana": la que se mandó con la confirmación (SPEC-022)
}

export interface PasoChecklist {
  paso_id: string;
  nombre: string;
  estado: "pendiente" | "despejado" | "obstaculo";
  obstaculos: ClaseObstaculo[];
  instruccion: string | null; // "Hay una silla en el paso de la cama al baño. Apártala y repite la foto." (SPEC-021)
}

export interface Checklist {
  intervencion: Intervencion;
  items: ItemChecklist[];
  pasos: PasoChecklist[];
  puede_cerrar: boolean;
  bloqueos: string[]; // frases: "Falta confirmar la botella (imprescindible)"
  requiere_motivo: string[]; // objeto_id de importantes sin resolver
}

// --- Avisos al huésped ---

export interface Aviso {
  id: string;
  estancia_id: string;
  fecha: string;
  tipo: "intervencion_cerrada" | "perfil_actualizado" | "entrada_prevista";
  texto: string; // listo para leer en voz alta
  se_puede_deshacer: boolean;
}

// --- §6: respuestas ---

export interface ErrorApi {
  detail: string;
}

export interface Salud {
  estado: "ok";
}

export interface UltimaIntervencion {
  rol: Rol;
  cerrada_en: string;
  todo_en_su_sitio: boolean;
}

export interface Estado {
  estancia_id: string;
  habitacion_id: string;
  resumen_voz: string; // "Habitación 214. Revisada hoy a las 11:42. Todo en su sitio."
  ultima_intervencion: UltimaIntervencion | null;
  objetos: ObjetoEstancia[];
  frases_objeto: Record<string, string>; // objeto_id → "El mando está en la mesilla derecha, delante a la izquierda. Confirmado hoy a las 11:42."
  frases_zona: Record<string, string>; // zona_id → "Mesilla derecha: mando y botella."
}

export interface Insignias {
  imprescindibles: number;
  pasos_despejados: number;
  avisar_antes: boolean;
}

export interface Ficha {
  habitacion_id: string;
  estancia_id: string | null; // null = la habitación no tiene Mi Sitio activo
  insignias: Insignias;
  objetos: ObjetoEstancia[]; // filtrados por rol, ver §7
  pasos: Paso[];
  no_tocar: string[]; // ids de zona
  intervencion_abierta: Intervencion | null;
}

export interface RespuestaVincular {
  estancia: Estancia;
  habitacion: Habitacion;
}

export interface RespuestaCerrar {
  intervencion: Intervencion;
  aviso: Aviso;
}

export interface ErrorCierre {
  detail: string;
  bloqueos: string[];
}

export interface RespuestaCheckout {
  codigo_perfil: string;
}

// --- Recepción · SPEC-025 ---

export interface RespuestaCrearEstancia {
  estancia: Estancia;
  codigo: string; // seis cifras, el que el huésped escribe al vincular
}

export interface ObjetosPorNivel {
  imprescindible: number;
  importante: number;
  secundario: number;
}

export interface ResumenEstancia {
  estancia: Estancia;
  codigo: string;
  ultima_intervencion: UltimaIntervencion | null;
  objetos: ObjetosPorNivel; // cuántos, sin alias ni posición
  avisos: number; // cuántos ha recibido el huésped, sin su texto
}

// --- §6: cuerpos de las peticiones ---

export interface CuerpoVincular {
  codigo: string;
}

export interface CuerpoConsentimiento {
  aceptado: boolean;
  guardar_perfil: boolean;
}

export interface CuerpoIntervencion {
  zonas?: string[]; // sin zonas, todas
}

export interface CuerpoCaptura {
  detecciones: Deteccion[];
}

export interface CuerpoPaso {
  despejado: boolean;
  obstaculos: ClaseObstaculo[];
}

export interface ConfirmacionHecho {
  objeto_id: string;
  tipo: "hecho";
}

export interface ConfirmacionJustificado {
  objeto_id: string;
  tipo: "justificado";
  motivo: Motivo;
  nueva_zona_id: string | null;
  nota?: string | null; // opcional, 80 caracteres como mucho; la oye el huésped (SPEC-022)
}

export type CuerpoConfirmacion = ConfirmacionHecho | ConfirmacionJustificado;

export interface CuerpoCerrar {
  motivos: Record<string, string>; // objeto_id → frase
}

export interface CuerpoCheckout {
  perfil: "guardar" | "borrar";
}

export interface CuerpoCargarPerfil {
  codigo_perfil: string;
}

export interface CuerpoCrearEstancia {
  habitacion_id: string;
  desde: string; // "2026-12-03"
  hasta: string;
}
