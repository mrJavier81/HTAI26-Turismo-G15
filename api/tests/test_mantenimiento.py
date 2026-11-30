"""Criterios de aceptación de SPEC-022: mantenimiento.

Cada prueba lleva el número del criterio que comprueba. La parte de pantalla
de los criterios 1, 3, 5 y 6 se comprueba en la web.
"""

import re
from datetime import datetime
from typing import get_args

import pytest

from app.contrato import (
    ClaseObjeto,
    ConfirmacionJustificado,
    Deteccion,
    Intervencion,
    ItemChecklist,
    ObjetoEstancia,
    Posicion,
    Ubicacion,
    UltimaIntervencion,
)
from app.dominio.comparacion import comparar
from app.dominio.intervencion import aplicar_cierre, fijar_referencia
from app.dominio.textos import aviso_cierre, nota_no_disponible, resumen_voz
from app.semilla import cargar_semilla
from tests.conftest import HUESPED, LIMPIEZA, MANTENIMIENTO
from tests.test_intervenciones import (
    ENTRADA,
    PASOS,
    abrir,
    capturar,
    det,
    en_salida,
    estados,
    fijar,
)
from tests.test_perfil import obj
from tests.test_perfil_actualizado import (
    CENTRO,
    CEPILLO_A_LA_DERECHA,
    DERECHA,
    IZQUIERDA,
    deshacer,
    guardar_perfil,
    leer_perfil,
    perfil,
)
from tests.test_perfil_actualizado import avisos as avisos_del_perfil

HABITACION = cargar_semilla().habitaciones[0]
ZONAS = HABITACION.zonas
ZONA = {zona.id: zona for zona in ZONAS}

# 16:05 en Madrid, en invierno (UTC+1).
CERRADA = "2026-12-03T15:05:00+00:00"
LIMPIADA = "2026-12-03T10:42:00+00:00"

SUSTITUIDO = (
    "Se ha sustituido el mando; está en la mesilla derecha, delante a la izquierda."
)
NO_DISPONIBLE = "El teléfono no está disponible: vuelve mañana."


# --- Ayudas de la lógica pura ---


def pos(fondo: str = "delante", lateral: str = "izquierda") -> Posicion:
    return Posicion(fondo=fondo, lateral=lateral)


def lugar(zona_id: str, posicion: Posicion | None = None) -> Ubicacion:
    return Ubicacion(zona_id=zona_id, posicion=posicion or pos(), texto="")


def item(
    clase: str,
    zona_id: str,
    estado: str = "ok",
    motivo: str | None = None,
    nota: str | None = None,
    visto: Ubicacion | None = None,
) -> ItemChecklist:
    return ItemChecklist(
        objeto_id=f"obj-{clase}",
        clase=clase,
        origen="hotel",
        nivel="importante",
        esperado=lugar(zona_id),
        estado=estado,
        visto=visto,
        instruccion=None,
        motivo=motivo,
        nueva_zona_id=None,
        nota=nota,
    )


def objeto(
    clase: str, zona_id: str, origen: str = "hotel", **cambios
) -> ObjetoEstancia:
    datos = {
        "id": f"obj-{clase}",
        "clase": clase,
        "origen": origen,
        "nivel": "importante",
        "noche": False,
        "zona_id": zona_id,
        "posicion": pos(),
        "cx": 0.2,
        "cy": 0.8,
        "texto": f"{ZONA[zona_id].nombre}, delante a la izquierda",
        "situacion": "sin_confirmar",
        "nota": None,
        "confirmado_en": None,
        "confirmado_por": None,
    }
    return ObjetoEstancia(**(datos | cambios))


def visto(clase: str, cx: float, cy: float) -> Deteccion:
    return Deteccion(**det(clase, cx, cy))


def cerrada(rol: str = "mantenimiento") -> Intervencion:
    return Intervencion(
        id="int-1",
        estancia_id="est-demo",
        rol=rol,
        fase="cerrada",
        zonas=[zona.id for zona in ZONAS],
        zonas_capturadas=[],
        iniciada_en="2026-12-03T15:00:00+00:00",
        cerrada_en=CERRADA,
    )


def sustituido(**cambios) -> ItemChecklist:
    return item("mando", "mesilla-derecha", "justificado", "sustituido", **cambios)


def no_disponible(nota: str | None = "vuelve mañana") -> ItemChecklist:
    return item("telefono", "escritorio", "justificado", "en_reparacion", nota=nota)


