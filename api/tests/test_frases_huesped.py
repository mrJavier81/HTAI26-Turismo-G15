"""Criterios 2 a 6 de SPEC-017: «¿Qué hay aquí?» y «¿Dónde está…?».

Las frases son literales: las pruebas las comparan tal cual. Cada prueba
lleva el número del criterio que comprueba.
"""

from datetime import datetime

from app.contrato import Estado, ObjetoEstancia, Posicion
from app.dominio.textos import (
    NOTA_NO_ENCONTRADO,
    NOTA_SIN_CONFIRMAR,
    a_las,
    frase_donde_esta,
    frase_que_hay,
    frases_objeto,
    frases_zona,
)
from app.semilla import cargar_semilla
from tests.conftest import HUESPED, LIMPIEZA

HABITACION = cargar_semilla().habitaciones[0]
ZONAS = HABITACION.zonas
ZONA = {zona.id: zona for zona in ZONAS}

# 11:42 en Madrid, en invierno (UTC+1).
CONFIRMADO = "2026-12-03T10:42:00+00:00"
MISMO_DIA = datetime.fromisoformat("2026-12-03T18:00:00+00:00")
DIA_SIGUIENTE = datetime.fromisoformat("2026-12-04T09:00:00+00:00")


def objeto(
    clase: str, zona_id: str | None = "mesilla-derecha", **cambios
) -> ObjetoEstancia:
    datos = {
        "id": f"obj-{clase}",
        "clase": clase,
        "origen": "hotel",
        "nivel": "importante",
        "noche": False,
        "zona_id": zona_id,
        "posicion": Posicion(lateral="izquierda", fondo="delante") if zona_id else None,
        "cx": None,
        "cy": None,
        "texto": None,
        "situacion": "en_su_sitio",
        "nota": None,
        "confirmado_en": CONFIRMADO,
        "confirmado_por": "limpieza",
    }
    return ObjetoEstancia(**(datos | cambios))


def sin_confirmar(
    clase: str, zona_id: str = "mesilla-derecha", **cambios
) -> ObjetoEstancia:
    return objeto(
        clase,
        zona_id,
        situacion="sin_confirmar",
        confirmado_en=None,
        confirmado_por=None,
        **cambios,
    )


# --- Criterio 2: qué hay aquí ---


def test_2_una_zona_dice_lo_que_hay():
    objetos = [objeto("mando"), objeto("botella", origen="personal")]

    assert frase_que_hay(ZONA["mesilla-derecha"], objetos) == (
        "Mesilla derecha: mando y botella."
    )


def test_2_solo_nombra_los_objetos_de_esa_zona():
    objetos = [objeto("mando"), objeto("telefono", "escritorio")]

    assert frase_que_hay(ZONA["mesilla-derecha"], objetos) == "Mesilla derecha: mando."
    assert frase_que_hay(ZONA["escritorio"], objetos) == "Escritorio: teléfono."


def test_2_cuenta_lo_que_nadie_ha_comprobado_todavia():
    assert frase_que_hay(ZONA["mesilla-derecha"], [sin_confirmar("mando")]) == (
        "Mesilla derecha: mando."
    )


def test_2_no_nombra_lo_que_no_esta_ni_lo_que_no_se_ha_encontrado():
    objetos = [
        objeto(
            "vaso", "lavabo", situacion="retirado", nota="se ha retirado para lavar"
        ),
        sin_confirmar("cepillo", "lavabo", nota=NOTA_NO_ENCONTRADO),
        sin_confirmar("telefono", "lavabo", nota=NOTA_SIN_CONFIRMAR),
        objeto("libro", "lavabo", situacion="no_estaba", confirmado_en=None),
    ]

    assert frase_que_hay(ZONA["lavabo"], objetos) == "Lavabo: no hay nada anotado."


def test_2_tres_objetos_van_con_comas_y_una_y():
    objetos = [objeto("mando"), objeto("botella"), objeto("libro")]

    assert frase_que_hay(ZONA["mesilla-derecha"], objetos) == (
        "Mesilla derecha: mando, botella y libro."
    )


# --- Criterio 3: zona vacía ---


def test_3_una_zona_sin_objetos():
    assert frase_que_hay(ZONA["mesilla-izquierda"], [objeto("mando")]) == (
        "Mesilla izquierda: no hay nada anotado."
    )


