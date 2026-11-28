"""Los tipos de la web y los modelos de la API cubren el contrato con los mismos nombres.

Lee web/src/contrato/tipos.ts, que tiene un campo por línea, y compara cada
interfaz con el modelo Pydantic del mismo nombre en app/contrato.py.
"""

import inspect
import re
from pathlib import Path

import pytest

from app import contrato

TIPOS_TS = Path(__file__).resolve().parents[2] / "web" / "src" / "contrato" / "tipos.ts"

INTERFAZ = re.compile(r"^export interface (\w+) \{\n(.*?)^\}", re.MULTILINE | re.DOTALL)
CAMPO = re.compile(r"^  (\w+)\??:", re.MULTILINE)


def interfaces_ts() -> dict[str, set[str]]:
    texto = TIPOS_TS.read_text(encoding="utf-8")
    return {
        nombre: set(CAMPO.findall(cuerpo)) for nombre, cuerpo in INTERFAZ.findall(texto)
    }


def modelos_py() -> dict[str, set[str]]:
    return {
        nombre: set(clase.model_fields)
        for nombre, clase in inspect.getmembers(contrato, inspect.isclass)
        if issubclass(clase, contrato.Modelo) and clase is not contrato.Modelo
    }


def test_los_dos_lados_tienen_los_mismos_tipos():
    assert sorted(interfaces_ts()) == sorted(modelos_py())


@pytest.mark.parametrize("nombre", sorted(modelos_py()))
def test_mismos_campos(nombre):
    assert interfaces_ts().get(nombre) == modelos_py()[nombre]


def test_cubre_los_tipos_del_contrato():
    tipos = interfaces_ts()
    for nombre in [
        "Posicion",
        "Habitacion",
        "Zona",
        "Paso",
        "Riesgo",
        "PasoRecorrido",
        "Estancia",
        "Perfil",
        "ObjetoPerfil",
        "ObjetoEstancia",
        "Deteccion",
        "Intervencion",
        "ItemChecklist",
        "PasoChecklist",
        "Checklist",
        "Aviso",
        "Estado",
        "Ficha",
    ]:
        assert nombre in tipos