def cerrar_uno(
    it: ItemChecklist, obj: ObjetoEstancia, rol: str = "mantenimiento"
) -> ObjetoEstancia:
    [resultado] = aplicar_cierre([obj], [it], ZONAS, rol, CERRADA)
    return resultado


# --- Ayudas de los endpoints ---


def mantenimiento_en_salida(cliente, zonas: list[str], entrada=ENTRADA) -> str:
    """Una intervención de mantenimiento con la referencia fijada en esas zonas."""
    id = abrir(cliente, MANTENIMIENTO, zonas=zonas)
    capturar(cliente, id, "entrada", {z: entrada[z] for z in zonas}, MANTENIMIENTO)
    fijar(cliente, id, MANTENIMIENTO)
    return id


def justificar(cliente, id: str, objeto_id: str, motivo: str, **extra) -> dict:
    respuesta = cliente.post(
        f"/intervenciones/{id}/confirmaciones",
        json={
            "objeto_id": objeto_id,
            "tipo": "justificado",
            "motivo": motivo,
            "nueva_zona_id": None,
            **extra,
        },
        headers=MANTENIMIENTO,
    )
    assert respuesta.status_code == 200, respuesta.text
    return respuesta.json()


def despejar(cliente, id: str) -> None:
    for paso_id in PASOS:
        respuesta = cliente.put(
            f"/intervenciones/{id}/pasos/{paso_id}",
            json={"despejado": True, "obstaculos": []},
            headers=MANTENIMIENTO,
        )
        assert respuesta.status_code == 200, respuesta.text


def cerrar(cliente, id: str, headers=MANTENIMIENTO):
    return cliente.post(f"/intervenciones/{id}/cerrar", headers=headers)


def limpieza_cierra(cliente) -> None:
    """Limpieza revisa la habitación entera y lo deja todo confirmado."""
    id = en_salida(cliente)
    capturar(cliente, id, "salida", ENTRADA)
    for paso_id in PASOS:
        cliente.put(
            f"/intervenciones/{id}/pasos/{paso_id}",
            json={"despejado": True, "obstaculos": []},
            headers=LIMPIEZA,
        )
    assert cerrar(cliente, id, LIMPIEZA).status_code == 200


def objetos_del_huesped(cliente) -> dict[str, dict]:
    respuesta = cliente.get("/estancias/est-demo/estado", headers=HUESPED)
    assert respuesta.status_code == 200, respuesta.text
    return {o["id"]: o for o in respuesta.json()["objetos"]}


# --- Criterios 1 y 2: solo las zonas elegidas ---


def test_1_la_intervencion_se_crea_solo_con_las_zonas_elegidas(cliente):
    respuesta = cliente.post(
        "/estancias/est-demo/intervenciones",
        json={"zonas": ["mesilla-derecha"]},
        headers=MANTENIMIENTO,
    )

    assert respuesta.status_code == 201
    assert respuesta.json()["rol"] == "mantenimiento"
    assert respuesta.json()["zonas"] == ["mesilla-derecha"]


@pytest.mark.parametrize("fase", ["entrada", "salida"])
def test_2_las_capturas_solo_admiten_las_zonas_elegidas(cliente, fase):
    if fase == "entrada":
        id = abrir(cliente, MANTENIMIENTO, zonas=["mesilla-derecha"])
    else:
        id = mantenimiento_en_salida(cliente, ["mesilla-derecha"])

    fuera = cliente.put(
        f"/intervenciones/{id}/{fase}/escritorio",
        json={"detecciones": []},
        headers=MANTENIMIENTO,
    )

    assert fuera.status_code == 404
    assert "no es de esta intervención" in fuera.json()["detail"]


def test_2_la_referencia_se_fija_con_solo_las_zonas_elegidas(cliente):
    id = abrir(cliente, MANTENIMIENTO, zonas=["mesilla-derecha"])
    capturar(
        cliente,
        id,
        "entrada",
        {"mesilla-derecha": ENTRADA["mesilla-derecha"]},
        MANTENIMIENTO,
    )

    checklist = fijar(cliente, id, MANTENIMIENTO)

    # El teléfono y el vaso son de zonas que no se han elegido.
    assert estados(checklist) == {"obj-mando": "pendiente"}
    assert checklist["intervencion"]["zonas"] == ["mesilla-derecha"]


# --- Criterios 3 y 4: lo personal no llega ---


