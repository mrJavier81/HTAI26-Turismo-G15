"""Panel de recepción: crear estancias y ver su resumen (SPEC-025)."""

import pytest

from app.contrato import Aviso
from tests.conftest import HUESPED, LIMPIEZA, MANTENIMIENTO, RECEPCION

NUEVA = {"habitacion_id": "214", "desde": "2026-12-03", "hasta": "2026-12-06"}


def test_crear_una_estancia_devuelve_un_codigo_con_el_que_se_vincula(cliente):
    r = cliente.post("/estancias", json=NUEVA, headers=RECEPCION)
    assert r.status_code == 201
    cuerpo = r.json()
    codigo = cuerpo["codigo"]
    assert len(codigo) == 6 and codigo.isdigit()
    assert cuerpo["estancia"]["estado"] == "reservada"
    assert cuerpo["estancia"]["desde"] == "2026-12-03"
    assert "codigo" not in cuerpo["estancia"]
    assert "perfil" not in cuerpo["estancia"]

    v = cliente.post(
        "/estancias/vincular", json={"codigo": codigo}, headers={"X-Rol": "huesped"}
    )
    assert v.status_code == 200
    assert v.json()["estancia"]["id"] == cuerpo["estancia"]["id"]

    estado = cliente.get(
        f"/estancias/{cuerpo['estancia']['id']}/estado",
        headers={"X-Rol": "huesped", "X-Codigo-Estancia": codigo},
    )
    assert estado.status_code == 200
    assert estado.json()["objetos"], "trae los objetos del hotel en su sitio"


def test_cada_estancia_tiene_un_codigo_distinto(cliente):
    codigos = {
        cliente.post("/estancias", json=NUEVA, headers=RECEPCION).json()["codigo"]
        for _ in range(3)
    }
    assert len(codigos) == 3
    assert not codigos & {"214001", "214002"}, "no repite los de la semilla"


@pytest.mark.parametrize("cabeceras", [HUESPED, LIMPIEZA, MANTENIMIENTO])
def test_solo_recepcion_crea_y_lista(cliente, cabeceras):
    assert cliente.post("/estancias", json=NUEVA, headers=cabeceras).status_code == 403
    assert cliente.get("/estancias", headers=cabeceras).status_code == 403


def test_sin_rol_da_401(cliente):
    assert cliente.get("/estancias").status_code == 401


def test_una_habitacion_que_no_existe_da_404_con_una_frase(cliente):
    r = cliente.post(
        "/estancias", json={**NUEVA, "habitacion_id": "999"}, headers=RECEPCION
    )
    assert r.status_code == 404
    assert "999" in r.json()["detail"]


@pytest.mark.parametrize(
    ("fechas", "frase"),
    [
        ({"desde": "3/12/2026"}, "año-mes-día"),
        ({"hasta": "mañana"}, "año-mes-día"),
        ({"desde": "2026-12-06", "hasta": "2026-12-03"}, "antes"),
    ],
)
def test_fechas_mal_dan_422_y_dicen_como_arreglarlo(cliente, fechas, frase):
    r = cliente.post("/estancias", json={**NUEVA, **fechas}, headers=RECEPCION)
    assert r.status_code == 422
    assert frase in r.json()["detail"]


def test_crear_rechaza_campos_de_mas(cliente):
    r = cliente.post("/estancias", json={**NUEVA, "nombre": "Ana"}, headers=RECEPCION)
    assert r.status_code == 422


def test_la_lista_trae_las_de_la_semilla_y_las_nuevas(cliente):
    nueva = cliente.post("/estancias", json=NUEVA, headers=RECEPCION).json()
    r = cliente.get("/estancias", headers=RECEPCION)
    assert r.status_code == 200
    ids = [e["estancia"]["id"] for e in r.json()]
    assert {"est-demo", "est-vuelta", nueva["estancia"]["id"]} <= set(ids)
    desdes = [e["estancia"]["desde"] for e in r.json()]
    assert desdes == sorted(desdes, reverse=True)


def test_el_resumen_cuenta_sin_ensenar_nada_del_huesped(cliente, almacen):
    almacen.guardar_aviso(
        Aviso(
            id="av-prueba",
            estancia_id="est-demo",
            fecha="2026-11-30T10:00:00+00:00",
            tipo="intervencion_cerrada",
            texto="Hemos limpiado tu habitación. Todo está en su sitio.",
            se_puede_deshacer=False,
        )
    )
    r = cliente.get("/estancias", headers=RECEPCION)
    demo = next(e for e in r.json() if e["estancia"]["id"] == "est-demo")

    assert set(demo) == {
        "estancia",
        "codigo",
        "ultima_intervencion",
        "objetos",
        "avisos",
    }
    assert demo["codigo"] == "214001"
    assert demo["avisos"] == 1
    assert sum(demo["objetos"].values()) == len(almacen.objetos("est-demo"))
    assert "perfil" not in demo["estancia"]
    texto = r.text
    assert "Hemos limpiado" not in texto, "no lleva el texto de los avisos"
    assert "posicion" not in texto and "zona_id" not in texto
