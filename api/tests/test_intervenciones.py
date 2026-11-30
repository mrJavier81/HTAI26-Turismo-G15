"""Criterios de aceptación de SPEC-005: la API de intervenciones.

Cada prueba lleva el número del criterio que comprueba. La lógica pura tiene
sus propias pruebas en test_intervencion_dominio.py.
"""

import re

import pytest

from app.contrato import Aviso, Checklist, Estado, Intervencion, RespuestaCerrar
from tests.conftest import HUESPED, LIMPIEZA, MANTENIMIENTO, RECEPCION

ZONAS = ["mesilla-derecha", "mesilla-izquierda", "escritorio", "lavabo"]
PASOS = ["entrada-cama", "cama-bano"]


def det(clase: str, cx: float, cy: float, confianza: float = 0.9) -> dict:
    lateral = "izquierda" if cx < 1 / 3 else "centro" if cx < 2 / 3 else "derecha"
    fondo = "detras" if cy < 1 / 3 else "centro" if cy < 2 / 3 else "delante"
    return {
        "clase": clase,
        "confianza": confianza,
        "posicion": {"lateral": lateral, "fondo": fondo},
        "cx": cx,
        "cy": cy,
    }


# Lo que hay en la habitación en la captura de entrada: los tres objetos del
# hotel en su sitio por defecto, y la botella y el cepillo del huésped.
ENTRADA = {
    "mesilla-derecha": [det("mando", 0.2, 0.8), det("botella", 0.8, 0.8)],
    "mesilla-izquierda": [],
    "escritorio": [det("telefono", 0.2, 0.5)],
    "lavabo": [det("vaso", 0.8, 0.2), det("cepillo", 0.2, 0.5)],
}


# --- Ayudas para recorrer el bucle ---


def abrir(cliente, headers=LIMPIEZA, **cuerpo) -> str:
    respuesta = cliente.post(
        "/estancias/est-demo/intervenciones", json=cuerpo, headers=headers
    )
    assert respuesta.status_code == 201, respuesta.text
    return respuesta.json()["id"]


def capturar(cliente, id: str, fase: str, capturas: dict, headers=LIMPIEZA):
    respuesta = None
    for zona_id, detecciones in capturas.items():
        respuesta = cliente.put(
            f"/intervenciones/{id}/{fase}/{zona_id}",
            json={"detecciones": detecciones},
            headers=headers,
        )
        assert respuesta.status_code == 200, respuesta.text
    return respuesta.json()


def fijar(cliente, id: str, headers=LIMPIEZA) -> dict:
    respuesta = cliente.post(f"/intervenciones/{id}/entrada/fijar", headers=headers)
    assert respuesta.status_code == 200, respuesta.text
    return respuesta.json()


def despejar_pasos(cliente, id: str) -> dict:
    for paso_id in PASOS:
        respuesta = cliente.put(
            f"/intervenciones/{id}/pasos/{paso_id}",
            json={"despejado": True, "obstaculos": []},
            headers=LIMPIEZA,
        )
        assert respuesta.status_code == 200, respuesta.text
    return respuesta.json()


def confirmar(cliente, id: str, objeto_id: str, tipo="hecho", **extra):
    return cliente.post(
        f"/intervenciones/{id}/confirmaciones",
        json={"objeto_id": objeto_id, "tipo": tipo, **extra},
        headers=LIMPIEZA,
    )


def en_salida(cliente) -> str:
    """Una intervención con la referencia fijada desde ENTRADA."""
    id = abrir(cliente)
    capturar(cliente, id, "entrada", ENTRADA)
    fijar(cliente, id)
    return id


def estados(checklist: dict) -> dict[str, str]:
    return {item["objeto_id"]: item["estado"] for item in checklist["items"]}


def objetos(almacen) -> dict:
    return {o.id: o for o in almacen.objetos("est-demo")}


# --- Criterio 1: abrir ---


def test_abrir_devuelve_201_en_entrada_con_todas_las_zonas(cliente):
    respuesta = cliente.post(
        "/estancias/est-demo/intervenciones", json={}, headers=LIMPIEZA
    )

    assert respuesta.status_code == 201
    intervencion = Intervencion.model_validate(respuesta.json())
    assert intervencion.fase == "entrada"
    assert intervencion.rol == "limpieza"
    assert intervencion.zonas == ZONAS
    assert intervencion.zonas_capturadas == []
    assert intervencion.cerrada_en is None


def test_abrir_sin_cuerpo_tambien_cubre_todas_las_zonas(cliente):
    respuesta = cliente.post("/estancias/est-demo/intervenciones", headers=LIMPIEZA)

    assert respuesta.status_code == 201
    assert respuesta.json()["zonas"] == ZONAS


def test_abrir_con_zonas_cubre_solo_esas(cliente):
    respuesta = cliente.post(
        "/estancias/est-demo/intervenciones",
        json={"zonas": ["lavabo", "escritorio"]},
        headers=MANTENIMIENTO,
    )

    assert respuesta.status_code == 201
    assert respuesta.json()["zonas"] == ["escritorio", "lavabo"]
    assert respuesta.json()["rol"] == "mantenimiento"


def test_abrir_con_una_zona_que_no_existe_da_404(cliente):
    respuesta = cliente.post(
        "/estancias/est-demo/intervenciones", json={"zonas": ["sofa"]}, headers=LIMPIEZA
    )

    assert respuesta.status_code == 404


def test_abrir_en_una_estancia_que_no_existe_da_404(cliente):
    respuesta = cliente.post("/estancias/no-existe/intervenciones", headers=LIMPIEZA)

    assert respuesta.status_code == 404


