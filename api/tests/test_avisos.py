"""Criterio 15 de SPEC-006: guardar los avisos y servirlos."""

from datetime import UTC, datetime
from urllib.parse import quote

from fastapi.testclient import TestClient

from app.almacen import Almacen
from app.contrato import Aviso
from app.dominio.avisos import registrar_aviso

from .conftest import HUESPED, LIMPIEZA

URL = "/estancias/est-demo/avisos"


def fecha(texto: str) -> datetime:
    return datetime.fromisoformat(texto)


def sembrar(almacen: Almacen) -> list[Aviso]:
    """Tres avisos guardados fuera de orden: el del medio, el primero y el último."""
    medio = registrar_aviso(
        almacen,
        "est-demo",
        "intervencion_cerrada",
        "Segundo.",
        fecha=fecha("2026-12-03T11:00:00+00:00"),
    )
    primero = registrar_aviso(
        almacen,
        "est-demo",
        "entrada_prevista",
        "Primero.",
        fecha=fecha("2026-12-03T10:00:00+00:00"),
    )
    ultimo = registrar_aviso(
        almacen,
        "est-demo",
        "intervencion_cerrada",
        "Tercero.",
        fecha=fecha("2026-12-03T12:00:00+00:00"),
    )
    return [primero, medio, ultimo]


def textos(respuesta) -> list[str]:
    return [Aviso.model_validate(a).texto for a in respuesta.json()]


def test_15_sin_avisos_lista_vacia(cliente: TestClient) -> None:
    respuesta = cliente.get(URL, headers=HUESPED)
    assert respuesta.status_code == 200
    assert respuesta.json() == []


def test_15_del_mas_antiguo_al_mas_reciente(
    cliente: TestClient, almacen: Almacen
) -> None:
    sembrar(almacen)
    respuesta = cliente.get(URL, headers=HUESPED)
    assert respuesta.status_code == 200
    assert textos(respuesta) == ["Primero.", "Segundo.", "Tercero."]


def test_15_desde_solo_los_posteriores(cliente: TestClient, almacen: Almacen) -> None:
    primero, medio, _ = sembrar(almacen)
    respuesta = cliente.get(URL, headers=HUESPED, params={"desde": primero.fecha})
    assert textos(respuesta) == ["Segundo.", "Tercero."]
    respuesta = cliente.get(URL, headers=HUESPED, params={"desde": medio.fecha})
    assert textos(respuesta) == ["Tercero."]


def test_15_desde_en_otra_zona_horaria(cliente: TestClient, almacen: Almacen) -> None:
    sembrar(almacen)
    # 12:30 en Madrid son las 11:30 UTC: solo queda el de las 12:00 UTC.
    respuesta = cliente.get(
        URL, headers=HUESPED, params={"desde": "2026-12-03T12:30:00+01:00"}
    )
    assert textos(respuesta) == ["Tercero."]


def test_15_desde_con_el_mas_sin_codificar(
    cliente: TestClient, almacen: Almacen
) -> None:
    sembrar(almacen)
    # «?desde=…+01:00» sin codificar: el «+» llega como espacio.
    respuesta = cliente.get(f"{URL}?desde=2026-12-03T12:30:00+01:00", headers=HUESPED)
    assert respuesta.status_code == 200
    assert textos(respuesta) == ["Tercero."]
    codificado = quote("2026-12-03T12:30:00+01:00")
    assert textos(cliente.get(f"{URL}?desde={codificado}", headers=HUESPED)) == [
        "Tercero."
    ]


def test_15_desde_mal_escrito_da_422(cliente: TestClient) -> None:
    respuesta = cliente.get(URL, headers=HUESPED, params={"desde": "ayer"})
    assert respuesta.status_code == 422
    assert "ayer" in respuesta.json()["detail"]


def test_15_sin_el_codigo_403(cliente: TestClient, almacen: Almacen) -> None:
    sembrar(almacen)
    assert cliente.get(URL, headers={"X-Rol": "huesped"}).status_code == 403
    otro = {"X-Rol": "huesped", "X-Codigo-Estancia": "214002"}
    assert cliente.get(URL, headers=otro).status_code == 403


def test_15_el_personal_no_ve_los_avisos(cliente: TestClient) -> None:
    assert cliente.get(URL, headers=LIMPIEZA).status_code == 403
    assert cliente.get(URL).status_code == 401


def test_registrar_aviso_lo_guarda_completo(almacen: Almacen) -> None:
    aviso = registrar_aviso(
        almacen, "est-demo", "intervencion_cerrada", "Limpieza terminada."
    )
    assert almacen.avisos("est-demo") == [aviso]
    assert aviso.id.startswith("av-")
    assert aviso.se_puede_deshacer is False
    assert datetime.fromisoformat(aviso.fecha).tzinfo is not None


def test_dos_avisos_del_mismo_segundo_no_se_pierden(
    cliente: TestClient, almacen: Almacen
) -> None:
    un_segundo = datetime(2026, 12, 3, 10, 42, 0, tzinfo=UTC)
    primero = registrar_aviso(
        almacen, "est-demo", "intervencion_cerrada", "A.", fecha=un_segundo
    )
    registrar_aviso(
        almacen,
        "est-demo",
        "perfil_actualizado",
        "B.",
        fecha=un_segundo.replace(microsecond=500),
    )
    respuesta = cliente.get(URL, headers=HUESPED, params={"desde": primero.fecha})
    assert textos(respuesta) == ["B."]


def test_borrar_mis_datos_borra_los_avisos(
    cliente: TestClient, almacen: Almacen
) -> None:
    sembrar(almacen)
    assert (
        cliente.delete("/estancias/est-demo/datos", headers=HUESPED).status_code == 204
    )
    assert cliente.get(URL, headers=HUESPED).json() == []
