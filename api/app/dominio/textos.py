"""Las frases que oye el huésped y lee el personal. Solo se componen aquí.

Versión mínima de SPEC-003 y SPEC-005, con las mismas firmas y notas que la
de SPEC-006 (PR #10). Al juntar las dos ramas, se queda la de SPEC-006 entera.
"""

from datetime import datetime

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
    habitacion: Habitacion,
    ultima_intervencion: UltimaIntervencion | None,
    items: list[ItemChecklist] | None = None,
    ahora: datetime | None = None,
) -> str:
    """Lo que se oye al escanear la puerta. De momento, solo la habitación.

    `items` es el checklist con el que se cerró la última intervención.
    """
    return f"{habitacion.nombre}."


def instruccion(item: ItemChecklist, zonas: list[Zona]) -> str | None:
    """La frase que guía al personal para recolocar. Provisional: sin frase."""
    return None


_TERMINADA = {
    "limpieza": "Limpieza terminada.",
    "mantenimiento": "Mantenimiento ha terminado.",
}

MOTIVOS: dict[Motivo, str] = {
    "retirado_para_lavar": "se ha retirado para lavar",
    "colgado_guardado": "se ha guardado",
    "apartado_del_paso": "se ha apartado del paso",
    "en_reparacion": "está en reparación",
    "sustituido": "se ha sustituido",
}

NOTA_SIN_CONFIRMAR = "no se ha podido confirmar"
"""La `nota` de un objeto que se cierra sin confirmar. El motivo que escribe el
personal no llega al huésped por ningún sitio."""


def aviso_cierre(
    intervencion: Intervencion, items: list[ItemChecklist], zonas: list[Zona]
) -> str:
    """El aviso al huésped al cerrar. Provisional: SPEC-006 lo completa.

    `items` son todos los del checklist, también los que se cierran sin
    resolver. Nunca dice «Todo en su sitio»: eso lo decide SPEC-006.
    """
    return _TERMINADA[intervencion.rol]


def nota_motivo(motivo: Motivo) -> str:
    """La `nota` de un objeto con un cambio justificado: «se ha retirado para lavar»."""
    return MOTIVOS[motivo]