def test_abrir_en_una_estancia_que_no_esta_activa_da_409(cliente):
    respuesta = cliente.post("/estancias/est-vuelta/intervenciones", headers=LIMPIEZA)

    assert respuesta.status_code == 409
    # El nombre de la app, tal como se ve en la web (SPEC-029).
    assert respuesta.json()["detail"] == (
        "Esta estancia no está activa: no hay nada que revisar con MiSiX."
    )


def test_la_ficha_muestra_la_intervencion_abierta(cliente):
    id = abrir(cliente)

    ficha = cliente.get("/habitaciones/214/ficha", headers=LIMPIEZA).json()

    assert ficha["intervencion_abierta"]["id"] == id


# --- Criterio 2: reanudar ---


def test_reanudar_devuelve_200_con_la_abierta(cliente):
    id = abrir(cliente)
    capturar(cliente, id, "entrada", {"lavabo": []})

    respuesta = cliente.post(
        "/estancias/est-demo/intervenciones", json={}, headers=LIMPIEZA
    )

    assert respuesta.status_code == 200
    assert respuesta.json()["id"] == id
    assert respuesta.json()["zonas_capturadas"] == ["lavabo"]


# --- Criterio 3: roles ---


@pytest.mark.parametrize("headers", [HUESPED, RECEPCION])
def test_huesped_y_recepcion_no_pueden_abrir(cliente, headers):
    respuesta = cliente.post(
        "/estancias/est-demo/intervenciones", json={}, headers=headers
    )

    assert respuesta.status_code == 403


@pytest.mark.parametrize("headers", [HUESPED, RECEPCION])
def test_huesped_y_recepcion_no_pueden_usar_ninguna_ruta(cliente, headers):
    id = en_salida(cliente)
    rutas = [
        ("put", f"/intervenciones/{id}/entrada/lavabo", {"detecciones": []}),
        ("post", f"/intervenciones/{id}/entrada/fijar", None),
        ("put", f"/intervenciones/{id}/salida/lavabo", {"detecciones": []}),
        ("put", f"/intervenciones/{id}/pasos/cama-bano", {"despejado": True, "obstaculos": []}),
        ("post", f"/intervenciones/{id}/confirmaciones", {"objeto_id": "obj-vaso", "tipo": "hecho"}),
        ("get", f"/intervenciones/{id}/checklist", None),
        ("post", f"/intervenciones/{id}/cerrar", {"motivos": {}}),
    ]  # fmt: skip

    for metodo, ruta, cuerpo in rutas:
        kwargs = {"headers": headers}
        if cuerpo is not None:
            kwargs["json"] = cuerpo
        assert getattr(cliente, metodo)(ruta, **kwargs).status_code == 403, ruta


def test_sin_rol_da_401(cliente):
    respuesta = cliente.post("/estancias/est-demo/intervenciones", json={})

    assert respuesta.status_code == 401


# --- Criterio 4: entrada por zona ---


def test_entrada_guarda_la_zona_en_capturadas(cliente):
    id = abrir(cliente)

    intervencion = capturar(
        cliente, id, "entrada", {"mesilla-derecha": ENTRADA["mesilla-derecha"]}
    )

    assert intervencion["zonas_capturadas"] == ["mesilla-derecha"]
    assert intervencion["fase"] == "entrada"


def test_repetir_la_entrada_sustituye_las_detecciones(cliente, almacen):
    id = abrir(cliente)
    capturar(cliente, id, "entrada", ENTRADA)

    # Se repite la mesilla sin el mando: al fijar, el mando no estaba.
    intervencion = capturar(
        cliente, id, "entrada", {"mesilla-derecha": [det("botella", 0.8, 0.8)]}
    )
    fijar(cliente, id)

    assert intervencion["zonas_capturadas"].count("mesilla-derecha") == 1
    assert objetos(almacen)["obj-mando"].situacion == "no_estaba"


def test_entrada_en_una_zona_que_no_existe_da_404(cliente):
    id = abrir(cliente)

    respuesta = cliente.put(
        f"/intervenciones/{id}/entrada/sofa", json={"detecciones": []}, headers=LIMPIEZA
    )

    assert respuesta.status_code == 404


def test_entrada_en_una_zona_fuera_de_la_intervencion_da_404(cliente):
    id = abrir(cliente, MANTENIMIENTO, zonas=["lavabo"])

    respuesta = cliente.put(
        f"/intervenciones/{id}/entrada/escritorio",
        json={"detecciones": []},
        headers=MANTENIMIENTO,
    )

    assert respuesta.status_code == 404


def test_una_intervencion_que_no_existe_da_404(cliente):
    respuesta = cliente.get("/intervenciones/int-nada/checklist", headers=LIMPIEZA)

    assert respuesta.status_code == 404


# --- Criterio 5: sin imágenes ---


def test_una_captura_con_foto_da_422(cliente):
    id = abrir(cliente)

    respuesta = cliente.put(
        f"/intervenciones/{id}/entrada/lavabo",
        json={"detecciones": [], "foto": "data:image/jpeg;base64,AAAA"},
        headers=LIMPIEZA,
    )

    assert respuesta.status_code == 422


def test_una_deteccion_con_un_campo_de_mas_da_422(cliente):
    id = abrir(cliente)

    respuesta = cliente.put(
        f"/intervenciones/{id}/entrada/lavabo",
        json={"detecciones": [{**det("vaso", 0.8, 0.2), "recorte": "AAAA"}]},
        headers=LIMPIEZA,
    )

    assert respuesta.status_code == 422


