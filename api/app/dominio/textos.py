"""Las frases que oye el huésped y lee el personal. Solo se componen aquí.

Versión mínima de SPEC-003: lo justo para el `texto` de cada objeto y el
`resumen_voz` del estado. SPEC-006 la completa (instrucciones, bloqueos,
avisos y el resumen definitivo) sin cambiar estas firmas.
"""

from app.contrato import Habitacion, Posicion, UltimaIntervencion, Zona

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
