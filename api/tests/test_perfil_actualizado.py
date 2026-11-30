"""SPEC-020: lo que deja el huésped manda, el perfil se actualiza solo.

Cada prueba lleva el número del criterio que comprueba.
"""

import pytest

from app.contrato import ObjetoEstancia, Perfil, Posicion
from app.dominio.perfil import cambios_del_perfil
from app.dominio.textos import aviso_deshecho, aviso_perfil_actualizado, en_el_sitio
from app.semilla import cargar_semilla
from tests.conftest import HUESPED, LIMPIEZA
from tests.test_intervenciones import (
    ENTRADA,
    abrir,
    capturar,
    despejar_pasos,
    det,
    fijar,
)
from tests.test_perfil import obj

ZONA = {zona.id: zona for zona in cargar_semilla().habitaciones[0].zonas}
TODAS = list(ZONA)

DERECHA = {"lateral": "derecha", "fondo": "centro"}
IZQUIERDA = {"lateral": "izquierda", "fondo": "centro"}
CENTRO = {"lateral": "centro", "fondo": "centro"}

# En ENTRADA, el cepillo está en el lavabo a la izquierda (cx 0,2, cy 0,5), la
# botella en la mesilla derecha delante a la derecha y el mando delante a la
# izquierda de la mesilla derecha.
CEPILLO_A_LA_DERECHA = obj("cepillo", "personal", zona_id="lavabo", posicion=DERECHA)
HE_ANOTADO_EL_CEPILLO = "He anotado el cepillo de dientes a la izquierda del lavabo."


def perfil(*objetos) -> dict:
    return {
        "objetos": list(objetos),
        "pasos_despejados": [],
        "preferencias": {"avisar_antes": False, "no_tocar": []},
    }


def guardar_perfil(cliente, cuerpo) -> None:
    respuesta = cliente.put("/estancias/est-demo/perfil", json=cuerpo, headers=HUESPED)
    assert respuesta.status_code == 200, respuesta.text


def leer_perfil(cliente) -> dict:
    respuesta = cliente.get("/estancias/est-demo/perfil", headers=HUESPED)
    return {o["clase"]: o for o in respuesta.json()["objetos"]}


def avisos(cliente) -> list[dict]:
    respuesta = cliente.get("/estancias/est-demo/avisos", headers=HUESPED)
    return [a for a in respuesta.json() if a["tipo"] == "perfil_actualizado"]


def entrada_y_fijar(cliente, capturas=ENTRADA, headers=LIMPIEZA, **cuerpo) -> str:
    id = abrir(cliente, headers=headers, **cuerpo)
    capturar(cliente, id, "entrada", capturas, headers=headers)
    fijar(cliente, id, headers=headers)
    return id


def deshacer(cliente, aviso_id, headers=HUESPED):
    return cliente.post(f"/avisos/{aviso_id}/deshacer", headers=headers)


# --- Frases ---


@pytest.mark.parametrize(
    ("zona_id", "posicion", "frase"),
    [
        ("lavabo", IZQUIERDA, "a la izquierda del lavabo"),
        ("lavabo", CENTRO, "en el centro del lavabo"),
        ("escritorio", {"lateral": "derecha", "fondo": "detras"},
         "detrás a la derecha del escritorio"),
        ("mesilla-derecha", {"lateral": "centro", "fondo": "delante"},
         "delante, en el centro de la mesilla derecha"),
    ],
)  # fmt: skip
def test_en_el_sitio_pone_la_posicion_delante_y_la_zona_con_preposicion(
    zona_id, posicion, frase
):
    assert en_el_sitio(ZONA[zona_id], Posicion(**posicion)) == frase


def test_frases_del_aviso_y_de_deshacer():
    lavabo = ZONA["lavabo"]
    assert (
        aviso_perfil_actualizado("cepillo", lavabo, Posicion(**IZQUIERDA))
        == HE_ANOTADO_EL_CEPILLO
    )
    assert (
        aviso_deshecho("cepillo", lavabo, Posicion(**DERECHA))
        == "Deshecho. El cepillo de dientes vuelve a la derecha del lavabo."
    )
    assert (
        aviso_deshecho("botella", ZONA["mesilla-derecha"], Posicion(**CENTRO))
        == "Deshecho. La botella vuelve en el centro de la mesilla derecha."
    )