@pytest.mark.parametrize(
    ("metodo", "ruta", "cuerpo"),
    [
        ("post", "/estancias/est-demo/intervenciones", {"foto": "AAAA"}),
        ("put", "/intervenciones/{id}/salida/lavabo", {"detecciones": [], "foto": "A"}),
        ("put", "/intervenciones/{id}/pasos/cama-bano", {"despejado": True, "obstaculos": [], "foto": "A"}),
        ("post", "/intervenciones/{id}/confirmaciones", {"objeto_id": "obj-vaso", "tipo": "hecho", "foto": "A"}),
        ("post", "/intervenciones/{id}/cerrar", {"motivos": {}, "foto": "A"}),
    ],
)  # fmt: skip
def test_ningun_cuerpo_acepta_campos_fuera_del_contrato(cliente, metodo, ruta, cuerpo):
    id = en_salida(cliente)

    respuesta = getattr(cliente, metodo)(
        ruta.format(id=id), json=cuerpo, headers=LIMPIEZA
    )

    assert respuesta.status_code == 422


def test_fijar_no_tiene_cuerpo_y_rechaza_campos(cliente):
    id = abrir(cliente)
    capturar(cliente, id, "entrada", ENTRADA)

    con_foto = cliente.post(
        f"/intervenciones/{id}/entrada/fijar", json={"foto": "A"}, headers=LIMPIEZA
    )
    vacio = cliente.post(
        f"/intervenciones/{id}/entrada/fijar", json={}, headers=LIMPIEZA
    )

    assert con_foto.status_code == 422
    assert vacio.status_code == 200


# --- Criterio 6: fijar con zonas pendientes ---


def test_fijar_con_zonas_sin_capturar_da_409_y_dice_cuales(cliente):
    id = abrir(cliente)
    capturar(cliente, id, "entrada", {"mesilla-derecha": [], "lavabo": []})

    respuesta = cliente.post(f"/intervenciones/{id}/entrada/fijar", headers=LIMPIEZA)

    assert respuesta.status_code == 409
    detalle = respuesta.json()["detail"]
    assert "mesilla izquierda" in detalle
    assert "escritorio" in detalle
    assert "lavabo" not in detalle
    intervencion = cliente.post(
        "/estancias/est-demo/intervenciones", headers=LIMPIEZA
    ).json()
    assert intervencion["fase"] == "entrada"


# --- Criterio 7: fijar ---


def test_fijar_mueve_la_referencia_de_un_objeto_que_ya_estaba(cliente, almacen):
    id = abrir(cliente)
    capturar(
        cliente,
        id,
        "entrada",
        {**ENTRADA, "mesilla-derecha": [], "escritorio": [
            det("telefono", 0.2, 0.5), det("mando", 0.8, 0.2)
        ]},
    )  # fmt: skip

    fijar(cliente, id)

    mando = objetos(almacen)["obj-mando"]
    assert mando.zona_id == "escritorio"
    assert mando.posicion.model_dump() == {"lateral": "derecha", "fondo": "detras"}
    assert mando.texto == "escritorio, detrás a la derecha"


def test_fijar_crea_los_personales_con_el_nivel_del_perfil(cliente, almacen):
    en_salida(cliente)

    botella = objetos(almacen)["obj-botella"]
    cepillo = objetos(almacen)["obj-cepillo"]
    assert (botella.origen, botella.nivel, botella.noche) == (
        "personal",
        "imprescindible",
        True,
    )
    assert botella.zona_id == "mesilla-derecha"
    assert (cepillo.origen, cepillo.nivel) == ("personal", "importante")


def test_fijar_sin_perfil_crea_los_personales_importantes(cliente, almacen):
    estancia = almacen.estancia("est-demo")
    estancia.perfil = None
    almacen.guardar_estancia(estancia)

    en_salida(cliente)

    assert objetos(almacen)["obj-botella"].nivel == "importante"


def test_fijar_deja_en_no_estaba_lo_que_no_se_ha_visto(cliente, almacen):
    id = abrir(cliente)
    capturar(cliente, id, "entrada", {**ENTRADA, "escritorio": []})

    checklist = fijar(cliente, id)

    assert objetos(almacen)["obj-telefono"].situacion == "no_estaba"
    assert "obj-telefono" not in estados(checklist)


def test_fijar_pasa_a_salida_con_todo_pendiente(cliente):
    id = abrir(cliente)
    capturar(cliente, id, "entrada", ENTRADA)

    checklist = Checklist.model_validate(fijar(cliente, id))

    assert checklist.intervencion.fase == "salida"
    assert checklist.intervencion.zonas_capturadas == []
    assert {i.objeto_id for i in checklist.items} == {
        "obj-mando",
        "obj-telefono",
        "obj-vaso",
        "obj-botella",
        "obj-cepillo",
    }
    assert {i.estado for i in checklist.items} == {"pendiente"}
    assert {p.estado for p in checklist.pasos} == {"pendiente"}
    assert checklist.puede_cerrar is False


def test_fijar_dos_veces_da_409(cliente):
    id = en_salida(cliente)

    respuesta = cliente.post(f"/intervenciones/{id}/entrada/fijar", headers=LIMPIEZA)

    assert respuesta.status_code == 409


def test_el_checklist_en_entrada_da_409(cliente):
    id = abrir(cliente)

    respuesta = cliente.get(f"/intervenciones/{id}/checklist", headers=LIMPIEZA)

    assert respuesta.status_code == 409


def test_la_salida_en_fase_de_entrada_da_409(cliente):
    id = abrir(cliente)

    respuesta = cliente.put(
        f"/intervenciones/{id}/salida/lavabo",
        json={"detecciones": []},
        headers=LIMPIEZA,
    )

    assert respuesta.status_code == 409


