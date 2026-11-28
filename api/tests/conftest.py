from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from app.almacen import Almacen
from app.main import app

HUESPED = {"X-Rol": "huesped", "X-Codigo-Estancia": "214001"}
LIMPIEZA = {"X-Rol": "limpieza"}
MANTENIMIENTO = {"X-Rol": "mantenimiento"}
RECEPCION = {"X-Rol": "recepcion"}


@pytest.fixture
def cliente() -> Iterator[TestClient]:
    """La API recién arrancada: cada prueba empieza con la semilla."""
    with TestClient(app) as cliente:
        yield cliente


@pytest.fixture
def almacen(cliente: TestClient) -> Almacen:
    """El almacén de la API en marcha, para preparar casos que la semilla no trae."""
    return app.state.almacen
