"""El almacén en memoria y los objetos de partida de cada estancia."""

from app.almacen import AlmacenMemoria
from app.contrato import Aviso
from app.dominio.estancia import objetos_iniciales
from app.semilla import cargar_semilla


def test_cada_estancia_empieza_con_los_objetos_del_hotel_sin_confirmar():
    almacen = AlmacenMemoria()

    for estancia_id in ["est-demo", "est-vuelta"]:
        objetos = almacen.objetos(estancia_id)
        assert [o.id for o in objetos] == ["obj-mando", "obj-telefono", "obj-vaso"]
        assert all(o.origen == "hotel" for o in objetos)
        assert all(o.situacion == "sin_confirmar" for o in objetos)
        assert all(o.cx is None and o.cy is None for o in objetos)


def test_los_objetos_del_hotel_llevan_su_texto_de_posicion():
    textos = {o.clase: o.texto for o in AlmacenMemoria().objetos("est-demo")}

    assert textos == {
        "mando": "mesilla derecha, delante a la izquierda",
        "telefono": "escritorio, a la izquierda",
        "vaso": "lavabo, detrás a la derecha",
    }


def test_el_nivel_sale_del_perfil_y_si_no_esta_es_importante():
    semilla = cargar_semilla()
    habitacion = semilla.habitaciones[0]
    perfil = semilla.estancias[0].perfil.model_copy(deep=True)
    perfil.objetos[0] = perfil.objetos[0].model_copy(
        update={"clase": "mando", "origen": "hotel", "nivel": "imprescindible"}
    )

    niveles = {o.clase: o.nivel for o in objetos_iniciales(habitacion, perfil)}

    assert niveles == {
        "mando": "imprescindible",
        "telefono": "importante",
        "vaso": "importante",
    }


def test_lo_que_devuelve_es_una_copia():
    almacen = AlmacenMemoria()

    estancia = almacen.estancia("est-demo")
    estancia.estado = "finalizada"
    almacen.objetos("est-demo")[0].situacion = "en_su_sitio"

    assert almacen.estancia("est-demo").estado == "activa"
    assert almacen.objetos("est-demo")[0].situacion == "sin_confirmar"


def test_busca_por_codigo_y_la_estancia_activa_de_la_habitacion():
    almacen = AlmacenMemoria()

    assert almacen.estancia_por_codigo("214002").id == "est-vuelta"
    assert almacen.estancia_por_codigo("000000") is None
    assert almacen.estancia_activa("214").id == "est-demo"
    assert almacen.estancia_activa("999") is None


def test_guarda_y_borra_avisos():
    almacen = AlmacenMemoria()
    aviso = Aviso(
        id="av-1",
        estancia_id="est-demo",
        fecha="2026-12-03T11:42:00+01:00",
        tipo="intervencion_cerrada",
        texto="Limpieza terminada a las 11:42. Todo en su sitio.",
        se_puede_deshacer=False,
    )

    almacen.guardar_aviso(aviso)
    almacen.guardar_aviso(aviso)
    assert [a.id for a in almacen.avisos("est-demo")] == ["av-1"]

    almacen.borrar_avisos("est-demo")
    assert almacen.avisos("est-demo") == []


def test_actualizar_un_aviso_no_cambia_el_orden_y_se_encuentra_por_id():
    almacen = AlmacenMemoria()
    primero, segundo = (
        Aviso(
            id=f"av-{n}",
            estancia_id="est-demo",
            fecha=f"2026-12-03T11:4{n}:00+01:00",
            tipo="perfil_actualizado",
            texto="He anotado el cepillo de dientes a la izquierda del lavabo.",
            se_puede_deshacer=True,
        )
        for n in (1, 2)
    )
    almacen.guardar_aviso(primero)
    almacen.guardar_aviso(segundo)

    almacen.guardar_aviso(primero.model_copy(update={"se_puede_deshacer": False}))

    assert [a.id for a in almacen.avisos("est-demo")] == ["av-1", "av-2"]
    assert almacen.aviso("av-1").se_puede_deshacer is False
    assert almacen.aviso("av-9") is None


def test_reiniciar_lo_deja_como_recien_arrancado():
    almacen = AlmacenMemoria()
    estancia = almacen.estancia("est-demo")
    estancia.perfil = None
    almacen.guardar_estancia(estancia)
    almacen.guardar_objetos("est-demo", [])

    almacen.reiniciar()

    assert almacen.estancia("est-demo").perfil is not None
    assert len(almacen.objetos("est-demo")) == 3
