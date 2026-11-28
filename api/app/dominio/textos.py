"""Las frases que oye el huésped y lee el personal (SPEC-006). Solo se componen aquí.

Son funciones puras. Una persona ciega las oye con un lector de pantalla:
tienen que ser naturales, cortas y sin errores de concordancia. Por eso cada
clase, obstáculo y zona va con su artículo, y las frases evitan pronombres y
adjetivos que cambien con el género («Va en…», «se ha sustituido»).
"""

from collections.abc import Iterable
from datetime import UTC, datetime
from typing import NamedTuple
from zoneinfo import ZoneInfo

from app.contrato import (
    ClaseObjeto,
    ClaseObstaculo,
    Habitacion,
    Intervencion,
    ItemChecklist,
    Motivo,
    Nivel,
    Posicion,
    UltimaIntervencion,
    Zona,
)

MADRID = ZoneInfo("Europe/Madrid")

# --- Vocabulario: nombre y artículo ---

NOMBRES: dict[ClaseObjeto | ClaseObstaculo, str] = {
    "mando": "mando",
    "telefono": "teléfono",
    "botella": "botella",
    "vaso": "vaso",
    "cepillo": "cepillo de dientes",
    "libro": "libro",
    "silla": "silla",
    "maleta": "maleta",
    "mochila": "mochila",
    "bolso": "bolso",
}

ARTICULOS: dict[ClaseObjeto | ClaseObstaculo, str] = {
    "mando": "el",
    "telefono": "el",
    "botella": "la",
    "vaso": "el",
    "cepillo": "el",
    "libro": "el",
    "silla": "la",
    "maleta": "la",
    "mochila": "la",
    "bolso": "el",
}

MOTIVOS: dict[Motivo, str] = {
    "retirado_para_lavar": "se ha retirado para lavar",
    "colgado_guardado": "se ha guardado",
    "apartado_del_paso": "se ha apartado del paso",
    "en_reparacion": "está en reparación",
    "sustituido": "se ha sustituido",
}

MESES = (
    "enero",
    "febrero",
    "marzo",
    "abril",
    "mayo",
    "junio",
    "julio",
    "agosto",
    "septiembre",
    "octubre",
    "noviembre",
    "diciembre",
)

_FONDO = {"delante": "delante", "detras": "detrás"}


def nombre(clase: ClaseObjeto | ClaseObstaculo) -> str:
    """El nombre genérico de la clase: «cepillo de dientes»."""
    return NOMBRES[clase]


def con_articulo(clase: ClaseObjeto | ClaseObstaculo) -> str:
    """La clase con su artículo: «la botella», «el cepillo de dientes»."""
    return f"{ARTICULOS[clase]} {NOMBRES[clase]}"


def zona_con_articulo(zona: Zona) -> str:
    """La zona con su artículo: «la mesilla derecha», «el escritorio»."""
    return f"{zona.articulo} {zona.nombre}"


# --- Posición y ubicación ---


def texto_posicion(posicion: Posicion) -> str:
    """El tercio de la zona, como en el contrato, §4: «delante a la izquierda»."""
    if posicion.fondo == "centro":
        if posicion.lateral == "centro":
            return "en el centro"
        return f"a la {posicion.lateral}"
    fondo = _FONDO[posicion.fondo]
    if posicion.lateral == "centro":
        return f"{fondo}, en el centro"
    return f"{fondo} a la {posicion.lateral}"


def texto_ubicacion(zona: Zona, posicion: Posicion) -> str:
    """Zona, coma, posición: «mesilla derecha, delante a la izquierda»."""
    return f"{zona.nombre}, {texto_posicion(posicion)}"


def lista_natural(partes: Iterable[str]) -> str:
    """Une con comas y una «y» final: «mando, teléfono y botella»."""
    partes = list(partes)
    if len(partes) <= 1:
        return "".join(partes)
    return f"{', '.join(partes[:-1])} y {partes[-1]}"


# --- Hora ---


def en_madrid(fecha: str | datetime) -> datetime:
    """La fecha en la hora de Madrid. Una fecha sin zona horaria se toma como UTC."""
    if isinstance(fecha, str):
        fecha = datetime.fromisoformat(fecha)
    if fecha.tzinfo is None:
        fecha = fecha.replace(tzinfo=UTC)
    return fecha.astimezone(MADRID)


def a_las(fecha: str | datetime) -> str:
    """La hora de Madrid en formato de 24 horas: «a las 11:42», «a la 1:05»."""
    local = en_madrid(fecha)
    preposicion = "a la" if local.hour == 1 else "a las"
    return f"{preposicion} {local.hour}:{local.minute:02d}"


def _dia(fecha: datetime, ahora: datetime) -> str:
    """«hoy», «ayer» o «el 3 de diciembre», según el día de Madrid."""
    dias = (en_madrid(ahora).date() - en_madrid(fecha).date()).days
    if dias == 0:
        return "hoy"
    if dias == 1:
        return "ayer"
    local = en_madrid(fecha)
    return f"el {local.day} de {MESES[local.month - 1]}"