def test_4_ni_la_ficha_ni_el_checklist_traen_los_datos_de_lo_personal(cliente):
    limpieza_cierra(cliente)

    ficha = cliente.get("/habitaciones/214/ficha", headers=MANTENIMIENTO)
    id = mantenimiento_en_salida(cliente, ["mesilla-derecha", "lavabo"])
    checklist = cliente.get(f"/intervenciones/{id}/checklist", headers=MANTENIMIENTO)

    # En la ficha, lo personal llega sin clase, nivel ni posición.
    personales = [o for o in ficha.json()["objetos"] if o["origen"] == "personal"]
    assert len(personales) == 2
    for personal in personales:
        assert set(personal) == {"id", "origen", "zona_id", "situacion"}
    # En el checklist no llega: solo el mando y el vaso, que son del hotel.
    assert estados(checklist.json()) == {
        "obj-mando": "pendiente",
        "obj-vaso": "pendiente",
    }
    for respuesta in (ficha, checklist):
        assert "botella" not in respuesta.text
        assert "cepillo" not in respuesta.text


# --- Criterio 5: sustituido ---


def test_5_sustituido_y_visto_en_su_tercio_deja_el_item_resuelto(cliente):
    id = mantenimiento_en_salida(cliente, ["mesilla-derecha"])

    justificar(cliente, id, "obj-mando", "sustituido")
    checklist = capturar(
        cliente,
        id,
        "salida",
        {"mesilla-derecha": [det("mando", 0.2, 0.8)]},
        MANTENIMIENTO,
    )

    [mando] = checklist["items"]
    assert mando["estado"] == "justificado"
    assert mando["motivo"] == "sustituido"
    assert mando["visto"]["texto"] == "mesilla derecha, delante a la izquierda"
    assert checklist["requiere_motivo"] == []
    # Lo único que impide cerrar son las zonas de paso.
    assert len(checklist["bloqueos"]) == len(PASOS)


def test_5_al_cerrar_lo_sustituido_queda_en_su_sitio_y_confirmado():
    mando = cerrar_uno(sustituido(), objeto("mando", "mesilla-derecha"))

    assert mando.situacion == "en_su_sitio"
    assert mando.nota == "se ha sustituido"
    assert mando.confirmado_en == CERRADA
    assert mando.confirmado_por == "mantenimiento"
    assert (mando.zona_id, mando.posicion, mando.cx) == ("mesilla-derecha", pos(), 0.2)


def test_5_lo_sustituido_queda_anotado_donde_lo_vio_la_captura():
    alli = lugar("mesilla-derecha", pos("detras", "derecha"))

    mando = cerrar_uno(sustituido(visto=alli), objeto("mando", "mesilla-derecha"))

    assert mando.situacion == "en_su_sitio"
    assert mando.posicion == pos("detras", "derecha")
    assert mando.texto == "mesilla derecha, detrás a la derecha"
    assert (mando.cx, mando.cy) == (None, None)


# --- Criterio 6: no disponible ---


def test_6_no_disponible_con_nota_deja_el_item_justificado(cliente):
    id = mantenimiento_en_salida(cliente, ["escritorio"])

    checklist = justificar(
        cliente, id, "obj-telefono", "en_reparacion", nota="vuelve mañana"
    )

    [telefono] = checklist["items"]
    assert telefono["estado"] == "justificado"
    assert telefono["motivo"] == "en_reparacion"
    assert telefono["nota"] == "vuelve mañana"
    assert checklist["requiere_motivo"] == []


@pytest.mark.parametrize(
    ("motivo", "nota", "queda"),
    [
        ("en_reparacion", "  vuelve mañana ", "vuelve mañana"),
        ("en_reparacion", "   ", None),
        ("en_reparacion", None, None),
        # La nota solo acompaña a «No disponible».
        ("sustituido", "vuelve mañana", None),
        ("retirado_para_lavar", "vuelve mañana", None),
    ],
)
def test_6_la_nota_solo_se_guarda_con_no_disponible(motivo, nota, queda):
    confirmacion = ConfirmacionJustificado(
        objeto_id="obj-telefono",
        tipo="justificado",
        motivo=motivo,
        nueva_zona_id=None,
        nota=nota,
    )

    [telefono] = comparar(
        [objeto("telefono", "escritorio")], {}, [confirmacion], ["escritorio"]
    )

    assert telefono.estado == "justificado"
    assert telefono.nota == queda


