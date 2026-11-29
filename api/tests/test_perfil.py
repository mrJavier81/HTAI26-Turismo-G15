"""SPEC-019: el perfil desde casa. Criterios 1, 2, 3, 8 y 9, y su lógica."""

import copy

import pytest

from app.contrato import ObjetoEstancia, Perfil
from app.dominio.estancia import objetos_iniciales
from app.dominio.perfil import con_niveles_del_perfil, error_del_perfil
from app.semilla import cargar_semilla
from tests.conftest import HUESPED, LIMPIEZA, MANTENIMIENTO
from tests.test_intervenciones import ENTRADA, abrir, capturar, det, fijar

RUTA = "/estancias/est-demo/perfil"


def obj(clase, origen, nivel="importante", noche=False, zona_id=None, posicion=None):
    return {
        "clase": clase,
        "origen": origen,
        "nivel": nivel,
        "noche": noche,
        "zona_id": zona_id,
        "posicion": posicion,
    }


DELANTE_IZQUIERDA = {"lateral": "izquierda", "fondo": "delante"}
CENTRO = {"lateral": "centro", "fondo": "centro"}

# El perfil del criterio 7: seis objetos, uno imprescindible, dos zonas de paso
# despejadas y avisar antes de limpiar. La botella va en la mesilla derecha.
PERFIL = {
    "objetos": [
        obj("botella", "personal", "imprescindible", True, "mesilla-derecha", CENTRO),
        obj("cepillo", "personal", "importante", False, "lavabo", DELANTE_IZQUIERDA),
        obj("libro", "personal", "secundario"),
        obj("mando", "hotel", "importante", True, "mesilla-izquierda", CENTRO),
        obj("telefono", "hotel", "secundario"),
        obj("vaso", "hotel", "secundario"),
    ],
    "pasos_despejados": ["entrada-cama", "cama-bano"],
    "preferencias": {"avisar_antes": True, "no_tocar": []},
}


def perfil(**cambios) -> dict:
    nuevo = copy.deepcopy(PERFIL)
    nuevo.update(cambios)
    return nuevo


def guardar(cliente, cuerpo, headers=HUESPED):
    return cliente.put(RUTA, json=cuerpo, headers=headers)


def habitacion():
    return cargar_semilla().habitaciones[0]


def estado(cliente) -> dict:
    respuesta = cliente.get("/estancias/est-demo/estado", headers=HUESPED)
    assert respuesta.status_code == 200
    return {o["id"]: o for o in respuesta.json()["objetos"]}


def ficha(cliente, headers=LIMPIEZA) -> dict:
    respuesta = cliente.get("/habitaciones/214/ficha", headers=headers)
    assert respuesta.status_code == 200
    return respuesta.json()


# --- Lógica: comprobar el perfil ---


def test_un_perfil_que_encaja_no_da_error():
    assert error_del_perfil(Perfil.model_validate(PERFIL), habitacion()) is None


@pytest.mark.parametrize(
    ("cuerpo", "frase"),
    [
        (
            perfil(objetos=[obj("libro", "personal"), obj("libro", "personal")]),
            "El perfil trae dos veces el libro. Deja solo uno.",
        ),
        (
            perfil(
                objetos=[obj("botella", "personal", zona_id="cocina", posicion=CENTRO)]
            ),
            (
                "La zona de la botella no existe en esta habitación. "
                "Elige una de la lista o «Donde lo deje»."
            ),
        ),
        (
            perfil(objetos=[obj("botella", "personal", zona_id="mesilla-derecha")]),
            (
                "Falta en qué parte de la mesilla derecha va la botella. "
                "Elige una de las nueve posiciones."
            ),
        ),
        (
            perfil(objetos=[obj("cepillo", "personal", posicion=CENTRO)]),
            (
                "El cepillo de dientes tiene posición pero no zona. "
                "Elige la zona o «Donde lo deje»."
            ),
        ),
        (
            perfil(pasos_despejados=["pasillo"]),
            (
                "La zona de paso «pasillo» no existe en esta habitación. "
                "Elige una de la lista."
            ),
        ),
        (
            perfil(preferencias={"avisar_antes": False, "no_tocar": ["armario"]}),
            (
                "La zona «armario» no existe en esta habitación. "
                "Elige una de la lista para «no tocar»."
            ),
        ),
    ],
)
def test_lo_que_no_encaja_da_una_frase_que_dice_como_arreglarlo(cuerpo, frase):
    assert error_del_perfil(Perfil.model_validate(cuerpo), habitacion()) == frase