# --- Para el personal: instrucción y bloqueos ---


def instruccion(item: ItemChecklist, zonas: list[Zona]) -> str | None:
    """La frase que guía al personal para recolocar un objeto movido o que falta.

    «Mando: está en el escritorio. Va en la mesilla derecha, delante a la izquierda.»
    Si el objeto no está `movido` ni `falta`, no hay nada que decir.
    """
    por_id = {zona.id: zona for zona in zonas}
    esperada = por_id[item.esperado.zona_id]
    sujeto = nombre(item.clase).capitalize()
    va_en = f"Va en {esperada.articulo} {texto_ubicacion(esperada, item.esperado.posicion)}."

    if item.estado == "falta":
        pronombre = "la" if ARTICULOS[item.clase] == "la" else "lo"
        return f"{sujeto}: no {pronombre} veo. {va_en}"
    if item.estado != "movido" or item.visto is None:
        return None
    if item.visto.zona_id == item.esperado.zona_id:
        esta = texto_posicion(item.visto.posicion)
        va = texto_posicion(item.esperado.posicion)
        return f"{sujeto}: está {esta}. Va {va}."
    vista = por_id[item.visto.zona_id]
    return f"{sujeto}: está en {zona_con_articulo(vista)}. {va_en}"


def bloqueo_objeto(clase: ClaseObjeto, nivel: Nivel) -> str:
    """Por qué no se puede cerrar: «Falta confirmar la botella (imprescindible).»"""
    return f"Falta confirmar {con_articulo(clase)} ({nivel})."


def bloqueo_paso(nombre_paso: str) -> str:
    """Por qué no se puede cerrar: «Falta confirmar la zona de paso de la cama al baño.»"""
    return f"Falta confirmar la zona de paso {nombre_paso}."


# --- Para el huésped: aviso de cierre y resumen ---


class Cambio(NamedTuple):
    """Un cambio justificado, para contárselo al huésped."""

    clase: ClaseObjeto
    motivo: Motivo
    nueva_zona: Zona | None = None


def texto_cambio(cambio: Cambio) -> str:
    """«el libro se ha apartado del paso y está en el escritorio»."""
    texto = f"{con_articulo(cambio.clase)} {MOTIVOS[cambio.motivo]}"
    if cambio.nueva_zona is not None:
        texto += f" y está en {zona_con_articulo(cambio.nueva_zona)}"
    return texto


def cambios_justificados(items: list[ItemChecklist], zonas: list[Zona]) -> list[Cambio]:
    """Los ítems justificados del checklist, en su orden, como `Cambio`."""
    por_id = {zona.id: zona for zona in zonas}
    return [
        Cambio(
            clase=item.clase,
            motivo=item.motivo,
            nueva_zona=por_id[item.nueva_zona_id] if item.nueva_zona_id else None,
        )
        for item in items
        if item.estado == "justificado" and item.motivo is not None
    ]


def _balance(cambios: list[Cambio]) -> str:
    """«Todo en su sitio.» o «Todo en su sitio salvo: …; ….»"""
    if not cambios:
        return "Todo en su sitio."
    return f"Todo en su sitio salvo: {'; '.join(texto_cambio(c) for c in cambios)}."


def aviso_cierre(
    intervencion: Intervencion, items: list[ItemChecklist], zonas: list[Zona]
) -> str:
    """El aviso al huésped al cerrar una intervención.

    «Limpieza terminada a las 11:42. Todo en su sitio salvo: el vaso se ha
    retirado para lavar.»
    """
    if intervencion.cerrada_en is None:
        raise ValueError("La intervención tiene que estar cerrada para avisar.")
    hora = a_las(intervencion.cerrada_en)
    if intervencion.rol == "mantenimiento":
        encabezado = f"Mantenimiento ha terminado {hora}."
    else:
        encabezado = f"Limpieza terminada {hora}."
    return f"{encabezado} {_balance(cambios_justificados(items, zonas))}"


def resumen_voz(
    habitacion: Habitacion,
    ultima_intervencion: UltimaIntervencion | None,
    cambios: list[Cambio] | None = None,
    ahora: datetime | None = None,
) -> str:
    """Lo que se oye al escanear la puerta.

    Sin intervenciones: «Habitación 214. Preparada.» Tras un cierre:
    «Habitación 214. Revisada hoy a las 11:42. Todo en su sitio.»
    """
    if ultima_intervencion is None:
        return f"{habitacion.nombre}. Preparada."
    cerrada = en_madrid(ultima_intervencion.cerrada_en)
    cuando = _dia(cerrada, ahora or datetime.now(UTC))
    return (
        f"{habitacion.nombre}. Revisada {cuando} {a_las(cerrada)}. "
        f"{_balance(cambios or [])}"
    )
