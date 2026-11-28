from fastapi.testclient import TestClient

from app.main import app


def test_salud_devuelve_ok():
    with TestClient(app) as cliente:
        respuesta = cliente.get("/salud")

    assert respuesta.status_code == 200
    assert respuesta.json() == {"estado": "ok"}


def test_cors_abierto():
    with TestClient(app) as cliente:
        respuesta = cliente.get(
            "/salud", headers={"Origin": "https://otro-host.example"}
        )

    assert respuesta.headers["access-control-allow-origin"] == "*"


def test_la_semilla_se_carga_al_arrancar():
    with TestClient(app):
        assert app.state.semilla.habitaciones[0].id == "214"