def test_la_entrada_en_fase_de_salida_da_409(cliente):
    id = en_salida(cliente)

    respuesta = cliente.put(
        f"/intervenciones/{id}/entrada/lavabo",
        json={"detecciones": []},
        headers=LIMPIEZA,
    )

    assert respuesta.status_code == 409


# --- Criterio 8: salida por zona ---


def test_salida_devuelve_el_checklist_recalculado(cliente):
    id = en_salida(cliente)

    checklist = capturar(
        cliente, id, "salida", {"mesilla-derecha": [det("botella", 0.8, 0.8)]}
    )

    assert checklist["intervencion"]["zonas_capturadas"] == ["mesilla-derecha"]
    assert estados(checklist) == {
        "obj-mando": "falta",
        "obj-botella": "ok",
        "obj-telefono": "pendiente",
        "obj-vaso": "pendiente",
        "obj-cepillo": "pendiente",
    }


def test_el_checklist_se_puede_consultar(cliente):
    id = en_salida(cliente)
    capturar(cliente, id, "salida", {"lavabo": ENTRADA["lavabo"]})

    respuesta = cliente.get(f"/intervenciones/{id}/checklist", headers=LIMPIEZA)

    assert respuesta.status_code == 200
    assert estados(respuesta.json())["obj-vaso"] == "ok"


# --- Criterio 9: zona de paso ---


def test_un_paso_despejado(cliente):
    id = en_salida(cliente)

    respuesta = cliente.put(
        f"/intervenciones/{id}/pasos/cama-bano",
        json={"despejado": True, "obstaculos": []},
        headers=LIMPIEZA,
    )

    assert respuesta.status_code == 200
    pasos = {p["paso_id"]: p for p in respuesta.json()["pasos"]}
    assert pasos["cama-bano"]["estado"] == "despejado"
    assert pasos["entrada-cama"]["estado"] == "pendiente"


def test_un_paso_con_obstaculos(cliente):
    id = en_salida(cliente)

    respuesta = cliente.put(
        f"/intervenciones/{id}/pasos/cama-bano",
        json={"despejado": False, "obstaculos": ["maleta"]},
        headers=LIMPIEZA,
    )

    paso = {p["paso_id"]: p for p in respuesta.json()["pasos"]}["cama-bano"]
    assert paso["estado"] == "obstaculo"
    assert paso["obstaculos"] == ["maleta"]


def test_spec021_1_una_silla_en_el_paso_da_la_instruccion(cliente):
    id = en_salida(cliente)

    respuesta = cliente.put(
        f"/intervenciones/{id}/pasos/cama-bano",
        json={"despejado": False, "obstaculos": ["silla"]},
        headers=LIMPIEZA,
    )

    pasos = {p["paso_id"]: p for p in respuesta.json()["pasos"]}
    assert pasos["cama-bano"]["estado"] == "obstaculo"
    assert pasos["cama-bano"]["instruccion"] == (
        "Hay una silla en el paso de la cama al baño. Apártala y repite la foto."
    )
    assert pasos["entrada-cama"]["instruccion"] is None


def test_spec021_2_y_4_la_silla_bloquea_hasta_repetir_la_foto(cliente):
    id = en_salida(cliente)
    capturar(cliente, id, "salida", ENTRADA)
    despejar_pasos(cliente, id)
    cliente.put(
        f"/intervenciones/{id}/pasos/cama-bano",
        json={"despejado": False, "obstaculos": ["silla"]},
        headers=LIMPIEZA,
    )

    bloqueada = cliente.post(
        f"/intervenciones/{id}/cerrar", json={"motivos": {}}, headers=LIMPIEZA
    )
    assert bloqueada.status_code == 409
    assert bloqueada.json()["bloqueos"] == [
        "Hay una silla en el paso de la cama al baño."
    ]

    # Se aparta la silla y se repite la foto.
    repetida = cliente.put(
        f"/intervenciones/{id}/pasos/cama-bano",
        json={"despejado": True, "obstaculos": []},
        headers=LIMPIEZA,
    )
    paso = {p["paso_id"]: p for p in repetida.json()["pasos"]}["cama-bano"]
    assert (paso["estado"], paso["instruccion"]) == ("despejado", None)
    assert repetida.json()["puede_cerrar"] is True

    cerrada = cliente.post(
        f"/intervenciones/{id}/cerrar", json={"motivos": {}}, headers=LIMPIEZA
    )
    assert cerrada.status_code == 200, cerrada.text


def test_un_paso_que_no_existe_da_404(cliente):
    id = en_salida(cliente)

    respuesta = cliente.put(
        f"/intervenciones/{id}/pasos/pasillo",
        json={"despejado": True, "obstaculos": []},
        headers=LIMPIEZA,
    )

    assert respuesta.status_code == 404


# --- Criterio 10: confirmar ---


def test_confirmar_hecho(cliente):
    id = en_salida(cliente)

    respuesta = confirmar(cliente, id, "obj-mando")

    assert respuesta.status_code == 200
    assert estados(respuesta.json())["obj-mando"] == "hecho"


def test_confirmar_justificado(cliente):
    id = en_salida(cliente)

    respuesta = confirmar(
        cliente,
        id,
        "obj-vaso",
        "justificado",
        motivo="retirado_para_lavar",
        nueva_zona_id=None,
    )

    assert respuesta.status_code == 200
    vaso = next(i for i in respuesta.json()["items"] if i["objeto_id"] == "obj-vaso")
    assert vaso["estado"] == "justificado"
    assert vaso["motivo"] == "retirado_para_lavar"