# --- Lógica pura ---


def objeto(clase, zona_id, posicion, origen="personal", situacion="sin_confirmar"):
    return ObjetoEstancia.model_validate(
        {
            "id": f"obj-{clase}",
            "clase": clase,
            "origen": origen,
            "nivel": "importante",
            "noche": False,
            "zona_id": zona_id,
            "posicion": posicion,
            "cx": None,
            "cy": None,
            "texto": None,
            "situacion": situacion,
            "nota": None,
            "confirmado_en": None,
            "confirmado_por": None,
        }
    )


def cambios(perfil_dict, objetos, zonas=TODAS):
    return cambios_del_perfil(
        "est-demo", Perfil.model_validate(perfil_dict), objetos, zonas
    )


def test_1_el_perfil_pasa_a_lo_visto_y_guarda_lo_anterior():
    nuevo, (cambio,) = cambios(
        perfil(CEPILLO_A_LA_DERECHA), [objeto("cepillo", "lavabo", IZQUIERDA)]
    )
    assert nuevo.objetos[0].posicion == Posicion(**IZQUIERDA)
    assert cambio.anterior.posicion == Posicion(**DERECHA)
    assert cambio.nuevo.posicion == Posicion(**IZQUIERDA)
    assert cambio.nuevo.zona_id == "lavabo"


def test_2_en_el_mismo_sitio_no_cambia():
    nuevo, lista = cambios(
        perfil(CEPILLO_A_LA_DERECHA), [objeto("cepillo", "lavabo", DERECHA)]
    )
    assert lista == []
    assert nuevo == Perfil.model_validate(perfil(CEPILLO_A_LA_DERECHA))


def test_2_misma_posicion_en_otra_zona_si_cambia():
    _, lista = cambios(
        perfil(CEPILLO_A_LA_DERECHA), [objeto("cepillo", "escritorio", DERECHA)]
    )
    assert [c.nuevo.zona_id for c in lista] == ["escritorio"]


def test_3_donde_lo_deje_no_cambia():
    sin_sitio = obj("cepillo", "personal")
    nuevo, lista = cambios(perfil(sin_sitio), [objeto("cepillo", "lavabo", IZQUIERDA)])
    assert lista == []
    assert nuevo.objetos[0].zona_id is None


def test_un_objeto_que_no_se_ha_visto_no_cambia_el_perfil():
    _, lista = cambios(
        perfil(CEPILLO_A_LA_DERECHA),
        [objeto("cepillo", "lavabo", IZQUIERDA, situacion="no_estaba")],
    )
    assert lista == []


def test_solo_cuentan_las_zonas_de_la_intervencion():
    _, lista = cambios(
        perfil(CEPILLO_A_LA_DERECHA),
        [objeto("cepillo", "lavabo", IZQUIERDA)],
        zonas=["mesilla-derecha"],
    )
    assert lista == []


def test_si_uno_de_esa_clase_esta_en_su_sitio_no_cambia():
    _, lista = cambios(
        perfil(CEPILLO_A_LA_DERECHA),
        [objeto("cepillo", "escritorio", CENTRO), objeto("cepillo", "lavabo", DERECHA)],
    )
    assert lista == []


def test_la_misma_clase_de_otro_origen_no_cuenta():
    mando = obj("mando", "hotel", zona_id="mesilla-izquierda", posicion=CENTRO)
    _, lista = cambios(
        perfil(mando), [objeto("mando", "escritorio", CENTRO, origen="personal")]
    )
    assert lista == []


# --- Criterios por la API ---


def test_1_se_anota_y_avisa(cliente):
    guardar_perfil(cliente, perfil(CEPILLO_A_LA_DERECHA))

    entrada_y_fijar(cliente)

    cepillo = leer_perfil(cliente)["cepillo"]
    assert (cepillo["zona_id"], cepillo["posicion"]) == ("lavabo", IZQUIERDA)
    (aviso,) = avisos(cliente)
    assert aviso["texto"] == HE_ANOTADO_EL_CEPILLO
    assert aviso["se_puede_deshacer"] is True


