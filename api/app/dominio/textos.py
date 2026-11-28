"""Las frases que oye el huésped y lee el personal. Solo se componen aquí.

Versión mínima de SPEC-003 y SPEC-005: lo justo para el `texto` de cada
objeto, el `resumen_voz` del estado, el aviso de cierre y la nota de un cambio
justificado. SPEC-006 la completa (instrucciones, bloqueos, avisos y el
resumen definitivo) sin cambiar estas firmas.
"""

from app.contrato import (
    Habitacion,
    Intervencion,
    ItemChecklist,
    Motivo,
    Posicion,
    UltimaIntervencion,
    Zona,
)

_FONDO = {"delante": "delante", "detras": "detrás"}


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


def resumen_voz(
    habitacion: Habitacion, ultima_intervencion: UltimaIntervencion | None
) -> str:
    """Lo que se oye al escanear la puerta. De momento, solo la habitación."""
    return f"{habitacion.nombre}."


_TERMINADA = {
    "limpieza": "Limpieza terminada.",
    "mantenimiento": "Mantenimiento terminado.",
}

_NOTA_MOTIVO: dict[str, str] = {
    "retirado_para_lavar": "retirado para lavar",
    "colgado_guardado": "colgado o guardado",
    "apartado_del_paso": "apartado del paso",
    "en_reparacion": "en reparación",
    "sustituido": "sustituido",
}


def aviso_cierre(intervencion: Intervencion, items: list[ItemChecklist]) -> str:
    """El aviso al huésped al cerrar. Provisional: SPEC-006 lo completa."""
    return _TERMINADA[intervencion.rol]


def nota_motivo(motivo: Motivo) -> str:
    """La `nota` de un objeto con un cambio justificado: «retirado para lavar»."""
    return _NOTA_MOTIVO[motivo]
