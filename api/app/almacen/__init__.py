"""Persistencia de la API detrás de una interfaz. Ver `base.Almacen`."""

from app.almacen.base import Almacen, EstanciaGuardada
from app.almacen.memoria import AlmacenMemoria

__all__ = ["Almacen", "AlmacenMemoria", "EstanciaGuardada"]