def test_2_sin_cambios_sin_aviso(cliente):
    en_su_sitio = obj("cepillo", "personal", zona_id="lavabo", posicion=IZQUIERDA)
    guardar_perfil(cliente, perfil(en_su_sitio))

    entrada_y_fijar(cliente)

    assert avisos(cliente) == []
    assert leer_perfil(cliente)["cepillo"]["posicion"] == IZQUIERDA


def test_2_la_tolerancia_del_mismo_sitio_no_vale_sin_centro_en_el_perfil(cliente):
    # Justo al otro lado de la frontera del tercio: para el perfil, otro sitio.
    guardar_perfil(cliente, perfil(CEPILLO_A_LA_DERECHA))

    entrada_y_fijar(cliente, {**ENTRADA, "lavabo": [det("cepillo", 0.65, 0.5)]})

    assert leer_perfil(cliente)["cepillo"]["posicion"] == CENTRO


def test_3_sin_preferencia_sin_aviso(cliente):
    guardar_perfil(cliente, perfil(obj("cepillo", "personal")))

    entrada_y_fijar(cliente)

    assert avisos(cliente) == []
    assert leer_perfil(cliente)["cepillo"]["zona_id"] is None


def test_4_un_aviso_por_objeto(cliente):
    guardar_perfil(
        cliente,
        perfil(
            CEPILLO_A_LA_DERECHA,
            obj("botella", "personal", zona_id="escritorio", posicion=CENTRO),
            obj("mando", "hotel", zona_id="mesilla-izquierda", posicion=CENTRO),
        ),
    )

    entrada_y_fijar(cliente)

    assert sorted(a["texto"] for a in avisos(cliente)) == [
        "He anotado el cepillo de dientes a la izquierda del lavabo.",
        "He anotado el mando delante a la izquierda de la mesilla derecha.",
        "He anotado la botella delante a la derecha de la mesilla derecha.",
    ]


def test_una_intervencion_en_una_zona_solo_anota_esa_zona(cliente):
    guardar_perfil(
        cliente,
        perfil(
            CEPILLO_A_LA_DERECHA,
            obj("botella", "personal", zona_id="escritorio", posicion=CENTRO),
        ),
    )

    # Con limpieza: mantenimiento no anota lo personal (SPEC-022, criterio 10).
    # Lo suyo está en test_mantenimiento.py.
    entrada_y_fijar(
        cliente,
        {"lavabo": ENTRADA["lavabo"]},
        headers=LIMPIEZA,
        zonas=["lavabo"],
    )

    assert [a["texto"] for a in avisos(cliente)] == [HE_ANOTADO_EL_CEPILLO]
    assert leer_perfil(cliente)["botella"]["zona_id"] == "escritorio"


def test_5_y_8_deshacer_devuelve_el_perfil_y_lo_dice(cliente):
    guardar_perfil(cliente, perfil(CEPILLO_A_LA_DERECHA))
    entrada_y_fijar(cliente)
    (aviso,) = avisos(cliente)

    respuesta = deshacer(cliente, aviso["id"])

    assert respuesta.status_code == 200, respuesta.text
    original, deshecho = respuesta.json()
    assert original["id"] == aviso["id"]
    assert original["se_puede_deshacer"] is False
    assert deshecho["texto"] == (
        "Deshecho. El cepillo de dientes vuelve a la derecha del lavabo."
    )
    assert deshecho["se_puede_deshacer"] is False
    cepillo = leer_perfil(cliente)["cepillo"]
    assert (cepillo["zona_id"], cepillo["posicion"]) == ("lavabo", DERECHA)
    assert [a["se_puede_deshacer"] for a in avisos(cliente)] == [False, False]


@pytest.mark.parametrize(
    ("headers", "codigo"),
    [
        ({"X-Rol": "huesped", "X-Codigo-Estancia": "214002"}, 403),
        ({"X-Rol": "huesped"}, 403),
        (LIMPIEZA, 403),
        ({}, 401),
    ],
)
def test_5_solo_con_el_codigo_de_la_estancia(cliente, headers, codigo):
    guardar_perfil(cliente, perfil(CEPILLO_A_LA_DERECHA))
    entrada_y_fijar(cliente)
    (aviso,) = avisos(cliente)

    assert deshacer(cliente, aviso["id"], headers).status_code == codigo
    assert leer_perfil(cliente)["cepillo"]["posicion"] == IZQUIERDA