@pytest.mark.parametrize(
    ("nota", "queda"),
    [
        ("vuelve mañana", "no está disponible: vuelve mañana"),
        (None, "no está disponible"),
    ],
)
def test_6_al_cerrar_lo_no_disponible_se_queda_con_su_nota(nota, queda):
    telefono = cerrar_uno(no_disponible(nota), objeto("telefono", "escritorio"))

    assert telefono.situacion == "no_disponible"
    assert telefono.nota == queda
    assert telefono.confirmado_por == "mantenimiento"


@pytest.mark.parametrize(
    ("nota", "queda"),
    [
        ("vuelve mañana", "no está disponible: vuelve mañana"),
        ("  Vuelve mañana.  ", "no está disponible: Vuelve mañana"),
        ("", "no está disponible"),
        (" . ", "no está disponible"),
        (None, "no está disponible"),
    ],
)
def test_6_la_nota_va_sin_espacios_de_sobra_ni_punto_final(nota, queda):
    assert nota_no_disponible(nota) == queda


# --- Criterio 7: el aviso ---


def test_7_el_aviso_dice_lo_sustituido_con_su_sitio_y_lo_no_disponible_con_su_nota():
    texto = aviso_cierre(cerrada(), [sustituido(), no_disponible()], ZONAS)

    assert texto.startswith("Mantenimiento ha terminado a las 16:05.")
    assert texto == (
        f"Mantenimiento ha terminado a las 16:05. {SUSTITUIDO} {NO_DISPONIBLE}"
    )


def test_7_lo_sustituido_va_antes_aunque_el_checklist_lo_traiga_despues():
    texto = aviso_cierre(cerrada(), [no_disponible(), sustituido()], ZONAS)

    assert texto.endswith(f"{SUSTITUIDO} {NO_DISPONIBLE}")


def test_7_sin_nota_solo_dice_que_no_esta_disponible():
    texto = aviso_cierre(cerrada(), [no_disponible(None)], ZONAS)

    assert texto == (
        "Mantenimiento ha terminado a las 16:05. El teléfono no está disponible."
    )


def test_7_el_aviso_dice_donde_se_ha_visto_lo_sustituido():
    alli = lugar("mesilla-derecha", pos("detras", "derecha"))

    texto = aviso_cierre(cerrada(), [sustituido(visto=alli)], ZONAS)

    assert texto.endswith(
        "Se ha sustituido el mando; está en la mesilla derecha, detrás a la derecha."
    )


def test_7_el_aviso_cuenta_despues_lo_demas():
    items = [
        sustituido(),
        item("vaso", "lavabo", "justificado", "retirado_para_lavar"),
        item("telefono", "escritorio", "falta"),
    ]

    texto = aviso_cierre(cerrada(), items, ZONAS)

    assert texto == (
        f"Mantenimiento ha terminado a las 16:05. {SUSTITUIDO} "
        "El vaso se ha retirado para lavar. "
        "No se ha podido confirmar el teléfono."
    )


def test_7_sin_nada_de_mantenimiento_el_aviso_es_como_el_de_limpieza():
    items = [
        item("mando", "mesilla-derecha"),
        item("vaso", "lavabo", "justificado", "retirado_para_lavar"),
    ]

    assert aviso_cierre(cerrada(), items, ZONAS) == (
        "Mantenimiento ha terminado a las 16:05. "
        "Todo en su sitio salvo: el vaso se ha retirado para lavar."
    )


@pytest.mark.parametrize("clase", get_args(ClaseObjeto))
def test_7_el_aviso_no_dice_nuevo_ni_nueva(clase):
    items = [
        item(clase, "mesilla-derecha", "justificado", "sustituido"),
        item(clase, "escritorio", "justificado", "en_reparacion", nota="vuelve mañana"),
    ]

    texto = aviso_cierre(cerrada(), items, ZONAS)

    assert not re.search(r"\bnuev[oa]s?\b", texto)


def test_7_al_escanear_la_puerta_se_oye_lo_mismo_que_en_el_aviso():
    ultima = UltimaIntervencion(
        rol="mantenimiento", cerrada_en=CERRADA, todo_en_su_sitio=False
    )

    texto = resumen_voz(
        HABITACION,
        ultima,
        [sustituido(), no_disponible()],
        ahora=datetime.fromisoformat(CERRADA),
    )

    assert texto == (
        f"Habitación 214. Revisada hoy a las 16:05. {SUSTITUIDO} {NO_DISPONIBLE}"
    )


