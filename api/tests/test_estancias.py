"""Criterios 2, 3, 4, 9, 10 y 11 de SPEC-003: la estancia del huésped."""

from datetime import datetime

from app.contrato import Aviso, Estado, Estancia, Ficha, Habitacion
from tests.conftest import HUESPED, LIMPIEZA
from tests.test_habitaciones import con_un_objeto_personal

# --- Criterio 2: vincular ---


def test_vincular_devuelve_la_estancia_y_la_habitacion(cliente):
    respuesta = cliente.post(
        "/estancias/vincular", json={"codigo": "214001"}, headers={"X-Rol": "huesped"}
    )

    assert respuesta.status_code == 200
    cuerpo = respuesta.json()
    assert Estancia.model_validate(cuerpo["estancia"]).id == "est-demo"
    assert cuerpo["estancia"]["estado"] == "activa"
    assert Habitacion.model_validate(cuerpo["habitacion"]).id == "214"


def test_vincular_acepta_el_codigo_con_espacios_alrededor(cliente):
    respuesta = cliente.post(
        "/estancias/vincular", json={"codigo": " 214001 "}, headers=HUESPED
    )

    assert respuesta.status_code == 200


def test_vincular_una_estancia_reservada(cliente):
    respuesta = cliente.post(
        "/estancias/vincular", json={"codigo": "214002"}, headers=HUESPED
    )

    assert respuesta.status_code == 200
    assert respuesta.json()["estancia"]["id"] == "est-vuelta"


def test_vincular_con_un_codigo_que_no_existe_da_404_con_una_frase(cliente):
    respuesta = cliente.post(
        "/estancias/vincular", json={"codigo": "999999"}, headers=HUESPED
    )

    assert respuesta.status_code == 404
    assert respuesta.json() == {
        "detail": "Ese código no corresponde a ninguna estancia. "
        "Revísalo y vuelve a escribirlo."
    }


def test_vincular_una_estancia_finalizada_da_410(cliente, almacen):
    estancia = almacen.estancia("est-demo")
    estancia.estado = "finalizada"
    almacen.guardar_estancia(estancia)

    respuesta = cliente.post(
        "/estancias/vincular", json={"codigo": "214001"}, headers=HUESPED
    )

    assert respuesta.status_code == 410
    assert respuesta.json()["detail"].startswith("Esa estancia ya ha terminado.")


def test_vincular_rechaza_campos_de_mas(cliente):
    respuesta = cliente.post(
        "/estancias/vincular",
        json={"codigo": "214001", "color": "rojo"},
        headers=HUESPED,
    )

    assert respuesta.status_code == 422


# --- Criterio 3: el código no se filtra ---


def claves(valor) -> set[str]:
    """Todas las claves de un JSON, a cualquier profundidad."""
    if isinstance(valor, dict):
        return set(valor) | {c for v in valor.values() for c in claves(v)}
    if isinstance(valor, list):
        return {c for v in valor for c in claves(v)}
    return set()


def test_ninguna_respuesta_incluye_el_codigo(cliente, almacen):
    con_un_objeto_personal(almacen)
    respuestas = [
        cliente.get("/habitaciones/214"),
        cliente.post("/estancias/vincular", json={"codigo": "214001"}, headers=HUESPED),
        cliente.get("/estancias/est-demo/estado", headers=HUESPED),
        cliente.put(
            "/estancias/est-demo/consentimiento",
            json={"aceptado": True, "guardar_perfil": False},
            headers=HUESPED,
        ),
        cliente.get("/habitaciones/214/ficha", headers=LIMPIEZA),
        cliente.get("/habitaciones/214/ficha", headers={"X-Rol": "mantenimiento"}),
        cliente.get("/habitaciones/214/ficha", headers={"X-Rol": "recepcion"}),
    ]

    for respuesta in respuestas:
        assert respuesta.status_code == 200, respuesta.url
        assert "codigo" not in claves(respuesta.json()), respuesta.url
        assert "perfil" not in claves(respuesta.json()), respuesta.url
        assert "214001" not in respuesta.text, respuesta.url


# --- Criterio 4: estado del huésped ---


def test_estado_devuelve_los_objetos_del_hotel_con_su_texto(cliente):
    respuesta = cliente.get("/estancias/est-demo/estado", headers=HUESPED)

    assert respuesta.status_code == 200
    estado = Estado.model_validate(respuesta.json())
    assert estado.estancia_id == "est-demo"
    assert estado.habitacion_id == "214"
    assert estado.resumen_voz == "Habitación 214. Preparada."
    assert estado.ultima_intervencion is None
    assert [(o.clase, o.origen, o.texto) for o in estado.objetos] == [
        ("mando", "hotel", "mesilla derecha, delante a la izquierda"),
        ("telefono", "hotel", "escritorio, a la izquierda"),
        ("vaso", "hotel", "lavabo, detrás a la derecha"),
    ]