# --- Lógica: objetos de partida ---


def test_los_objetos_de_partida_siguen_el_perfil():
    objetos = {
        o.id: o for o in objetos_iniciales(habitacion(), Perfil.model_validate(PERFIL))
    }

    # Los personales con zona aparecen; el libro («donde lo deje»), no.
    assert set(objetos) == {
        "obj-mando",
        "obj-telefono",
        "obj-vaso",
        "obj-botella",
        "obj-cepillo",
    }
    botella = objetos["obj-botella"]
    assert (botella.origen, botella.nivel, botella.noche) == (
        "personal",
        "imprescindible",
        True,
    )
    assert botella.texto == "mesilla derecha, en el centro"
    assert botella.situacion == "sin_confirmar"
    # El mando del hotel va a la zona que pide el perfil; el teléfono, a la suya.
    assert objetos["obj-mando"].zona_id == "mesilla-izquierda"
    assert objetos["obj-telefono"].zona_id == "escritorio"
    assert objetos["obj-telefono"].nivel == "secundario"


def test_un_personal_de_una_clase_del_hotel_no_pisa_el_id_del_hotel():
    cuerpo = perfil(
        objetos=[obj("vaso", "personal", zona_id="mesilla-derecha", posicion=CENTRO)]
    )
    objetos = objetos_iniciales(habitacion(), Perfil.model_validate(cuerpo))

    vasos = {o.id: o.origen for o in objetos if o.clase == "vaso"}
    assert vasos == {"obj-vaso": "hotel", "obj-vaso-2": "personal"}


# --- Lógica: después de la primera intervención ---


def test_con_niveles_del_perfil_cambia_nivel_y_noche_pero_no_el_sitio():
    cepillo = ObjetoEstancia.model_validate(
        {
            "id": "obj-cepillo",
            "clase": "cepillo",
            "origen": "personal",
            "nivel": "importante",
            "noche": False,
            "zona_id": "escritorio",
            "posicion": CENTRO,
            "cx": 0.5,
            "cy": 0.5,
            "texto": "escritorio, en el centro",
            "situacion": "en_su_sitio",
            "nota": None,
            "confirmado_en": None,
            "confirmado_por": None,
        }
    )
    cuerpo = perfil(
        objetos=[obj("cepillo", "personal", "imprescindible", True, "lavabo", CENTRO)]
    )

    (resultado,) = con_niveles_del_perfil([cepillo], Perfil.model_validate(cuerpo))

    assert (resultado.nivel, resultado.noche) == ("imprescindible", True)
    assert resultado.zona_id == "escritorio"
    assert resultado.situacion == "en_su_sitio"
    assert cepillo.nivel == "importante"  # no toca el original


# --- Criterio 1: leer y guardar ---


def test_guardar_y_leer_devuelve_el_mismo_perfil(cliente):
    respuesta = guardar(cliente, PERFIL)

    assert respuesta.status_code == 200
    assert respuesta.json() == PERFIL
    assert cliente.get(RUTA, headers=HUESPED).json() == PERFIL


def test_leer_el_perfil_de_la_semilla(cliente):
    respuesta = cliente.get(RUTA, headers=HUESPED)

    assert respuesta.status_code == 200
    assert [o["clase"] for o in respuesta.json()["objetos"]] == [
        "botella",
        "cepillo",
        "libro",
    ]


def test_una_estancia_sin_perfil_devuelve_uno_vacio(cliente):
    respuesta = cliente.get(
        "/estancias/est-vuelta/perfil",
        headers={"X-Rol": "huesped", "X-Codigo-Estancia": "214002"},
    )

    assert respuesta.status_code == 200
    assert respuesta.json() == {
        "objetos": [],
        "pasos_despejados": [],
        "preferencias": {"avisar_antes": False, "no_tocar": []},
    }


@pytest.mark.parametrize(
    "headers",
    [
        {"X-Rol": "huesped"},
        {"X-Rol": "huesped", "X-Codigo-Estancia": "214002"},
        LIMPIEZA,
        MANTENIMIENTO,
    ],
)
def test_sin_el_codigo_de_la_estancia_da_403(cliente, headers):
    assert cliente.get(RUTA, headers=headers).status_code == 403
    assert guardar(cliente, PERFIL, headers=headers).status_code == 403
    assert cliente.get(RUTA, headers=HUESPED).json()["objetos"][0]["zona_id"] is None


