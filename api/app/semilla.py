"""Carga y valida datos/semilla.json, la única fuente de datos de la demo.

La semilla trae campos que la API no devuelve tal cual: el `codigo` de la
estancia es secreto, el `perfil` tiene su propio endpoint y `objetos_hotel`
son los objetos por defecto de la habitación.
"""

import os
from pathlib import Path

from app.contrato import (
    ClaseObjeto,
    Estancia,
    Habitacion,
    Modelo,
    Nivel,
    Perfil,
    Posicion,
)

RUTA_POR_DEFECTO = Path(__file__).resolve().parents[2] / "datos" / "semilla.json"


class ObjetoHotel(Modelo):
    clase: ClaseObjeto
    nivel: Nivel
    noche: bool
    zona_id: str
    posicion: Posicion


class HabitacionSemilla(Habitacion):
    objetos_hotel: list[ObjetoHotel]


class EstanciaSemilla(Estancia):
    codigo: str
    perfil: Perfil | None


class Semilla(Modelo):
    habitaciones: list[HabitacionSemilla]
    estancias: list[EstanciaSemilla]


def ruta_semilla() -> Path:
    """La ruta de la semilla: `RUTA_SEMILLA` si está definida, si no la del repo."""
    return Path(os.environ.get("RUTA_SEMILLA") or RUTA_POR_DEFECTO)


def cargar_semilla(ruta: Path | None = None) -> Semilla:
    """Lee la semilla y la valida contra el contrato. Falla si no encaja."""
    ruta = ruta or ruta_semilla()
    return Semilla.model_validate_json(ruta.read_text(encoding="utf-8"))
