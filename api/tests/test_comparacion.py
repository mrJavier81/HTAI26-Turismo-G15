"""Criterios de aceptación de SPEC-004: el motor de comparación.

Cada prueba lleva el número del criterio que comprueba.
"""

import pytest

from app.contrato import (
    ConfirmacionHecho,
    ConfirmacionJustificado,
    Deteccion,
    ItemChecklist,
    ObjetoEstancia,
    PasoChecklist,
    Posicion,
    Ubicacion,
)
from app.dominio.comparacion import (
    TOLERANCIA_MISMO_SITIO,
    Lugar,
    comparar,
    evaluar_cierre,
    mismo_sitio,
)

TODAS = ["mesilla-derecha", "mesilla-izquierda", "escritorio", "lavabo"]

# --- Ayudas para escribir los casos ---


def tercio(cx: float, cy: float) -> Posicion:
    """La posición por tercios del contrato, §4."""
    lateral = "izquierda" if cx < 1 / 3 else "centro" if cx < 2 / 3 else "derecha"
    fondo = "detras" if cy < 1 / 3 else "centro" if cy < 2 / 3 else "delante"
    return Posicion(lateral=lateral, fondo=fondo)


def objeto(
    id: str,
    clase: str,
    zona_id: str | None,
    cx: float | None = 0.2,
    cy: float | None = 0.8,
    nivel: str = "importante",
    situacion: str = "en_su_sitio",
) -> ObjetoEstancia:
    posicion = tercio(cx if cx is not None else 0.5, cy if cy is not None else 0.5)
    return ObjetoEstancia(
        id=id,
        clase=clase,
        origen="hotel",
        nivel=nivel,
        noche=False,
        zona_id=zona_id,
        posicion=posicion if zona_id else None,
        cx=cx if zona_id else None,
        cy=cy if zona_id else None,
        texto=None,
        situacion=situacion,
        nota=None,
        confirmado_en=None,
        confirmado_por=None,
    )


def det(clase: str, cx: float = 0.2, cy: float = 0.8, confianza=0.9) -> Deteccion:
    return Deteccion(
        clase=clase, confianza=confianza, posicion=tercio(cx, cy), cx=cx, cy=cy
    )


def mando(**kwargs) -> ObjetoEstancia:
    """El mando, con la referencia en la mesilla derecha, delante a la izquierda."""
    return objeto("obj-mando", "mando", "mesilla-derecha", **kwargs)


def por_id(items: list[ItemChecklist]) -> dict[str, ItemChecklist]:
    return {i.objeto_id: i for i in items}


# --- mismo_sitio ---


def test_mismo_sitio_mismo_tercio():
    a = Lugar("lavabo", tercio(0.1, 0.9), 0.1, 0.9)
    b = Lugar("lavabo", tercio(0.3, 0.7), 0.3, 0.7)
    assert mismo_sitio(a, b)


def test_mismo_sitio_otra_zona_nunca():
    a = Lugar("mesilla-derecha", tercio(0.2, 0.8), 0.2, 0.8)
    b = Lugar("mesilla-izquierda", tercio(0.2, 0.8), 0.2, 0.8)
    assert not mismo_sitio(a, b)


def test_mismo_sitio_a_la_tolerancia_justa():
    assert TOLERANCIA_MISMO_SITIO == 0.15
    a = Lugar("lavabo", tercio(0.30, 0.5), 0.30, 0.5)
    b = Lugar("lavabo", tercio(0.45, 0.5), 0.45, 0.5)
    assert mismo_sitio(a, b)


def test_mismo_sitio_sin_centros_solo_cuenta_el_tercio():
    a = Lugar("lavabo", tercio(0.32, 0.5))
    b = Lugar("lavabo", tercio(0.35, 0.5), 0.35, 0.5)
    assert not mismo_sitio(a, b)
    assert mismo_sitio(a, Lugar("lavabo", tercio(0.32, 0.5)))


# --- Comparar ---


def test_01_en_su_sitio():
    [item] = comparar([mando()], {"mesilla-derecha": [det("mando")]}, [], TODAS)

    assert item.estado == "ok"
    assert item.esperado.zona_id == "mesilla-derecha"
    assert item.esperado.posicion == Posicion(lateral="izquierda", fondo="delante")
    assert item.visto.zona_id == "mesilla-derecha"


def test_02_frontera_entre_tercios():
    referencia = mando(cx=0.32, cy=0.5)
    salida = {"mesilla-derecha": [det("mando", cx=0.35, cy=0.5)]}

    [item] = comparar([referencia], salida, [], TODAS)

    assert referencia.posicion != item.visto.posicion
    assert item.estado == "ok"


def test_03_movido_dentro_de_la_zona():
    salida = {"mesilla-derecha": [det("mando", cx=0.8, cy=0.8)]}

    [item] = comparar([mando()], salida, [], TODAS)

    assert item.estado == "movido"
    assert item.visto.zona_id == "mesilla-derecha"
    assert item.visto.posicion == Posicion(lateral="derecha", fondo="delante")


