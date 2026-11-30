"""Modelos del contrato (specs/CONTRATO.md, §2 y §6).

Copian web/src/contrato/tipos.ts con los mismos nombres de clase y de campo.
Se cambian solo en un PR de contrato, junto con tipos.ts y CONTRATO.md.
Las fechas viajan como texto ISO 8601.
"""

from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field

# --- Vocabulario cerrado ---

Rol = Literal["huesped", "recepcion", "limpieza", "mantenimiento"]
Nivel = Literal["imprescindible", "importante", "secundario"]
ClaseObjeto = Literal["mando", "telefono", "botella", "vaso", "cepillo", "libro"]
ClaseObstaculo = Literal["silla", "maleta", "mochila", "bolso"]
Origen = Literal["hotel", "personal"]
Motivo = Literal[
    "retirado_para_lavar",
    "colgado_guardado",
    "apartado_del_paso",
    "en_reparacion",
    "sustituido",
]

Fraccion = Annotated[float, Field(ge=0, le=1)]


class Modelo(BaseModel):
    """Base común: rechaza campos que no estén en el contrato."""

    model_config = ConfigDict(extra="forbid")


class Posicion(Modelo):
    lateral: Literal["izquierda", "centro", "derecha"]
    fondo: Literal["delante", "centro", "detras"]


# --- Habitación: fija, viene de la semilla ---


class Zona(Modelo):
    id: str
    nombre: str
    articulo: Literal["el", "la"]
    area: Literal["dormitorio", "bano"]


class Paso(Modelo):
    id: str
    nombre: str


class Riesgo(Modelo):
    id: str
    area: str
    frase: str


class PasoRecorrido(Modelo):
    orden: int
    texto: str
    zona_id: str | None
    riesgo_id: str | None


class Habitacion(Modelo):
    id: str
    nombre: str
    planta: str
    tipo: str
    descripcion_audio: str
    zonas: list[Zona]
    pasos: list[Paso]
    riesgos: list[Riesgo]
    recorrido: list[PasoRecorrido]


# --- Estancia y perfil ---


class Consentimiento(Modelo):
    aceptado: bool
    guardar_perfil: bool
    fecha: str


class Estancia(Modelo):
    id: str
    habitacion_id: str
    desde: str
    hasta: str
    estado: Literal["reservada", "activa", "finalizada"]
    consentimiento: Consentimiento | None


class ObjetoPerfil(Modelo):
    clase: ClaseObjeto
    origen: Origen
    nivel: Nivel
    noche: bool
    zona_id: str | None
    posicion: Posicion | None


class Preferencias(Modelo):
    avisar_antes: bool
    no_tocar: list[str]


class Perfil(Modelo):
    objetos: list[ObjetoPerfil]
    pasos_despejados: list[str]
    preferencias: Preferencias


# --- Objetos de una estancia: la referencia y lo último que se sabe ---


class ObjetoEstancia(Modelo):
    id: str
    clase: ClaseObjeto
    origen: Origen
    nivel: Nivel
    noche: bool
    zona_id: str | None
    posicion: Posicion | None
    cx: Fraccion | None
    cy: Fraccion | None
    texto: str | None
    situacion: Literal[
        "sin_confirmar", "en_su_sitio", "no_estaba", "retirado", "no_disponible"
    ]
    nota: str | None
    confirmado_en: str | None
    confirmado_por: Rol | None


# --- Lo que manda el móvil tras analizar una foto ---


class Deteccion(Modelo):
    clase: ClaseObjeto | ClaseObstaculo
    confianza: Fraccion
    posicion: Posicion
    cx: Fraccion
    cy: Fraccion


# --- Intervención y checklist ---


class Intervencion(Modelo):
    id: str
    estancia_id: str
    rol: Literal["limpieza", "mantenimiento"]
    fase: Literal["entrada", "salida", "cerrada"]
    zonas: list[str]
    zonas_capturadas: list[str]
    iniciada_en: str
    cerrada_en: str | None


class Ubicacion(Modelo):
    zona_id: str
    posicion: Posicion
    texto: str


class ItemChecklist(Modelo):
    objeto_id: str
    clase: ClaseObjeto
    origen: Origen
    nivel: Literal["imprescindible", "importante"]
    esperado: Ubicacion
    estado: Literal["pendiente", "ok", "movido", "falta", "hecho", "justificado"]
    visto: Ubicacion | None
    instruccion: str | None
    motivo: Motivo | None
    nueva_zona_id: str | None
    # «vuelve mañana»: la que se mandó con la confirmación (SPEC-022)
    nota: str | None