# --- Criterios 7 y 8, de punta a punta ---


def test_7_y_8_mantenimiento_de_punta_a_punta(cliente):
    id = mantenimiento_en_salida(cliente, ["mesilla-derecha", "escritorio"])
    justificar(cliente, id, "obj-mando", "sustituido")
    justificar(cliente, id, "obj-telefono", "en_reparacion", nota="vuelve mañana")
    capturar(
        cliente,
        id,
        "salida",
        {"mesilla-derecha": [det("mando", 0.2, 0.8)], "escritorio": []},
        MANTENIMIENTO,
    )

    # Criterio 8: sin las zonas de paso no se cierra, como en limpieza.
    bloqueado = cerrar(cliente, id)
    assert bloqueado.status_code == 409
    assert len(bloqueado.json()["bloqueos"]) == len(PASOS)

    despejar(cliente, id)
    respuesta = cerrar(cliente, id)

    assert respuesta.status_code == 200, respuesta.text
    aviso = respuesta.json()["aviso"]["texto"]
    hora = r"a las? \d{1,2}:\d{2}"
    lo_que_queda = re.escape(f"{SUSTITUIDO} {NO_DISPONIBLE}")
    assert re.fullmatch(rf"Mantenimiento ha terminado {hora}\. {lo_que_queda}", aviso)

    estado = cliente.get("/estancias/est-demo/estado", headers=HUESPED).json()
    por_id = {o["id"]: o for o in estado["objetos"]}
    assert estado["resumen_voz"].endswith(f"{SUSTITUIDO} {NO_DISPONIBLE}")
    assert estado["frases_objeto"]["obj-telefono"] == NO_DISPONIBLE
    assert por_id["obj-telefono"]["situacion"] == "no_disponible"
    assert por_id["obj-mando"]["situacion"] == "en_su_sitio"
    assert por_id["obj-mando"]["confirmado_por"] == "mantenimiento"
    # El vaso es de una zona que no se ha elegido: nadie lo ha tocado.
    assert por_id["obj-vaso"]["situacion"] == "sin_confirmar"
    assert por_id["obj-vaso"]["confirmado_por"] is None


# --- Criterio 9: limpieza no cambia ---


def test_9_el_aviso_de_limpieza_sigue_igual_con_los_mismos_motivos():
    texto = aviso_cierre(cerrada("limpieza"), [sustituido(), no_disponible()], ZONAS)

    assert texto == (
        "Limpieza terminada a las 16:05. Todo en su sitio salvo: "
        "el mando se ha sustituido; el teléfono está en reparación."
    )


def test_9_el_cierre_de_limpieza_sigue_igual_con_los_mismos_motivos():
    alli = lugar("mesilla-derecha", pos("detras", "derecha"))

    mando = cerrar_uno(
        sustituido(visto=alli), objeto("mando", "mesilla-derecha"), "limpieza"
    )
    telefono = cerrar_uno(no_disponible(), objeto("telefono", "escritorio"), "limpieza")

    assert (mando.posicion, mando.cx, mando.nota) == (pos(), 0.2, "se ha sustituido")
    assert telefono.nota == "está en reparación"


def test_9_la_captura_de_limpieza_sigue_anotando_lo_personal():
    entrada = {"mesilla-derecha": [visto("mando", 0.2, 0.8), visto("libro", 0.5, 0.5)]}

    objetos = fijar_referencia(
        [objeto("mando", "mesilla-derecha")], entrada, [ZONA["mesilla-derecha"]], None
    )

    assert [(o.id, o.origen) for o in objetos] == [
        ("obj-mando", "hotel"),
        ("obj-libro", "personal"),
    ]


# --- Criterio 10: lo personal no se toca ---


def test_10_la_captura_de_mantenimiento_solo_mueve_los_objetos_del_hotel():
    botella = objeto(
        "botella",
        "mesilla-derecha",
        origen="personal",
        situacion="en_su_sitio",
        confirmado_en=LIMPIADA,
        confirmado_por="limpieza",
    )
    cepillo = objeto("cepillo", "mesilla-derecha", origen="personal")
    # El mando está en otro tercio, la botella también, el cepillo no se ve y
    # hay un libro que nadie tenía anotado.
    entrada = {
        "mesilla-derecha": [
            visto("mando", 0.8, 0.2),
            visto("botella", 0.5, 0.5),
            visto("libro", 0.2, 0.2),
        ]
    }

    mando, *personales = fijar_referencia(
        [objeto("mando", "mesilla-derecha"), botella, cepillo],
        entrada,
        [ZONA["mesilla-derecha"]],
        None,
        solo_hotel=True,
    )

    assert mando.posicion == pos("detras", "derecha")
    # Ni se mueven, ni pasan a `no_estaba`, ni aparece el libro.
    assert personales == [botella, cepillo]