def test_justificado_acepta_una_nota(cliente):
    id = en_salida(cliente)

    respuesta = confirmar(
        cliente,
        id,
        "obj-telefono",
        "justificado",
        motivo="en_reparacion",
        nueva_zona_id=None,
        nota="vuelve mañana",
    )

    assert respuesta.status_code == 200, respuesta.text
    assert estados(respuesta.json())["obj-telefono"] == "justificado"
    assert all("nota" in item for item in respuesta.json()["items"])


def test_justificado_con_una_nota_de_mas_de_80_caracteres_da_422(cliente):
    id = en_salida(cliente)

    respuesta = confirmar(
        cliente,
        id,
        "obj-telefono",
        "justificado",
        motivo="en_reparacion",
        nueva_zona_id=None,
        nota="x" * 81,
    )

    assert respuesta.status_code == 422


def test_justificado_sin_motivo_da_422(cliente):
    id = en_salida(cliente)

    respuesta = confirmar(cliente, id, "obj-vaso", "justificado", nueva_zona_id=None)

    assert respuesta.status_code == 422


def test_confirmar_un_objeto_que_no_esta_en_el_checklist_da_404(cliente):
    id = en_salida(cliente)

    assert confirmar(cliente, id, "obj-nada").status_code == 404


def test_justificado_a_una_zona_que_no_existe_da_404(cliente):
    id = en_salida(cliente)

    respuesta = confirmar(
        cliente,
        id,
        "obj-vaso",
        "justificado",
        motivo="sustituido",
        nueva_zona_id="sofa",
    )

    assert respuesta.status_code == 404


# --- Criterio 11: cierre bloqueado ---


def test_cerrar_sin_poder_da_409_con_bloqueos_y_no_cambia_nada(cliente, almacen):
    id = en_salida(cliente)
    antes = almacen.objetos("est-demo")

    respuesta = cliente.post(
        f"/intervenciones/{id}/cerrar", json={"motivos": {}}, headers=LIMPIEZA
    )

    assert respuesta.status_code == 409
    cuerpo = respuesta.json()
    assert cuerpo["detail"]
    assert len(cuerpo["bloqueos"]) == 3  # la botella y las dos zonas de paso
    assert almacen.objetos("est-demo") == antes
    assert almacen.intervencion(id).fase == "salida"
    assert almacen.avisos("est-demo") == []


def test_cerrar_con_importantes_sin_motivo_da_409(cliente):
    id = en_salida(cliente)
    capturar(cliente, id, "salida", {"mesilla-derecha": ENTRADA["mesilla-derecha"]})
    despejar_pasos(cliente, id)

    respuesta = cliente.post(
        f"/intervenciones/{id}/cerrar", json={"motivos": {}}, headers=LIMPIEZA
    )

    assert respuesta.status_code == 409
    assert respuesta.json()["bloqueos"] == []
    assert "importantes" in respuesta.json()["detail"]


# --- Criterio 12: cierre ---


def test_cerrar_cuando_se_puede(cliente, almacen):
    id = en_salida(cliente)
    capturar(
        cliente,
        id,
        "salida",
        {
            **ENTRADA,
            "escritorio": [det("cepillo", 0.8, 0.2)],  # el teléfono no está
            "lavabo": [],  # ni el vaso
        },
    )
    despejar_pasos(cliente, id)
    confirmar(cliente, id, "obj-telefono")
    confirmar(
        cliente, id, "obj-vaso", "justificado",
        motivo="retirado_para_lavar", nueva_zona_id=None,
    )  # fmt: skip
    confirmar(
        cliente, id, "obj-cepillo", "justificado",
        motivo="colgado_guardado", nueva_zona_id="escritorio",
    )  # fmt: skip

    respuesta = cliente.post(
        f"/intervenciones/{id}/cerrar", json={"motivos": {}}, headers=LIMPIEZA
    )

    assert respuesta.status_code == 200, respuesta.text
    cierre = RespuestaCerrar.model_validate(respuesta.json())
    assert cierre.intervencion.fase == "cerrada"
    assert cierre.intervencion.cerrada_en is not None

    o = objetos(almacen)
    for objeto_id in ("obj-mando", "obj-botella", "obj-telefono"):
        assert o[objeto_id].situacion == "en_su_sitio", objeto_id
        assert o[objeto_id].confirmado_en == cierre.intervencion.cerrada_en
        assert o[objeto_id].confirmado_por == "limpieza"
    assert o["obj-vaso"].situacion == "retirado"
    assert o["obj-vaso"].nota == "se ha retirado para lavar"
    assert o["obj-cepillo"].situacion == "en_su_sitio"
    assert o["obj-cepillo"].zona_id == "escritorio"
    assert o["obj-cepillo"].texto == "escritorio, detrás a la derecha"
    assert o["obj-cepillo"].nota == "se ha guardado"

    assert cierre.aviso.tipo == "intervencion_cerrada"
    assert cierre.aviso.estancia_id == "est-demo"
    assert cierre.aviso.texto
    assert almacen.avisos("est-demo") == [cierre.aviso]


def cerrar_sin_telefono(cliente) -> tuple[str, dict]:
    """Cierra con el teléfono sin encontrar y un motivo escrito por el personal."""
    id = en_salida(cliente)
    capturar(cliente, id, "salida", {**ENTRADA, "escritorio": []})
    despejar_pasos(cliente, id)
    respuesta = cliente.post(
        f"/intervenciones/{id}/cerrar",
        json={"motivos": {"obj-telefono": "MOTIVO-ESCRITO No lo encuentro."}},
        headers=LIMPIEZA,
    )
    assert respuesta.status_code == 200, respuesta.text
    return id, respuesta.json()