def test_04_movido_a_otra_zona_aunque_la_suya_no_se_haya_capturado():
    salida = {"escritorio": [det("mando", cx=0.5, cy=0.5)]}

    [item] = comparar([mando()], salida, [], TODAS)

    assert item.estado == "movido"
    assert item.visto.zona_id == "escritorio"
    assert item.visto.posicion == Posicion(lateral="centro", fondo="centro")


def test_05_falta():
    salida = {"mesilla-derecha": [], "escritorio": [det("telefono")]}

    [item] = comparar([mando()], salida, [], TODAS)

    assert item.estado == "falta"
    assert item.visto is None


@pytest.mark.parametrize("salida", [{}, {"escritorio": []}])
def test_06_pendiente(salida):
    [item] = comparar([mando()], salida, [], TODAS)

    assert item.estado == "pendiente"
    assert item.visto is None


def test_07_los_secundarios_no_generan_item():
    libro = objeto("obj-libro", "libro", "mesilla-izquierda", nivel="secundario")

    items = comparar([mando(), libro], {"mesilla-izquierda": []}, [], TODAS)

    assert [i.objeto_id for i in items] == ["obj-mando"]


def test_08_lo_que_no_estaba_no_genera_item():
    cepillo = objeto("obj-cepillo", "cepillo", "lavabo", situacion="no_estaba")

    items = comparar([mando(), cepillo], {"lavabo": []}, [], TODAS)

    assert [i.objeto_id for i in items] == ["obj-mando"]


def test_09_fuera_de_la_intervencion_no_genera_item():
    telefono = objeto("obj-telefono", "telefono", "escritorio")

    items = comparar([mando(), telefono], {}, [], ["escritorio"])

    assert [i.objeto_id for i in items] == ["obj-telefono"]


def test_sin_referencia_no_genera_item():
    nunca_visto = objeto("obj-botella", "botella", None, cx=None, cy=None)

    assert comparar([nunca_visto], {"mesilla-derecha": []}, [], TODAS) == []


@pytest.mark.parametrize(
    "salida",
    [
        {"mesilla-derecha": [det("mando")]},
        {"mesilla-derecha": [det("mando", cx=0.8, cy=0.2)]},
        {"mesilla-derecha": []},
        {},
    ],
    ids=["ok", "movido", "falta", "pendiente"],
)
def test_10_hecho_manda_sobre_el_detector(salida):
    hecho = ConfirmacionHecho(objeto_id="obj-mando", tipo="hecho")

    [item] = comparar([mando()], salida, [hecho], TODAS)

    assert item.estado == "hecho"


@pytest.mark.parametrize(
    ("motivo", "nueva_zona_id"),
    [("retirado_para_lavar", None), ("apartado_del_paso", "escritorio")],
)
def test_11_justificado_conserva_motivo_y_zona(motivo, nueva_zona_id):
    justificado = ConfirmacionJustificado(
        objeto_id="obj-mando",
        tipo="justificado",
        motivo=motivo,
        nueva_zona_id=nueva_zona_id,
    )

    [item] = comparar([mando()], {"mesilla-derecha": []}, [justificado], TODAS)

    assert item.estado == "justificado"
    assert item.motivo == motivo
    assert item.nueva_zona_id == nueva_zona_id


def test_la_ultima_confirmacion_manda():
    confirmaciones = [
        ConfirmacionJustificado(
            objeto_id="obj-mando",
            tipo="justificado",
            motivo="en_reparacion",
            nueva_zona_id=None,
        ),
        ConfirmacionHecho(objeto_id="obj-mando", tipo="hecho"),
    ]

    [item] = comparar([mando()], {}, confirmaciones, TODAS)

    assert item.estado == "hecho"
    assert item.motivo is None


@pytest.mark.parametrize("orden", [1, -1], ids=["lavabo-primero", "mesilla-primero"])
def test_12_dos_objetos_de_la_misma_clase(orden):
    vaso_lavabo = objeto("obj-vaso-lavabo", "vaso", "lavabo")
    vaso_mesilla = objeto("obj-vaso-mesilla", "vaso", "mesilla-izquierda")
    salida = {"lavabo": [det("vaso")], "mesilla-izquierda": []}

    items = por_id(comparar([vaso_lavabo, vaso_mesilla][::orden], salida, [], TODAS))

    assert items["obj-vaso-lavabo"].estado == "ok"
    assert items["obj-vaso-mesilla"].estado == "falta"