def test_frases_zona_tiene_todas_las_zonas_de_la_habitacion():
    frases = frases_zona(ZONAS, [objeto("mando")])

    assert frases == {
        "mesilla-derecha": "Mesilla derecha: mando.",
        "mesilla-izquierda": "Mesilla izquierda: no hay nada anotado.",
        "escritorio": "Escritorio: no hay nada anotado.",
        "lavabo": "Lavabo: no hay nada anotado.",
    }


# --- Criterio 4: dónde está ---


def test_4_un_objeto_confirmado_dice_donde_esta_y_a_que_hora():
    assert frase_donde_esta(objeto("mando"), ZONAS, MISMO_DIA) == (
        "El mando está en la mesilla derecha, delante a la izquierda. "
        "Confirmado hoy a las 11:42."
    )


def test_4_con_su_articulo_y_el_de_la_zona():
    botella = objeto(
        "botella",
        "escritorio",
        posicion=Posicion(lateral="centro", fondo="centro"),
    )

    assert frase_donde_esta(botella, ZONAS, MISMO_DIA) == (
        "La botella está en el escritorio, en el centro. Confirmado hoy a las 11:42."
    )


def test_4_confirmado_otro_dia():
    assert frase_donde_esta(objeto("mando"), ZONAS, DIA_SIGUIENTE).endswith(
        "Confirmado ayer a las 11:42."
    )


def test_4_un_objeto_que_se_ha_dejado_en_otra_zona_dice_por_que():
    libro = objeto("libro", "escritorio", nota="se ha apartado del paso")

    assert frase_donde_esta(libro, ZONAS, MISMO_DIA) == (
        "El libro está en el escritorio, delante a la izquierda. "
        "Se ha apartado del paso. Confirmado hoy a las 11:42."
    )


def test_frases_objeto_tiene_una_frase_por_objeto():
    frases = frases_objeto([objeto("mando"), objeto("telefono", "escritorio")], ZONAS)

    assert set(frases) == {"obj-mando", "obj-telefono"}


# --- Criterio 5: sin confirmar ---


def test_5_un_objeto_que_nadie_ha_comprobado():
    assert frase_donde_esta(sin_confirmar("mando"), ZONAS, MISMO_DIA) == (
        "El mando está en la mesilla derecha, delante a la izquierda. "
        "Todavía no se ha comprobado."
    )


def test_5_uno_que_se_ha_buscado_y_no_esta_no_dice_que_esta():
    telefono = sin_confirmar("telefono", "escritorio", nota=NOTA_NO_ENCONTRADO)

    assert frase_donde_esta(telefono, ZONAS, MISMO_DIA) == (
        "El teléfono no se ha encontrado. "
        "Su sitio es el escritorio, delante a la izquierda."
    )


def test_5_uno_que_no_se_ha_podido_confirmar():
    cepillo = sin_confirmar("cepillo", "lavabo", nota=NOTA_SIN_CONFIRMAR)

    assert frase_donde_esta(cepillo, ZONAS, MISMO_DIA) == (
        "El cepillo de dientes no se ha podido confirmar. "
        "Su sitio es el lavabo, delante a la izquierda."
    )


def test_5_uno_que_la_captura_no_vio():
    libro = objeto("libro", situacion="no_estaba", confirmado_en=None)

    assert frase_donde_esta(libro, ZONAS, MISMO_DIA) == (
        "El libro no se vio en la última revisión. "
        "Su sitio es la mesilla derecha, delante a la izquierda."
    )


# --- Criterio 6: no está en su sitio ---


def test_6_un_objeto_retirado_dice_su_nota():
    vaso = objeto(
        "vaso", "lavabo", situacion="retirado", nota="se ha retirado para lavar"
    )

    assert (
        frase_donde_esta(vaso, ZONAS, MISMO_DIA) == "El vaso se ha retirado para lavar."
    )


def test_6_un_objeto_en_reparacion():
    telefono = objeto(
        "telefono", "escritorio", situacion="no_disponible", nota="está en reparación"
    )

    assert frase_donde_esta(telefono, ZONAS, MISMO_DIA) == (
        "El teléfono está en reparación."
    )