def test_cerrar_con_motivo_deja_el_importante_sin_confirmar_con_nota_neutra(
    cliente, almacen
):
    cerrar_sin_telefono(cliente)

    telefono = objetos(almacen)["obj-telefono"]
    assert telefono.situacion == "sin_confirmar"
    assert telefono.nota == "no se ha podido confirmar"


def test_el_motivo_escrito_no_llega_al_huesped_por_ningun_sitio(cliente, almacen):
    _, cierre = cerrar_sin_telefono(cliente)

    estado = cliente.get("/estancias/est-demo/estado", headers=HUESPED)
    assert "MOTIVO-ESCRITO" not in estado.text
    assert "MOTIVO-ESCRITO" not in str(cierre["aviso"])
    assert all("MOTIVO-ESCRITO" not in a.texto for a in almacen.avisos("est-demo"))
    assert estado.json()["ultima_intervencion"]["todo_en_su_sitio"] is False


def test_el_aviso_y_el_resumen_reciben_los_items_sin_resolver(cliente, monkeypatch):
    import app.rutas.estancias as rutas_estancias
    import app.rutas.intervenciones as rutas_intervenciones

    llamadas = {}

    def aviso_falso(intervencion, items, zonas, no_encontrados=()):
        llamadas["aviso"] = (items, zonas)
        return "Aviso de prueba."

    def resumen_falso(habitacion, ultima, items=None, ahora=None, no_encontrados=()):
        llamadas["resumen"] = items
        return "Resumen de prueba."

    monkeypatch.setattr(rutas_intervenciones, "aviso_cierre", aviso_falso)
    monkeypatch.setattr(rutas_estancias, "resumen_voz", resumen_falso)
    cerrar_sin_telefono(cliente)
    cliente.get("/estancias/est-demo/estado", headers=HUESPED)

    items, zonas = llamadas["aviso"]
    sin_resolver = {i.objeto_id: i.estado for i in items if i.estado == "falta"}
    assert sin_resolver == {"obj-telefono": "falta"}
    assert [z.id for z in zonas] == ZONAS
    assert [i.objeto_id for i in llamadas["resumen"]] == [i.objeto_id for i in items]


def test_el_checklist_de_una_cerrada_es_el_del_cierre(cliente):
    id = en_salida(cliente)
    capturar(cliente, id, "salida", {**ENTRADA, "lavabo": [det("vaso", 0.8, 0.2)]})
    capturar(cliente, id, "salida", {"escritorio": [
        det("telefono", 0.2, 0.5), det("cepillo", 0.8, 0.2)
    ]})  # fmt: skip
    despejar_pasos(cliente, id)
    confirmar(
        cliente, id, "obj-cepillo", "justificado",
        motivo="colgado_guardado", nueva_zona_id="escritorio",
    )  # fmt: skip
    cliente.post(f"/intervenciones/{id}/cerrar", headers=LIMPIEZA)

    checklist = cliente.get(f"/intervenciones/{id}/checklist", headers=LIMPIEZA).json()

    # La referencia del cepillo ya está en el escritorio, pero el checklist
    # sigue contando lo que pasó al cerrar.
    cepillo = next(i for i in checklist["items"] if i["objeto_id"] == "obj-cepillo")
    assert cepillo["estado"] == "justificado"
    assert cepillo["esperado"]["zona_id"] == "lavabo"
    assert checklist["intervencion"]["fase"] == "cerrada"


def test_cerrar_sin_cuerpo_vale_si_no_hacen_falta_motivos(cliente):
    id = en_salida(cliente)
    capturar(cliente, id, "salida", ENTRADA)
    despejar_pasos(cliente, id)

    respuesta = cliente.post(f"/intervenciones/{id}/cerrar", headers=LIMPIEZA)

    assert respuesta.status_code == 200


def test_el_estado_del_huesped_muestra_la_ultima_intervencion(cliente):
    assert cliente.get("/estancias/est-demo/estado", headers=HUESPED).json()[
        "ultima_intervencion"
    ] is None  # fmt: skip
    id = en_salida(cliente)
    capturar(cliente, id, "salida", ENTRADA)
    despejar_pasos(cliente, id)
    cierre = cliente.post(f"/intervenciones/{id}/cerrar", headers=LIMPIEZA).json()

    estado = Estado.model_validate(
        cliente.get("/estancias/est-demo/estado", headers=HUESPED).json()
    )

    assert estado.ultima_intervencion is not None
    assert estado.ultima_intervencion.rol == "limpieza"
    assert estado.ultima_intervencion.cerrada_en == cierre["intervencion"]["cerrada_en"]
    assert estado.ultima_intervencion.todo_en_su_sitio is True


def test_todo_en_su_sitio_es_falso_si_hubo_un_justificado(cliente):
    id = en_salida(cliente)
    capturar(cliente, id, "salida", {**ENTRADA, "lavabo": [det("cepillo", 0.2, 0.5)]})
    despejar_pasos(cliente, id)
    confirmar(
        cliente, id, "obj-vaso", "justificado",
        motivo="retirado_para_lavar", nueva_zona_id=None,
    )  # fmt: skip
    cliente.post(f"/intervenciones/{id}/cerrar", headers=LIMPIEZA)

    estado = cliente.get("/estancias/est-demo/estado", headers=HUESPED).json()

    assert estado["ultima_intervencion"]["todo_en_su_sitio"] is False


# --- Criterio 13: cerrada es cerrada ---