def test_sin_rol_da_401(cliente):
    assert cliente.get(RUTA).status_code == 401
    assert cliente.put(RUTA, json=PERFIL).status_code == 401


def test_un_perfil_que_no_encaja_da_422_con_la_frase_y_no_se_guarda(cliente):
    respuesta = guardar(cliente, perfil(pasos_despejados=["pasillo"]))

    assert respuesta.status_code == 422
    assert respuesta.json()["detail"].startswith("La zona de paso «pasillo»")
    assert cliente.get(RUTA, headers=HUESPED).json()["pasos_despejados"] == [
        "entrada-cama",
        "cama-bano",
    ]


def test_el_perfil_rechaza_campos_fuera_del_contrato(cliente):
    cuerpo = perfil()
    cuerpo["objetos"][0]["alias"] = "mi medicación"

    assert guardar(cliente, cuerpo).status_code == 422


# --- Criterio 2: niveles en la ficha ---


def test_el_cepillo_imprescindible_sale_asi_en_la_ficha(cliente):
    guardar(cliente, PERFIL)
    cepillo = obj("cepillo", "personal", "imprescindible", False, "lavabo", CENTRO)
    guardar(cliente, perfil(objetos=[PERFIL["objetos"][0], cepillo]))

    objetos = {o["id"]: o for o in ficha(cliente)["objetos"]}
    assert objetos["obj-cepillo"]["nivel"] == "imprescindible"
    assert ficha(cliente)["insignias"]["imprescindibles"] == 2


def test_tras_la_primera_intervencion_el_nivel_tambien_llega_a_la_ficha(cliente):
    id = abrir(cliente)
    capturar(cliente, id, "entrada", ENTRADA)
    fijar(cliente, id)
    cuerpo = perfil(objetos=[obj("cepillo", "personal", "imprescindible")])

    guardar(cliente, cuerpo)

    objetos = {o["id"]: o for o in ficha(cliente)["objetos"]}
    assert objetos["obj-cepillo"]["nivel"] == "imprescindible"
    assert objetos["obj-cepillo"]["zona_id"] == "lavabo"  # no lo mueve


# --- Criterio 3: no tocar ---


def test_el_escritorio_no_tocar_llega_en_la_ficha(cliente):
    guardar(
        cliente, perfil(preferencias={"avisar_antes": True, "no_tocar": ["escritorio"]})
    )

    assert ficha(cliente)["no_tocar"] == ["escritorio"]
    assert ficha(cliente, MANTENIMIENTO)["no_tocar"] == ["escritorio"]


# --- Criterio 8: punto de partida ---


def test_antes_de_la_primera_intervencion_la_botella_esta_donde_pide_el_perfil(
    cliente,
):
    guardar(cliente, PERFIL)

    botella = estado(cliente)["obj-botella"]
    assert botella["zona_id"] == "mesilla-derecha"
    assert botella["texto"] == "mesilla derecha, en el centro"
    assert botella["situacion"] == "sin_confirmar"


def test_quitar_la_zona_del_perfil_quita_el_objeto_de_partida(cliente):
    guardar(cliente, PERFIL)
    botella = obj("botella", "personal", "imprescindible", True)

    guardar(cliente, perfil(objetos=[botella]))

    assert "obj-botella" not in estado(cliente)
    assert estado(cliente)["obj-mando"]["zona_id"] == "mesilla-derecha"


# --- Criterio 9: manda lo que deja ---


def test_la_captura_de_entrada_manda_sobre_el_perfil(cliente):
    guardar(cliente, PERFIL)
    id = abrir(cliente)
    capturar(
        cliente,
        id,
        "entrada",
        {**ENTRADA, "mesilla-derecha": [det("mando", 0.2, 0.8)], "escritorio": [
            det("telefono", 0.2, 0.5), det("botella", 0.8, 0.2)
        ]},
    )  # fmt: skip
    fijar(cliente, id)

    botella = estado(cliente)["obj-botella"]
    assert botella["zona_id"] == "escritorio"
    assert botella["texto"] == "escritorio, detrás a la derecha"
    assert botella["nivel"] == "imprescindible"


def test_guardar_el_perfil_despues_no_devuelve_la_botella_a_la_mesilla(cliente):
    test_la_captura_de_entrada_manda_sobre_el_perfil(cliente)

    guardar(cliente, PERFIL)

    assert estado(cliente)["obj-botella"]["zona_id"] == "escritorio"