def test_12_solo_lo_que_sobra_explica_un_movido():
    vaso_lavabo = objeto("obj-vaso-lavabo", "vaso", "lavabo")
    vaso_mesilla = objeto("obj-vaso-mesilla", "vaso", "mesilla-izquierda")
    salida = {
        "mesilla-izquierda": [],
        "escritorio": [det("vaso", cx=0.5, cy=0.5)],
        "lavabo": [det("vaso")],
    }

    items = por_id(comparar([vaso_mesilla, vaso_lavabo], salida, [], TODAS))

    assert items["obj-vaso-lavabo"].estado == "ok"
    assert items["obj-vaso-mesilla"].estado == "movido"
    assert items["obj-vaso-mesilla"].visto.zona_id == "escritorio"


def test_13_lo_que_sobra_no_genera_item_ni_error():
    salida = {
        "mesilla-derecha": [det("mando"), det("libro", cx=0.8, cy=0.2)],
        "escritorio": [det("maleta", cx=0.5, cy=0.9), det("botella")],
    }

    items = comparar([mando()], salida, [], TODAS)

    assert [(i.objeto_id, i.estado) for i in items] == [("obj-mando", "ok")]


# --- Cerrar ---


def item(objeto_id: str, clase: str, nivel: str, estado: str) -> ItemChecklist:
    donde = Ubicacion(
        zona_id="mesilla-derecha",
        posicion=Posicion(lateral="izquierda", fondo="delante"),
        texto="mesilla derecha, delante a la izquierda",
    )
    return ItemChecklist(
        objeto_id=objeto_id,
        clase=clase,
        origen="personal",
        nivel=nivel,
        esperado=donde,
        estado=estado,
        visto=None,
        instruccion=None,
        motivo="retirado_para_lavar" if estado == "justificado" else None,
        nueva_zona_id=None,
        nota=None,
    )


def paso(estado: str = "despejado") -> PasoChecklist:
    return PasoChecklist(
        paso_id="cama-bano",
        nombre="de la cama al baño",
        estado=estado,
        obstaculos=["maleta"] if estado == "obstaculo" else [],
        instruccion=None,
    )


@pytest.mark.parametrize("estado", ["pendiente", "movido", "falta"])
def test_14_imprescindible_sin_resolver_bloquea(estado):
    botella = item("obj-botella", "botella", "imprescindible", estado)

    cierre = evaluar_cierre([botella], [paso()], {})

    assert not cierre.puede_cerrar
    assert len(cierre.bloqueos) == 1
    assert "botella" in cierre.bloqueos[0]


def test_14_un_motivo_no_desbloquea_un_imprescindible():
    botella = item("obj-botella", "botella", "imprescindible", "falta")

    cierre = evaluar_cierre([botella], [paso()], {"obj-botella": "No la encuentro"})

    assert not cierre.puede_cerrar


@pytest.mark.parametrize("estado", ["pendiente", "obstaculo"])
def test_15_zona_de_paso_sin_despejar_bloquea(estado):
    cierre = evaluar_cierre([], [paso(estado)], {})

    assert not cierre.puede_cerrar
    assert len(cierre.bloqueos) == 1
    assert "de la cama al baño" in cierre.bloqueos[0]


@pytest.mark.parametrize(
    "motivos", [{}, {"obj-cepillo": "  "}], ids=["sin", "en-blanco"]
)
def test_16_importante_sin_motivo(motivos):
    cepillo = item("obj-cepillo", "cepillo", "importante", "falta")

    cierre = evaluar_cierre([cepillo], [paso()], motivos)

    assert not cierre.puede_cerrar
    assert cierre.requiere_motivo == ["obj-cepillo"]


def test_17_importante_con_motivo():
    cepillo = item("obj-cepillo", "cepillo", "importante", "movido")

    cierre = evaluar_cierre(
        [cepillo], [paso()], {"obj-cepillo": "Está en la bolsa de aseo del huésped"}
    )

    assert cierre.puede_cerrar
    assert cierre.requiere_motivo == []


def test_18_todo_bien():
    items = [
        item("obj-mando", "mando", "importante", "ok"),
        item("obj-botella", "botella", "imprescindible", "hecho"),
        item("obj-vaso", "vaso", "importante", "justificado"),
    ]
    pasos = [paso(), paso().model_copy(update={"paso_id": "entrada-cama"})]

    cierre = evaluar_cierre(items, pasos, {})

    assert cierre.puede_cerrar
    assert cierre.bloqueos == []
    assert cierre.requiere_motivo == []


def test_de_comparar_a_cerrar():
    """El camino que hará SPEC-005: comparar y, con eso, decidir si se cierra."""
    botella = objeto(
        "obj-botella", "botella", "mesilla-izquierda", nivel="imprescindible"
    )
    salida = {zona: [] for zona in TODAS} | {"mesilla-izquierda": [det("botella")]}

    items = comparar([mando(), botella], salida, [], TODAS)
    cierre = evaluar_cierre(items, [paso()], {})

    assert [i.estado for i in items] == ["falta", "ok"]
    assert not cierre.puede_cerrar
    assert cierre.bloqueos == []
    assert cierre.requiere_motivo == ["obj-mando"]