def test_sobre_una_intervencion_cerrada_todo_da_409(cliente):
    id = en_salida(cliente)
    capturar(cliente, id, "salida", ENTRADA)
    despejar_pasos(cliente, id)
    assert cliente.post(f"/intervenciones/{id}/cerrar", headers=LIMPIEZA).is_success

    rutas = [
        ("put", f"/intervenciones/{id}/entrada/lavabo", {"detecciones": []}),
        ("post", f"/intervenciones/{id}/entrada/fijar", None),
        ("put", f"/intervenciones/{id}/salida/lavabo", {"detecciones": []}),
        ("put", f"/intervenciones/{id}/pasos/cama-bano", {"despejado": True, "obstaculos": []}),
        ("post", f"/intervenciones/{id}/confirmaciones", {"objeto_id": "obj-vaso", "tipo": "hecho"}),
        ("post", f"/intervenciones/{id}/cerrar", {"motivos": {}}),
    ]  # fmt: skip
    for metodo, ruta, cuerpo in rutas:
        kwargs = {"headers": LIMPIEZA}
        if cuerpo is not None:
            kwargs["json"] = cuerpo
        assert getattr(cliente, metodo)(ruta, **kwargs).status_code == 409, ruta

    # El checklist final se puede seguir leyendo, y se puede abrir otra.
    assert cliente.get(f"/intervenciones/{id}/checklist", headers=LIMPIEZA).is_success
    otra = cliente.post("/estancias/est-demo/intervenciones", headers=LIMPIEZA)
    assert otra.status_code == 201
    assert otra.json()["id"] != id


# --- Mantenimiento ---


def test_mantenimiento_solo_ve_los_objetos_del_hotel_en_su_checklist(cliente):
    en_salida(cliente)
    limpieza = cliente.post("/estancias/est-demo/intervenciones", headers=LIMPIEZA)
    id_limpieza = limpieza.json()["id"]
    capturar(cliente, id_limpieza, "salida", ENTRADA)
    despejar_pasos(cliente, id_limpieza)
    cliente.post(f"/intervenciones/{id_limpieza}/cerrar", headers=LIMPIEZA)

    id = abrir(cliente, MANTENIMIENTO, zonas=["mesilla-derecha"])
    capturar(
        cliente,
        id,
        "entrada",
        {"mesilla-derecha": ENTRADA["mesilla-derecha"]},
        MANTENIMIENTO,
    )
    checklist = fijar(cliente, id, MANTENIMIENTO)

    assert estados(checklist) == {"obj-mando": "pendiente"}


# --- Criterio 14: de punta a punta ---


def test_de_punta_a_punta_caso_feliz(cliente):
    # Limpieza escanea la puerta y abre la intervención.
    id = abrir(cliente)

    # Captura de entrada: una foto por zona, y la referencia queda fijada.
    capturar(cliente, id, "entrada", ENTRADA)
    checklist = fijar(cliente, id)
    assert set(estados(checklist).values()) == {"pendiente"}

    # Limpia y, en la captura de salida, todo está donde estaba.
    checklist = capturar(cliente, id, "salida", ENTRADA)
    assert set(estados(checklist).values()) == {"ok"}
    checklist = despejar_pasos(cliente, id)
    assert checklist["puede_cerrar"] is True

    # Cierra, y el huésped lo ve en su estado y en el aviso.
    respuesta = cliente.post(f"/intervenciones/{id}/cerrar", headers=LIMPIEZA)
    assert respuesta.status_code == 200
    aviso = Aviso.model_validate(respuesta.json()["aviso"])
    estado = cliente.get("/estancias/est-demo/estado", headers=HUESPED).json()
    assert estado["ultima_intervencion"]["todo_en_su_sitio"] is True
    assert {o["situacion"] for o in estado["objetos"]} == {"en_su_sitio"}
    assert aviso.tipo == "intervencion_cerrada"


def test_de_punta_a_punta_un_objeto_movido_se_recoloca(cliente, almacen):
    id = abrir(cliente)
    capturar(cliente, id, "entrada", ENTRADA)
    fijar(cliente, id)
    despejar_pasos(cliente, id)

    # Al limpiar, el mando acaba en el escritorio: el checklist lo dice y no deja cerrar.
    checklist = capturar(
        cliente,
        id,
        "salida",
        {
            **ENTRADA,
            "mesilla-derecha": [det("botella", 0.8, 0.8)],
            "escritorio": [det("telefono", 0.2, 0.5), det("mando", 0.8, 0.2)],
        },
    )
    mando = next(i for i in checklist["items"] if i["objeto_id"] == "obj-mando")
    assert mando["estado"] == "movido"
    assert mando["visto"]["zona_id"] == "escritorio"
    assert checklist["puede_cerrar"] is False
    assert checklist["requiere_motivo"] == ["obj-mando"]

    # Se recoloca y se vuelven a capturar las dos zonas.
    checklist = capturar(
        cliente,
        id,
        "salida",
        {
            "mesilla-derecha": ENTRADA["mesilla-derecha"],
            "escritorio": ENTRADA["escritorio"],
        },
    )
    assert estados(checklist)["obj-mando"] == "ok"
    assert checklist["puede_cerrar"] is True

    respuesta = cliente.post(f"/intervenciones/{id}/cerrar", headers=LIMPIEZA)
    assert respuesta.status_code == 200
    mando = objetos(almacen)["obj-mando"]
    assert mando.zona_id == "mesilla-derecha"
    assert mando.situacion == "en_su_sitio"


# --- SPEC-028: al huésped le llega que un objeto no se ha encontrado ---
#
# Los números de estas pruebas son los criterios de la SPEC-028.