def test_estado_con_otro_codigo_da_403(cliente):
    respuesta = cliente.get(
        "/estancias/est-demo/estado",
        headers={"X-Rol": "huesped", "X-Codigo-Estancia": "214002"},
    )

    assert respuesta.status_code == 403
    assert respuesta.json()["detail"]


def test_estado_sin_codigo_da_403(cliente):
    respuesta = cliente.get("/estancias/est-demo/estado", headers={"X-Rol": "huesped"})

    assert respuesta.status_code == 403


def test_estado_de_una_estancia_que_no_existe_da_404(cliente):
    respuesta = cliente.get("/estancias/no-existe/estado", headers=HUESPED)

    assert respuesta.status_code == 404


# --- Criterio 9: consentimiento ---


def test_consentimiento_se_guarda_con_su_fecha(cliente):
    respuesta = cliente.put(
        "/estancias/est-demo/consentimiento",
        json={"aceptado": True, "guardar_perfil": False},
        headers=HUESPED,
    )

    assert respuesta.status_code == 200
    estancia = Estancia.model_validate(respuesta.json())
    assert estancia.consentimiento.aceptado is True
    assert estancia.consentimiento.guardar_perfil is False
    # ISO 8601 con zona horaria.
    assert datetime.fromisoformat(estancia.consentimiento.fecha).tzinfo is not None

    # Y queda guardado: vincular de nuevo lo devuelve.
    vinculada = cliente.post(
        "/estancias/vincular", json={"codigo": "214001"}, headers=HUESPED
    ).json()
    assert vinculada["estancia"]["consentimiento"] == respuesta.json()["consentimiento"]


def test_consentimiento_de_otra_estancia_da_403(cliente):
    respuesta = cliente.put(
        "/estancias/est-vuelta/consentimiento",
        json={"aceptado": True, "guardar_perfil": True},
        headers=HUESPED,
    )

    assert respuesta.status_code == 403


# --- Criterio 10: borrar mis datos ---


def test_borrar_mis_datos(cliente, almacen):
    con_un_objeto_personal(almacen)
    objetos = almacen.objetos("est-demo")
    objetos[0] = objetos[0].model_copy(
        update={"zona_id": "escritorio", "situacion": "en_su_sitio"}
    )
    almacen.guardar_objetos("est-demo", objetos)
    almacen.guardar_aviso(
        Aviso(
            id="av-1",
            estancia_id="est-demo",
            fecha="2026-12-03T11:42:00+01:00",
            tipo="intervencion_cerrada",
            texto="Limpieza terminada a las 11:42. Todo en su sitio.",
            se_puede_deshacer=False,
        )
    )

    respuesta = cliente.delete("/estancias/est-demo/datos", headers=HUESPED)

    assert respuesta.status_code == 204
    assert respuesta.content == b""
    assert almacen.estancia("est-demo").perfil is None
    assert almacen.avisos("est-demo") == []
    objetos = almacen.objetos("est-demo")
    assert [o.origen for o in objetos] == ["hotel", "hotel", "hotel"]
    mando = objetos[0]
    assert mando.zona_id == "mesilla-derecha"
    assert mando.situacion == "sin_confirmar"
    # Sin perfil, la ficha se queda sin insignias.
    ficha = Ficha.model_validate(
        cliente.get("/habitaciones/214/ficha", headers=LIMPIEZA).json()
    )
    assert ficha.insignias.imprescindibles == 0
    assert ficha.insignias.avisar_antes is False


def test_borrar_los_datos_de_otra_estancia_da_403(cliente, almacen):
    respuesta = cliente.delete("/estancias/est-vuelta/datos", headers=HUESPED)

    assert respuesta.status_code == 403
    assert almacen.estancia("est-vuelta") is not None


# --- Criterio 11: reiniciar ---


def test_reiniciar_deja_todo_como_recien_arrancado(cliente):
    def foto():
        return (
            cliente.get("/habitaciones/214/ficha", headers=LIMPIEZA).json(),
            cliente.get("/estancias/est-demo/estado", headers=HUESPED).json(),
            cliente.post(
                "/estancias/vincular", json={"codigo": "214001"}, headers=HUESPED
            ).json(),
        )

    al_arrancar = foto()
    cliente.put(
        "/estancias/est-demo/consentimiento",
        json={"aceptado": True, "guardar_perfil": True},
        headers=HUESPED,
    )
    cliente.delete("/estancias/est-demo/datos", headers=HUESPED)
    assert foto() != al_arrancar

    respuesta = cliente.post("/dev/reiniciar")

    assert respuesta.status_code == 204
    assert foto() == al_arrancar
