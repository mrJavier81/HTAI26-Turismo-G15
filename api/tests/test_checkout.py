import re

import pytest

from app.contrato import ObjetoPerfil
from app.dominio.checkout import ReferenciaPerfil, objetos_para_volver
from app.dominio.perfil import PERFIL_VACIO
from tests.conftest import HUESPED, LIMPIEZA
from tests.test_intervenciones import cerrar_sin_telefono, en_salida

SALIR = "/estancias/est-demo/checkout"
CARGAR = "/estancias/est-vuelta/perfil/cargar"
VUELTA = {**HUESPED, "X-Codigo-Estancia": "214002"}


def test_el_borrado_cubre_tambien_el_checklist_del_cierre(cliente, almacen):
    intervencion_id, _ = cerrar_sin_telefono(cliente)
    assert almacen.trabajo(intervencion_id).checklist_cierre
    assert almacen.avisos("est-demo")
    respuesta = cliente.post(SALIR, json={"perfil": "borrar"}, headers=HUESPED)
    assert respuesta.status_code == 200
    assert respuesta.json() is None
    assert almacen.estancia("est-demo").estado == "finalizada"
    assert almacen.estancia("est-demo").perfil is None
    assert not almacen.objetos("est-demo") and not almacen.avisos("est-demo")
    assert not almacen.intervenciones("est-demo")
    assert not almacen.trabajo(intervencion_id).entrada
    assert not almacen.trabajo(intervencion_id).checklist_cierre
    assert (
        cliente.post(
            "/estancias/vincular", json={"codigo": "214001"}, headers=HUESPED
        ).status_code
        == 410
    )
    assert (
        cliente.post(SALIR, json={"perfil": "guardar"}, headers=HUESPED).status_code
        == 410
    )


def test_ida_y_vuelta_solo_con_las_preferencias_de_la_entrada(cliente, almacen):
    perfil_de_casa = cliente.get("/estancias/est-demo/perfil", headers=HUESPED).json()
    botella_de_casa = next(
        o for o in perfil_de_casa["objetos"] if o["clase"] == "botella"
    )
    botella_de_casa["zona_id"] = "escritorio"
    botella_de_casa["posicion"] = {"lateral": "izquierda", "fondo": "centro"}
    assert (
        cliente.put(
            "/estancias/est-demo/perfil", json=perfil_de_casa, headers=HUESPED
        ).status_code
        == 200
    )
    en_salida(cliente)
    respuesta = cliente.post(SALIR, json={"perfil": "guardar"}, headers=HUESPED)
    codigo = respuesta.json()["codigo_perfil"]
    assert re.fullmatch(r"MS-[2-9A-HJ-NP-Z]{6}", codigo)
    assert not almacen.avisos("est-demo")
    assert not almacen.intervenciones("est-demo")
    assert (
        cliente.post(
            "/estancias/vincular", json={"codigo": "214002"}, headers=VUELTA
        ).status_code
        == 200
    )
    assert (
        cliente.post(
            CARGAR, json={"codigo_perfil": "MS-FALSO"}, headers=VUELTA
        ).status_code
        == 404
    )
    recuperado = cliente.post(CARGAR, json={"codigo_perfil": codigo}, headers=VUELTA)
    assert recuperado.status_code == 200
    perfil = recuperado.json()
    assert not perfil["preferencias"]["avisar_antes"] and not perfil["pasos_despejados"]
    assert all(
        set(o) == {"clase", "origen", "nivel", "noche", "zona_id", "posicion"}
        for o in perfil["objetos"]
    )
    objetos = cliente.get("/estancias/est-vuelta/estado", headers=VUELTA).json()[
        "objetos"
    ]
    botella = next(o for o in objetos if o["clase"] == "botella")
    assert botella["zona_id"] == "mesilla-derecha"
    assert botella["posicion"] == {"lateral": "derecha", "fondo": "delante"}
    assert botella["nivel"] == "imprescindible" and botella["noche"]
    assert all(o["situacion"] == "sin_confirmar" for o in objetos)
    cliente.post("/dev/reiniciar")
    assert (
        cliente.post(CARGAR, json={"codigo_perfil": codigo}, headers=VUELTA).status_code
        == 404
    )


@pytest.mark.parametrize(
    "ruta,cuerpo",
    [(SALIR, {"perfil": "guardar"}), (CARGAR, {"codigo_perfil": "MS-ABC234"})],
)
def test_solo_el_huesped_vinculado_puede_usarlo(cliente, ruta, cuerpo):
    assert cliente.post(ruta, json=cuerpo).status_code == 401
    assert cliente.post(ruta, json=cuerpo, headers=LIMPIEZA).status_code == 403
    otro = VUELTA if ruta == SALIR else HUESPED
    assert cliente.post(ruta, json=cuerpo, headers=otro).status_code == 403


def test_al_guardar_se_respeta_una_ubicacion_deshecha_despues_de_la_captura():
    visto = ObjetoPerfil(
        clase="cepillo",
        origen="personal",
        nivel="importante",
        noche=False,
        zona_id="lavabo",
        posicion={"lateral": "izquierda", "fondo": "centro"},
    )
    elegida = visto.model_copy(
        update={"posicion": visto.posicion.model_copy(update={"lateral": "derecha"})}
    )
    referencia = ReferenciaPerfil(visto=visto, al_fijar=visto)
    perfil = PERFIL_VACIO.model_copy(update={"objetos": [elegida]})
    assert objetos_para_volver(perfil, [referencia]) == [elegida]
    # Sin la actualización automática de la 020, también manda lo visto.
    assert objetos_para_volver(
        perfil, [ReferenciaPerfil(visto=visto, al_fijar=elegida)]
    ) == [visto]