def test_6_sin_nota_lo_dice_igual():
    assert frase_donde_esta(objeto("vaso", situacion="retirado"), ZONAS) == (
        "El vaso se ha retirado."
    )
    assert frase_donde_esta(objeto("vaso", situacion="no_disponible"), ZONAS) == (
        "El vaso no está disponible."
    )


def test_un_objeto_sin_sitio_anotado():
    assert frase_donde_esta(objeto("libro", None), ZONAS) == (
        "No hay ningún sitio anotado para el libro."
    )


# --- El estado del huésped trae las frases ---


def test_el_estado_trae_las_frases_de_los_objetos_y_las_zonas(cliente):
    respuesta = cliente.get("/estancias/est-demo/estado", headers=HUESPED)

    estado = Estado.model_validate(respuesta.json())
    assert estado.frases_objeto == {
        "obj-mando": "El mando está en la mesilla derecha, delante a la izquierda. "
        "Todavía no se ha comprobado.",
        "obj-telefono": "El teléfono está en el escritorio, a la izquierda. "
        "Todavía no se ha comprobado.",
        "obj-vaso": "El vaso está en el lavabo, detrás a la derecha. "
        "Todavía no se ha comprobado.",
    }
    assert estado.frases_zona == {
        "mesilla-derecha": "Mesilla derecha: mando.",
        "mesilla-izquierda": "Mesilla izquierda: no hay nada anotado.",
        "escritorio": "Escritorio: teléfono.",
        "lavabo": "Lavabo: vaso.",
    }


def test_el_estado_dice_lo_que_ha_cambiado_tras_un_cierre(cliente, almacen):
    objetos = almacen.objetos("est-demo")
    for o in objetos:
        if o.clase == "mando":
            o.situacion, o.confirmado_en = "en_su_sitio", CONFIRMADO
        if o.clase == "vaso":
            o.situacion, o.nota = "retirado", "se ha retirado para lavar"
    almacen.guardar_objetos("est-demo", objetos)

    estado = cliente.get("/estancias/est-demo/estado", headers=HUESPED).json()

    assert estado["frases_objeto"]["obj-mando"].startswith(
        "El mando está en la mesilla derecha, delante a la izquierda. Confirmado"
    )
    assert estado["frases_objeto"]["obj-vaso"] == "El vaso se ha retirado para lavar."
    assert estado["frases_zona"]["lavabo"] == "Lavabo: no hay nada anotado."


def test_tras_un_cierre_de_verdad_las_frases_cuentan_lo_que_se_ha_visto(cliente):
    """Criterios 2, 3, 4 y 6 con el bucle entero: entrada, salida y cierre."""
    from tests.test_intervenciones import (
        ENTRADA,
        capturar,
        confirmar,
        despejar_pasos,
        en_salida,
    )

    id = en_salida(cliente)
    salida = {zona: dets for zona, dets in ENTRADA.items() if zona != "lavabo"}
    salida["lavabo"] = [d for d in ENTRADA["lavabo"] if d["clase"] != "vaso"]
    capturar(cliente, id, "salida", salida)
    despejar_pasos(cliente, id)
    respuesta = confirmar(
        cliente,
        id,
        "obj-vaso",
        "justificado",
        motivo="retirado_para_lavar",
        nueva_zona_id=None,
    )
    assert respuesta.status_code == 200, respuesta.text
    cerrar = cliente.post(
        f"/intervenciones/{id}/cerrar", json={"motivos": {}}, headers=LIMPIEZA
    )
    assert cerrar.status_code == 200, cerrar.text
    hora = a_las(cerrar.json()["intervencion"]["cerrada_en"])

    estado = cliente.get("/estancias/est-demo/estado", headers=HUESPED).json()

    assert (
        estado["frases_zona"]["mesilla-derecha"] == "Mesilla derecha: mando y botella."
    )
    assert estado["frases_zona"]["mesilla-izquierda"] == (
        "Mesilla izquierda: no hay nada anotado."
    )
    assert estado["frases_zona"]["lavabo"] == "Lavabo: cepillo de dientes."
    assert estado["frases_objeto"]["obj-mando"] == (
        "El mando está en la mesilla derecha, delante a la izquierda. "
        f"Confirmado hoy {hora}."
    )
    assert estado["frases_objeto"]["obj-vaso"] == "El vaso se ha retirado para lavar."