def test_10_despues_de_mantenimiento_la_botella_sigue_como_la_dejo_limpieza(cliente):
    limpieza_cierra(cliente)
    antes = objetos_del_huesped(cliente)
    assert antes["obj-botella"]["situacion"] == "en_su_sitio"
    assert antes["obj-botella"]["confirmado_por"] == "limpieza"

    # Mantenimiento trabaja en la mesilla: la botella está en otro tercio.
    entrada = {"mesilla-derecha": [det("mando", 0.2, 0.8), det("botella", 0.2, 0.2)]}
    id = mantenimiento_en_salida(cliente, ["mesilla-derecha"], entrada)
    justificar(cliente, id, "obj-mando", "sustituido")
    capturar(cliente, id, "salida", entrada, MANTENIMIENTO)
    despejar(cliente, id)
    assert cerrar(cliente, id).status_code == 200

    despues = objetos_del_huesped(cliente)
    assert despues["obj-botella"] == antes["obj-botella"]
    assert despues["obj-cepillo"] == antes["obj-cepillo"]
    assert set(despues) == set(antes)


def test_10_la_captura_de_mantenimiento_no_crea_objetos_personales(cliente):
    # Sin limpieza antes: la botella y el cepillo aún no son objetos.
    antes = objetos_del_huesped(cliente)

    mantenimiento_en_salida(cliente, ["mesilla-derecha", "lavabo"])

    assert set(objetos_del_huesped(cliente)) == set(antes)
    assert "obj-botella" not in antes


# --- Criterio 10, con la SPEC-020: el perfil se actualiza solo ---
#
# La SPEC-020 anota en el perfil dónde ha visto la captura de entrada cada
# objeto, y se lo dice al huésped: «He anotado…». Mantenimiento no mira lo
# personal, así que su captura no anota nada de lo personal.


def test_10_una_foto_de_mantenimiento_no_anota_lo_personal_en_el_perfil(cliente):
    guardar_perfil(cliente, perfil(CEPILLO_A_LA_DERECHA))

    # En ENTRADA, el cepillo está a la izquierda del lavabo.
    mantenimiento_en_salida(cliente, ["lavabo"])

    assert avisos_del_perfil(cliente) == []
    assert leer_perfil(cliente)["cepillo"]["posicion"] == DERECHA


def test_10_mantenimiento_no_vuelve_a_anotar_lo_que_el_huesped_ha_deshecho(cliente):
    guardar_perfil(cliente, perfil(CEPILLO_A_LA_DERECHA))
    # Limpieza ve el cepillo a la izquierda y lo anota; el huésped lo deshace.
    limpieza_cierra(cliente)
    (anotado,) = avisos_del_perfil(cliente)
    assert deshacer(cliente, anotado["id"]).status_code == 200
    antes = avisos_del_perfil(cliente)

    # El cepillo sigue anotado a la izquierda, pero mantenimiento no lo ha visto.
    mantenimiento_en_salida(cliente, ["lavabo"])

    assert avisos_del_perfil(cliente) == antes
    assert leer_perfil(cliente)["cepillo"]["posicion"] == DERECHA


def test_10_mantenimiento_si_anota_los_objetos_del_hotel_de_su_zona(cliente):
    guardar_perfil(
        cliente,
        perfil(
            obj("vaso", "hotel", zona_id="lavabo", posicion=IZQUIERDA),
            obj("mando", "hotel", zona_id="mesilla-izquierda", posicion=CENTRO),
        ),
    )

    # En ENTRADA, el vaso está detrás a la derecha del lavabo. El mando está
    # en otra zona, que mantenimiento no ha elegido.
    mantenimiento_en_salida(cliente, ["lavabo"])

    assert [a["texto"] for a in avisos_del_perfil(cliente)] == [
        "He anotado el vaso detrás a la derecha del lavabo."
    ]
    assert leer_perfil(cliente)["mando"]["zona_id"] == "mesilla-izquierda"