def test_un_aviso_que_no_existe_da_404(cliente):
    respuesta = deshacer(cliente, "av-no-existe")
    assert respuesta.status_code == 404
    assert respuesta.json()["detail"].startswith("No encuentro ese aviso.")


def test_6_deshacer_dos_veces_da_409(cliente):
    guardar_perfil(cliente, perfil(CEPILLO_A_LA_DERECHA))
    entrada_y_fijar(cliente)
    (aviso,) = avisos(cliente)
    deshacer(cliente, aviso["id"])

    respuesta = deshacer(cliente, aviso["id"])

    assert respuesta.status_code == 409
    assert respuesta.json()["detail"] == (
        "Este aviso ya está deshecho o no se puede deshacer."
    )
    assert leer_perfil(cliente)["cepillo"]["posicion"] == DERECHA


def test_un_aviso_de_cierre_no_se_puede_deshacer(cliente, almacen):
    from app.dominio.avisos import registrar_aviso

    aviso = registrar_aviso(almacen, "est-demo", "intervencion_cerrada", "Todo bien.")
    assert deshacer(cliente, aviso.id).status_code == 409


def test_9_deshacer_no_mueve_nada_en_la_habitacion(cliente):
    guardar_perfil(cliente, perfil(CEPILLO_A_LA_DERECHA))
    id = entrada_y_fijar(cliente)
    (aviso,) = avisos(cliente)

    deshacer(cliente, aviso["id"])

    checklist = cliente.get(f"/intervenciones/{id}/checklist", headers=LIMPIEZA).json()
    (item,) = [i for i in checklist["items"] if i["clase"] == "cepillo"]
    assert item["esperado"]["texto"] == "lavabo, a la izquierda"
    estado = cliente.get("/estancias/est-demo/estado", headers=HUESPED).json()
    (cepillo,) = [o for o in estado["objetos"] if o["clase"] == "cepillo"]
    assert cepillo["posicion"] == IZQUIERDA


def test_un_aviso_nuevo_de_la_misma_clase_cierra_el_anterior(cliente):
    guardar_perfil(cliente, perfil(CEPILLO_A_LA_DERECHA))
    id = entrada_y_fijar(cliente)
    capturar(cliente, id, "salida", ENTRADA)
    despejar_pasos(cliente, id)
    cerrada = cliente.post(
        f"/intervenciones/{id}/cerrar", json={"motivos": {}}, headers=LIMPIEZA
    )
    assert cerrada.status_code == 200, cerrada.text
    guardar_perfil(cliente, perfil(CEPILLO_A_LA_DERECHA))

    entrada_y_fijar(cliente, {**ENTRADA, "lavabo": [det("cepillo", 0.5, 0.5)]})

    primero, segundo = avisos(cliente)
    assert primero["se_puede_deshacer"] is False
    assert segundo["se_puede_deshacer"] is True
    assert deshacer(cliente, primero["id"]).status_code == 409


def test_deshacer_un_objeto_quitado_del_perfil_da_409(cliente):
    guardar_perfil(cliente, perfil(CEPILLO_A_LA_DERECHA))
    entrada_y_fijar(cliente)
    (aviso,) = avisos(cliente)
    guardar_perfil(cliente, perfil())

    respuesta = deshacer(cliente, aviso["id"])

    assert respuesta.status_code == 409
    assert "ya no está en tu perfil" in respuesta.json()["detail"]
    assert leer_perfil(cliente) == {}


def test_borrar_los_datos_borra_tambien_lo_que_deshace(cliente, almacen):
    guardar_perfil(cliente, perfil(CEPILLO_A_LA_DERECHA))
    entrada_y_fijar(cliente)
    (aviso,) = avisos(cliente)

    cliente.delete("/estancias/est-demo/datos", headers=HUESPED)

    assert almacen.cambio_de_aviso(aviso["id"]) is None
    assert deshacer(cliente, aviso["id"]).status_code == 404


def test_sin_perfil_fijar_no_crea_avisos(cliente):
    entrada_y_fijar(cliente)
    assert avisos(cliente) == []