class PasoChecklist(Modelo):
    paso_id: str
    nombre: str
    estado: Literal["pendiente", "despejado", "obstaculo"]
    obstaculos: list[ClaseObstaculo]
    # «Hay una silla en el paso… Apártala y repite la foto.» (SPEC-021)
    instruccion: str | None


class Checklist(Modelo):
    intervencion: Intervencion
    items: list[ItemChecklist]
    pasos: list[PasoChecklist]
    puede_cerrar: bool
    bloqueos: list[str]
    requiere_motivo: list[str]


# --- Avisos al huésped ---


class Aviso(Modelo):
    id: str
    estancia_id: str
    fecha: str
    tipo: Literal["intervencion_cerrada", "perfil_actualizado", "entrada_prevista"]
    texto: str
    se_puede_deshacer: bool


# --- §6: respuestas ---


class ErrorApi(Modelo):
    detail: str


class Salud(Modelo):
    estado: Literal["ok"]


class UltimaIntervencion(Modelo):
    rol: Rol
    cerrada_en: str
    todo_en_su_sitio: bool


class Estado(Modelo):
    estancia_id: str
    habitacion_id: str
    resumen_voz: str
    ultima_intervencion: UltimaIntervencion | None
    objetos: list[ObjetoEstancia]
    frases_objeto: dict[str, str]  # objeto_id → «¿Dónde está…?» (SPEC-017)
    frases_zona: dict[str, str]  # zona_id → «¿Qué hay aquí?» (SPEC-017)


class Insignias(Modelo):
    imprescindibles: int
    pasos_despejados: int
    avisar_antes: bool


class Ficha(Modelo):
    habitacion_id: str
    estancia_id: str | None
    insignias: Insignias
    objetos: list[ObjetoEstancia]
    pasos: list[Paso]
    no_tocar: list[str]
    intervencion_abierta: Intervencion | None


class RespuestaVincular(Modelo):
    estancia: Estancia
    habitacion: Habitacion


class RespuestaCerrar(Modelo):
    intervencion: Intervencion
    aviso: Aviso


class ErrorCierre(Modelo):
    detail: str
    bloqueos: list[str]


class RespuestaCheckout(Modelo):
    codigo_perfil: str


# --- Recepción · SPEC-025 ---


class RespuestaCrearEstancia(Modelo):
    estancia: Estancia
    codigo: str  # seis cifras, el que el huésped escribe al vincular


class ObjetosPorNivel(Modelo):
    imprescindible: int
    importante: int
    secundario: int


class ResumenEstancia(Modelo):
    estancia: Estancia
    codigo: str
    ultima_intervencion: UltimaIntervencion | None
    objetos: ObjetosPorNivel  # cuántos, sin alias ni posición
    avisos: int  # cuántos ha recibido el huésped, sin su texto


# --- §6: cuerpos de las peticiones ---


class CuerpoVincular(Modelo):
    codigo: str


class CuerpoConsentimiento(Modelo):
    aceptado: bool
    guardar_perfil: bool


class CuerpoIntervencion(Modelo):
    zonas: list[str] | None = None  # sin zonas, todas


class CuerpoCaptura(Modelo):
    detecciones: list[Deteccion]


class CuerpoPaso(Modelo):
    despejado: bool
    obstaculos: list[ClaseObstaculo]


class ConfirmacionHecho(Modelo):
    objeto_id: str
    tipo: Literal["hecho"]


class ConfirmacionJustificado(Modelo):
    objeto_id: str
    tipo: Literal["justificado"]
    motivo: Motivo
    nueva_zona_id: str | None
    # Opcional. La oye el huésped en el aviso de cierre (SPEC-022).
    nota: Annotated[str, Field(max_length=80)] | None = None


CuerpoConfirmacion = Annotated[
    ConfirmacionHecho | ConfirmacionJustificado, Field(discriminator="tipo")
]


class CuerpoCerrar(Modelo):
    motivos: dict[str, str]


class CuerpoCheckout(Modelo):
    perfil: Literal["guardar", "borrar"]


class CuerpoCargarPerfil(Modelo):
    codigo_perfil: str


class CuerpoCrearEstancia(Modelo):
    habitacion_id: str
    desde: str  # "2026-12-03"
    hasta: str
