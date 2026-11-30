"""Criterios 1, 5, 6, 7 y 8 de SPEC-003: habitación, ficha y roles."""

from app.contrato import Intervencion, ObjetoEstancia, Posicion
from tests.conftest import HUESPED, LIMPIEZA, MANTENIMIENTO, RECEPCION

CAMPOS_RESERVADOS = {"id", "origen", "zona_id", "situacion"}


def objeto_personal() -> ObjetoEstancia:
    return ObjetoEstancia(
        id="obj-botella",
        clase="botella",
        origen="personal",
        nivel="imprescindible",
        noche=True,
        zona_id="mesilla-derecha",
        posicion=Posicion(lateral="derecha", fondo="delante"),
        cx=0.8,
        cy=0.8,
        texto="mesilla derecha, delante a la derecha",
        situacion="en_su_sitio",
        nota=None,
        confirmado_en=None,
        confirmado_por=None,
    )


def con_un_objeto_personal(almacen) -> None:
    almacen.guardar_objetos(
        "est-demo", [*almacen.objetos("est-demo"), objeto_personal()]
    )


# --- Criterio 1: habitación ---


def test_habitacion_devuelve_zonas_pasos_riesgos_y_recorrido(cliente):
    respuesta = cliente.get("/habitaciones/214")

    assert respuesta.status_code == 200
    habitacion = respuesta.json()
    assert habitacion["nombre"] == "Habitación 214"
    assert [z["id"] for z in habitacion["zonas"]] == [
        "mesilla-derecha",
        "mesilla-izquierda",
        "escritorio",
        "lavabo",
    ]
    assert [p["id"] for p in habitacion["pasos"]] == ["entrada-cama", "cama-bano"]
    assert [r["id"] for r in habitacion["riesgos"]] == ["escalon-ducha", "puerta-bano"]
    assert [p["orden"] for p in habitacion["recorrido"]] == [1, 2, 3, 4, 5, 6]
    assert "objetos_hotel" not in habitacion


def test_habitacion_que_no_existe_da_404(cliente):
    respuesta = cliente.get("/habitaciones/999")

    assert respuesta.status_code == 404
    assert respuesta.json() == {"detail": "No existe la habitación 999."}


# --- Criterio 5: ficha de limpieza ---


def test_ficha_de_limpieza(cliente, almacen):
    con_un_objeto_personal(almacen)

    respuesta = cliente.get("/habitaciones/214/ficha", headers=LIMPIEZA)

    assert respuesta.status_code == 200
    ficha = respuesta.json()
    assert ficha["estancia_id"] == "est-demo"
    assert [o["id"] for o in ficha["objetos"]] == [
        "obj-mando",
        "obj-telefono",
        "obj-vaso",
        "obj-botella",
    ]
    for objeto in ficha["objetos"]:
        # Limpieza ve clase, nivel, zona y posición, también de lo personal.
        assert ObjetoEstancia.model_validate(objeto)
    botella = ficha["objetos"][3]
    assert botella["clase"] == "botella"
    assert botella["nivel"] == "imprescindible"
    assert botella["posicion"] == {"lateral": "derecha", "fondo": "delante"}
    assert [p["id"] for p in ficha["pasos"]] == ["entrada-cama", "cama-bano"]
    assert ficha["insignias"] == {
        "imprescindibles": 1,
        "pasos_despejados": 2,
        "avisar_antes": True,
    }
    assert ficha["no_tocar"] == []
    assert ficha["intervencion_abierta"] is None


def test_ficha_enseña_la_intervencion_abierta(cliente, almacen):
    almacen.guardar_intervencion(
        Intervencion(
            id="int-1",
            estancia_id="est-demo",
            rol="limpieza",
            fase="entrada",
            zonas=["mesilla-derecha"],
            zonas_capturadas=[],
            iniciada_en="2026-12-03T11:00:00+01:00",
            cerrada_en=None,
        )
    )

    ficha = cliente.get("/habitaciones/214/ficha", headers=LIMPIEZA).json()

    assert ficha["intervencion_abierta"]["id"] == "int-1"


# --- Criterio 6: ficha de mantenimiento ---


def test_mantenimiento_ve_lo_personal_solo_con_id_origen_zona_y_situacion(
    cliente, almacen
):
    con_un_objeto_personal(almacen)

    ficha = cliente.get("/habitaciones/214/ficha", headers=MANTENIMIENTO).json()

    *del_hotel, botella = ficha["objetos"]
    # Ni siquiera el `id` dice qué es: «obj-botella» sería la clase (SPEC-022).
    assert botella == {
        "id": "personal-1",
        "origen": "personal",
        "zona_id": "mesilla-derecha",
        "situacion": "en_su_sitio",
    }
    # Los del hotel llegan enteros.
    assert [ObjetoEstancia.model_validate(o).clase for o in del_hotel] == [
        "mando",
        "telefono",
        "vaso",
    ]
    assert [p["id"] for p in ficha["pasos"]] == ["entrada-cama", "cama-bano"]


def test_recepcion_tampoco_ve_el_detalle_de_lo_personal(cliente, almacen):
    con_un_objeto_personal(almacen)

    ficha = cliente.get("/habitaciones/214/ficha", headers=RECEPCION).json()

    assert set(ficha["objetos"][3]) == CAMPOS_RESERVADOS


# --- Criterio 7: ficha sin estancia ---


def test_ficha_sin_estancia_activa(cliente, almacen):
    estancia = almacen.estancia("est-demo")
    estancia.estado = "finalizada"
    almacen.guardar_estancia(estancia)

    respuesta = cliente.get("/habitaciones/214/ficha", headers=LIMPIEZA)

    assert respuesta.status_code == 200
    assert respuesta.json() == {
        "habitacion_id": "214",
        "estancia_id": None,
        "insignias": {
            "imprescindibles": 0,
            "pasos_despejados": 0,
            "avisar_antes": False,
        },
        "objetos": [],
        "pasos": [],
        "no_tocar": [],
        "intervencion_abierta": None,
    }


def test_ficha_de_una_habitacion_que_no_existe_da_404(cliente):
    assert cliente.get("/habitaciones/999/ficha", headers=LIMPIEZA).status_code == 404


# --- Criterio 8: roles ---


def test_ficha_sin_rol_da_401(cliente):
    respuesta = cliente.get("/habitaciones/214/ficha")

    assert respuesta.status_code == 401
    assert "rol" in respuesta.json()["detail"]


def test_ficha_con_un_rol_que_no_existe_da_401(cliente):
    respuesta = cliente.get("/habitaciones/214/ficha", headers={"X-Rol": "director"})

    assert respuesta.status_code == 401


def test_un_huesped_que_pide_la_ficha_recibe_403(cliente):
    respuesta = cliente.get("/habitaciones/214/ficha", headers=HUESPED)

    assert respuesta.status_code == 403
    assert respuesta.json()["detail"]


def test_endpoints_del_huesped_sin_rol_dan_401(cliente):
    assert cliente.get("/estancias/est-demo/estado").status_code == 401
    assert (
        cliente.post("/estancias/vincular", json={"codigo": "214001"}).status_code
        == 401
    )


def test_el_personal_no_puede_usar_los_endpoints_del_huesped(cliente):
    respuestas = [
        cliente.post(
            "/estancias/vincular", json={"codigo": "214001"}, headers=LIMPIEZA
        ),
        cliente.get("/estancias/est-demo/estado", headers=LIMPIEZA),
        cliente.delete("/estancias/est-demo/datos", headers=MANTENIMIENTO),
    ]

    assert [r.status_code for r in respuestas] == [403, 403, 403]