CIERRE = r"Limpieza terminada a las? \d{1,2}:\d{2}\. "
PUERTA = r"Habitación 214\. Revisada hoy a las? \d{1,2}:\d{2}\. "
NO_ENCONTRADO = r"No se ha encontrado el teléfono\."
SIN_CONFIRMAR = r"No se ha podido confirmar el teléfono\."


def cerrar_con_motivo(cliente, motivo: str, salida: dict | None = None):
    """Cierra con el teléfono sin resolver y ese motivo.

    Sin `salida`, el teléfono no se ve en ninguna zona: queda en `falta`.
    """
    id = en_salida(cliente)
    capturar(cliente, id, "salida", salida or {**ENTRADA, "escritorio": []})
    despejar_pasos(cliente, id)
    respuesta = cliente.post(
        f"/intervenciones/{id}/cerrar",
        json={"motivos": {"obj-telefono": motivo}},
        headers=LIMPIEZA,
    )
    assert respuesta.status_code == 200, respuesta.text
    return id, respuesta.json()["aviso"]["texto"]


def estado_del_huesped(cliente) -> tuple[dict, str]:
    """El estado que lee el huésped y, aparte, su objeto del teléfono."""
    respuesta = cliente.get("/estancias/est-demo/estado", headers=HUESPED)
    assert respuesta.status_code == 200, respuesta.text
    estado = respuesta.json()
    telefono = next(o for o in estado["objetos"] if o["id"] == "obj-telefono")
    return estado | {"telefono": telefono}, respuesta.text


@pytest.mark.parametrize(
    "motivo",
    [
        "No lo encuentro",
        "El huésped se lo ha llevado",
        " no lo encuentro ",
        "EL HUÉSPED SE LO HA LLEVADO",
    ],
    ids=["7-no-lo-encuentro", "8-se-lo-ha-llevado", "11-espacios", "11-mayusculas"],
)
def test_028_cerrar_sin_encontrar_se_lo_dice_al_huesped(cliente, almacen, motivo):
    _, aviso = cerrar_con_motivo(cliente, motivo)
    estado, crudo = estado_del_huesped(cliente)

    assert re.fullmatch(CIERRE + NO_ENCONTRADO, aviso), aviso
    assert re.fullmatch(PUERTA + NO_ENCONTRADO, estado["resumen_voz"])
    assert estado["telefono"]["situacion"] == "sin_confirmar"
    assert estado["telefono"]["nota"] == "no se ha encontrado"
    assert estado["ultima_intervencion"]["todo_en_su_sitio"] is False
    assert [a.texto for a in almacen.avisos("est-demo")] == [aviso]
    # Se cuenta el hecho, no lo que supone quien limpia ni lo que ha escrito.
    for texto in (aviso, crudo):
        assert "llevado" not in texto.casefold()
        assert "encuentro" not in texto.casefold()


@pytest.mark.parametrize("motivo", ["Otro", "No lo encuentro, creo", "MOTIVO-ESCRITO"])
def test_028_9_cualquier_otro_motivo_se_oye_como_hasta_ahora(cliente, motivo):
    id, aviso = cerrar_con_motivo(cliente, motivo)
    estado, crudo = estado_del_huesped(cliente)
    checklist = cliente.get(f"/intervenciones/{id}/checklist", headers=LIMPIEZA)

    assert re.fullmatch(CIERRE + SIN_CONFIRMAR, aviso), aviso
    assert re.fullmatch(PUERTA + SIN_CONFIRMAR, estado["resumen_voz"])
    assert estado["telefono"]["nota"] == "no se ha podido confirmar"
    # El texto que llega en `motivos` no sale por ningún sitio.
    for texto in (aviso, crudo, checklist.text):
        assert motivo not in texto


def test_028_10_visto_en_otro_sitio_no_se_da_por_no_encontrado(cliente):
    salida = {
        **ENTRADA,
        "escritorio": [],
        "mesilla-izquierda": [det("telefono", 0.5, 0.5)],
    }
    id, aviso = cerrar_con_motivo(cliente, "No lo encuentro", salida)
    estado, _ = estado_del_huesped(cliente)
    checklist = cliente.get(f"/intervenciones/{id}/checklist", headers=LIMPIEZA)

    assert estados(checklist.json())["obj-telefono"] == "movido"
    assert re.fullmatch(CIERRE + SIN_CONFIRMAR, aviso), aviso
    assert re.fullmatch(PUERTA + SIN_CONFIRMAR, estado["resumen_voz"])
    assert estado["telefono"]["nota"] == "no se ha podido confirmar"


def test_028_la_intervencion_siguiente_no_arrastra_lo_no_encontrado(cliente, almacen):
    primera, _ = cerrar_con_motivo(cliente, "No lo encuentro")
    # La prueba cierra las dos en el mismo segundo y `cerrada_en` no baja de
    # ahí: sin esto no se sabría cuál es la última.
    anterior = almacen.intervencion(primera)
    anterior.cerrada_en = "2026-01-01T10:00:00+00:00"
    almacen.guardar_intervencion(anterior)

    # En la siguiente, el teléfono está donde siempre y se ve.
    id = en_salida(cliente)
    capturar(cliente, id, "salida", ENTRADA)
    despejar_pasos(cliente, id)
    cierre = cliente.post(f"/intervenciones/{id}/cerrar", headers=LIMPIEZA)
    estado, _ = estado_del_huesped(cliente)

    assert re.fullmatch(CIERRE + r"Todo en su sitio\.", cierre.json()["aviso"]["texto"])
    assert re.fullmatch(PUERTA + r"Todo en su sitio\.", estado["resumen_voz"])
    assert estado["telefono"]["situacion"] == "en_su_sitio"
    assert estado["telefono"]["nota"] is None
