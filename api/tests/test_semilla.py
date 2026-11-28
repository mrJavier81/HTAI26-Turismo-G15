import json

import pytest
from pydantic import ValidationError

from app.contrato import Estancia, Habitacion
from app.semilla import cargar_semilla, ruta_semilla


def test_la_semilla_encaja_con_el_contrato():
    semilla = cargar_semilla()

    habitacion = semilla.habitaciones[0]
    assert habitacion.id == "214"
    assert [z.id for z in habitacion.zonas] == [
        "mesilla-derecha",
        "mesilla-izquierda",
        "escritorio",
        "lavabo",
    ]
    assert [o.clase for o in habitacion.objetos_hotel] == ["mando", "telefono", "vaso"]

    codigos = {e.id: e.codigo for e in semilla.estancias}
    assert codigos == {"est-demo": "214001", "est-vuelta": "214002"}


def test_sin_los_campos_de_la_semilla_queda_el_tipo_del_contrato():
    semilla = cargar_semilla()

    habitacion = semilla.habitaciones[0].model_dump(exclude={"objetos_hotel"})
    estancia = semilla.estancias[0].model_dump(exclude={"codigo", "perfil"})

    assert Habitacion.model_validate(habitacion).id == "214"
    assert Estancia.model_validate(estancia).id == "est-demo"


def test_una_semilla_con_campos_de_mas_no_carga(tmp_path):
    datos = json.loads(ruta_semilla().read_text(encoding="utf-8"))
    datos["habitaciones"][0]["zonas"][0]["color"] = "rojo"
    ruta = tmp_path / "semilla.json"
    ruta.write_text(json.dumps(datos), encoding="utf-8")

    with pytest.raises(ValidationError):
        cargar_semilla(ruta)
