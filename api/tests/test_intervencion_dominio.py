"""SPEC-005, lógica pura: fijar la referencia, el checklist y los efectos del cierre.

Las pruebas de los endpoints, criterio a criterio, están en test_intervenciones.py.
"""

import pytest

from app.contrato import (
    ConfirmacionHecho,
    ConfirmacionJustificado,
    CuerpoPaso,
    Deteccion,
    Intervencion,
    ItemChecklist,
    ObjetoEstancia,
    ObjetoPerfil,
    Paso,
    Perfil,
    Posicion,
    Preferencias,
    Ubicacion,
    Zona,
)
from app.dominio.intervencion import (
    TrabajoIntervencion,
    aplicar_cierre,
    con_confirmacion,
    construir_checklist,
    fijar_referencia,
    objetos_sin_encontrar,
    todo_en_su_sitio,
)

ZONAS = [
    Zona(
        id="mesilla-derecha", nombre="mesilla derecha", articulo="la", area="dormitorio"
    ),
    Zona(id="escritorio", nombre="escritorio", articulo="el", area="dormitorio"),
    Zona(id="lavabo", nombre="lavabo", articulo="el", area="bano"),
]
FECHA = "2026-12-04T11:42:00+00:00"


def tercio(cx: float, cy: float) -> Posicion:
    lateral = "izquierda" if cx < 1 / 3 else "centro" if cx < 2 / 3 else "derecha"
    fondo = "detras" if cy < 1 / 3 else "centro" if cy < 2 / 3 else "delante"
    return Posicion(lateral=lateral, fondo=fondo)


def det(clase: str, cx: float = 0.2, cy: float = 0.8, confianza=0.9) -> Deteccion:
    return Deteccion(
        clase=clase, confianza=confianza, posicion=tercio(cx, cy), cx=cx, cy=cy
    )


def objeto(
    id: str,
    clase: str,
    zona_id: str | None,
    origen: str = "hotel",
    cx: float = 0.2,
    cy: float = 0.8,
    nivel: str = "importante",
) -> ObjetoEstancia:
    return ObjetoEstancia(
        id=id,
        clase=clase,
        origen=origen,
        nivel=nivel,
        noche=False,
        zona_id=zona_id,
        posicion=tercio(cx, cy) if zona_id else None,
        cx=cx if zona_id else None,
        cy=cy if zona_id else None,
        texto=None,
        situacion="sin_confirmar",
        nota=None,
        confirmado_en=None,
        confirmado_por=None,
    )


def perfil(*objetos: tuple[str, str, bool]) -> Perfil:
    return Perfil(
        objetos=[
            ObjetoPerfil(
                clase=clase,
                origen="personal",
                nivel=nivel,
                noche=noche,
                zona_id=None,
                posicion=None,
            )
            for clase, nivel, noche in objetos
        ],
        pasos_despejados=[],
        preferencias=Preferencias(avisar_antes=False, no_tocar=[]),
    )


def por_id(objetos: list[ObjetoEstancia]) -> dict[str, ObjetoEstancia]:
    return {o.id: o for o in objetos}


# --- Fijar la referencia ---


def test_fijar_mueve_la_referencia_a_donde_se_ha_visto():
    objetos = [objeto("obj-mando", "mando", "mesilla-derecha")]

    resultado = fijar_referencia(
        objetos, {"escritorio": [det("mando", 0.8, 0.2)]}, ZONAS, None
    )

    mando = por_id(resultado)["obj-mando"]
    assert mando.zona_id == "escritorio"
    assert mando.posicion == Posicion(lateral="derecha", fondo="detras")
    assert (mando.cx, mando.cy) == (0.8, 0.2)
    assert mando.texto == "escritorio, detrás a la derecha"
    assert mando.situacion == "sin_confirmar"


def test_fijar_crea_un_personal_con_el_nivel_y_la_noche_del_perfil():
    resultado = fijar_referencia(
        [],
        {"mesilla-derecha": [det("botella", 0.8, 0.8)]},
        ZONAS,
        perfil(("botella", "imprescindible", True)),
    )

    [botella] = resultado
    assert botella.id == "obj-botella"
    assert botella.origen == "personal"
    assert botella.nivel == "imprescindible"
    assert botella.noche is True
    assert botella.zona_id == "mesilla-derecha"
    assert botella.texto == "mesilla derecha, delante a la derecha"


def test_fijar_crea_un_personal_importante_si_el_perfil_no_dice_nada():
    resultado = fijar_referencia([], {"lavabo": [det("cepillo")]}, ZONAS, None)

    assert resultado[0].nivel == "importante"
    assert resultado[0].noche is False


def test_fijar_deja_en_no_estaba_lo_que_no_se_ha_visto():
    objetos = [objeto("obj-telefono", "telefono", "escritorio")]

    resultado = fijar_referencia(objetos, {"escritorio": []}, ZONAS, None)

    assert resultado[0].situacion == "no_estaba"


def test_fijar_no_toca_objetos_de_zonas_fuera_de_la_intervencion():
    objetos = [objeto("obj-telefono", "telefono", "escritorio")]
    solo_lavabo = [z for z in ZONAS if z.id == "lavabo"]

    resultado = fijar_referencia(objetos, {"lavabo": []}, solo_lavabo, None)

    assert resultado[0] == objetos[0]


def test_fijar_asigna_cada_deteccion_al_objeto_que_ya_estaba_en_esa_zona():
    objetos = [
        objeto("obj-vaso", "vaso", "lavabo"),
        objeto("obj-vaso-2", "vaso", "mesilla-derecha", origen="personal"),
    ]

    resultado = por_id(
        fijar_referencia(
            objetos,
            {
                "mesilla-derecha": [det("vaso", 0.5, 0.5)],
                "lavabo": [det("vaso", 0.8, 0.2)],
            },
            ZONAS,
            None,
        )
    )

    assert resultado["obj-vaso"].zona_id == "lavabo"
    assert resultado["obj-vaso"].posicion == Posicion(lateral="derecha", fondo="detras")
    assert resultado["obj-vaso-2"].zona_id == "mesilla-derecha"


def test_fijar_si_no_hay_objeto_en_la_zona_usa_el_libre_y_si_no_crea_otro():
    objetos = [objeto("obj-vaso", "vaso", "lavabo")]

    resultado = fijar_referencia(
        objetos,
        {"mesilla-derecha": [det("vaso", confianza=0.9)], "escritorio": [det("vaso")]},
        ZONAS,
        None,
    )

    assert [(o.id, o.zona_id, o.origen) for o in resultado] == [
        ("obj-vaso", "mesilla-derecha", "hotel"),
        ("obj-vaso-2", "escritorio", "personal"),
    ]


def test_fijar_un_objeto_por_clase_y_zona_con_la_deteccion_mas_segura():
    resultado = fijar_referencia(
        [],
        {"lavabo": [det("cepillo", 0.2, 0.2, 0.4), det("cepillo", 0.8, 0.8, 0.9)]},
        ZONAS,
        None,
    )

    [cepillo] = resultado
    assert (cepillo.cx, cepillo.cy) == (0.8, 0.8)


def test_fijar_ignora_los_obstaculos():
    resultado = fijar_referencia([], {"escritorio": [det("maleta")]}, ZONAS, None)

    assert resultado == []


def test_fijar_recupera_un_objeto_que_no_estaba():
    telefono = objeto("obj-telefono", "telefono", "escritorio")
    telefono.situacion = "no_estaba"

    resultado = fijar_referencia([telefono], {"lavabo": [det("telefono")]}, ZONAS, None)

    assert resultado[0].zona_id == "lavabo"
    assert resultado[0].situacion == "sin_confirmar"


def test_fijar_no_cambia_la_lista_original():
    objetos = [objeto("obj-mando", "mando", "mesilla-derecha")]

    fijar_referencia(objetos, {"escritorio": [det("mando")]}, ZONAS, None)

    assert objetos[0].zona_id == "mesilla-derecha"


# --- Checklist ---


def intervencion(rol: str = "limpieza") -> Intervencion:
    return Intervencion(
        id="int-1",
        estancia_id="est-demo",
        rol=rol,
        fase="salida",
        zonas=[z.id for z in ZONAS],
        zonas_capturadas=[],
        iniciada_en=FECHA,
        cerrada_en=None,
    )


def test_el_checklist_de_mantenimiento_solo_lleva_objetos_del_hotel():
    objetos = [
        objeto("obj-mando", "mando", "mesilla-derecha"),
        objeto("obj-botella", "botella", "mesilla-derecha", origen="personal"),
    ]

    checklist = construir_checklist(
        intervencion("mantenimiento"), TrabajoIntervencion(), objetos, [], ZONAS
    )

    assert [i.objeto_id for i in checklist.items] == ["obj-mando"]


def test_el_checklist_lleva_los_pasos_con_su_estado():
    trabajo = TrabajoIntervencion(
        pasos={
            "cama-bano": CuerpoPaso(despejado=False, obstaculos=["maleta"]),
            "entrada-cama": CuerpoPaso(despejado=True, obstaculos=["silla"]),
        }
    )
    pasos = [
        Paso(id="entrada-cama", nombre="de la entrada a la cama"),
        Paso(id="cama-bano", nombre="de la cama al baño"),
        Paso(id="otro", nombre="otro"),
    ]

    checklist = construir_checklist(intervencion(), trabajo, [], pasos, ZONAS)

    assert [(p.paso_id, p.estado, p.obstaculos) for p in checklist.pasos] == [
        ("entrada-cama", "despejado", []),
        ("cama-bano", "obstaculo", ["maleta"]),
        ("otro", "pendiente", []),
    ]
    assert checklist.puede_cerrar is False


def test_el_checklist_dice_donde_se_ha_visto_cada_objeto():
    objetos = [objeto("obj-mando", "mando", "mesilla-derecha")]
    trabajo = TrabajoIntervencion(salida={"escritorio": [det("mando", 0.8, 0.2)]})

    checklist = construir_checklist(intervencion(), trabajo, objetos, [], ZONAS)

    [mando] = checklist.items
    assert mando.estado == "movido"
    assert mando.visto.texto == "escritorio, detrás a la derecha"


# --- Cierre ---


def item(
    objeto_id: str,
    estado: str,
    motivo: str | None = None,
    nueva_zona_id: str | None = None,
    visto: Ubicacion | None = None,
) -> ItemChecklist:
    return ItemChecklist(
        objeto_id=objeto_id,
        clase="vaso",
        origen="hotel",
        nivel="importante",
        esperado=Ubicacion(
            zona_id="lavabo", posicion=tercio(0.2, 0.8), texto="lavabo, delante…"
        ),
        estado=estado,
        visto=visto,
        instruccion=None,
        motivo=motivo,
        nueva_zona_id=nueva_zona_id,
        nota=None,
    )


def cerrar_uno(it: ItemChecklist) -> ObjetoEstancia:
    [resultado] = aplicar_cierre(
        [objeto(it.objeto_id, "vaso", "lavabo")],
        [it],
        ZONAS,
        "limpieza",
        FECHA,
    )
    return resultado


@pytest.mark.parametrize("estado", ["ok", "hecho"])
def test_cierre_ok_o_hecho_queda_en_su_sitio_y_confirmado(estado):
    vaso = cerrar_uno(item("obj-vaso", estado))

    assert vaso.situacion == "en_su_sitio"
    assert vaso.confirmado_en == FECHA
    assert vaso.confirmado_por == "limpieza"
    assert vaso.zona_id == "lavabo"


@pytest.mark.parametrize(
    ("motivo", "situacion", "nota"),
    [
        ("retirado_para_lavar", "retirado", "se ha retirado para lavar"),
        ("colgado_guardado", "retirado", "se ha guardado"),
        ("en_reparacion", "no_disponible", "está en reparación"),
        ("apartado_del_paso", "en_su_sitio", "se ha apartado del paso"),
        ("sustituido", "en_su_sitio", "se ha sustituido"),
    ],
)
def test_cierre_justificado_sin_zona_segun_el_motivo(motivo, situacion, nota):
    vaso = cerrar_uno(item("obj-vaso", "justificado", motivo))

    assert vaso.situacion == situacion
    assert vaso.nota == nota
    assert vaso.zona_id == "lavabo"
    assert vaso.confirmado_por == "limpieza"


def test_cierre_justificado_con_zona_nueva_toma_la_posicion_vista_alli():
    visto = Ubicacion(
        zona_id="escritorio", posicion=tercio(0.8, 0.2), texto="escritorio, …"
    )

    vaso = cerrar_uno(
        item("obj-vaso", "justificado", "colgado_guardado", "escritorio", visto)
    )

    assert vaso.situacion == "en_su_sitio"
    assert vaso.zona_id == "escritorio"
    assert vaso.posicion == Posicion(lateral="derecha", fondo="detras")
    assert vaso.texto == "escritorio, detrás a la derecha"
    assert (vaso.cx, vaso.cy) == (None, None)
    assert vaso.nota == "se ha guardado"


def test_cierre_justificado_con_zona_nueva_donde_no_se_vio_guarda_la_posicion():
    vaso = cerrar_uno(item("obj-vaso", "justificado", "sustituido", "escritorio"))

    assert vaso.zona_id == "escritorio"
    assert vaso.posicion == tercio(0.2, 0.8)
    assert vaso.texto == "escritorio, delante a la izquierda"


def test_cierre_en_reparacion_no_se_mueve_aunque_traiga_zona():
    vaso = cerrar_uno(item("obj-vaso", "justificado", "en_reparacion", "escritorio"))

    assert vaso.situacion == "no_disponible"
    assert vaso.zona_id == "lavabo"


@pytest.mark.parametrize("estado", ["pendiente", "falta", "movido"])
def test_cierre_importante_sin_resolver_queda_sin_confirmar_con_nota_neutra(estado):
    vaso = cerrar_uno(item("obj-vaso", estado))

    assert vaso.situacion == "sin_confirmar"
    assert vaso.nota == "no se ha podido confirmar"
    assert vaso.confirmado_en is None


def test_cierre_no_toca_lo_que_no_esta_en_el_checklist():
    libro = objeto("obj-libro", "libro", "escritorio", nivel="secundario")

    [resultado] = aplicar_cierre([libro], [], ZONAS, "limpieza", FECHA)

    assert resultado == libro


def test_todo_en_su_sitio():
    assert todo_en_su_sitio([item("a", "ok"), item("b", "hecho")])
    assert todo_en_su_sitio([])
    assert not todo_en_su_sitio(
        [item("a", "ok"), item("b", "justificado", "sustituido")]
    )


# --- SPEC-028: lo que se cierra sin encontrar ---


@pytest.mark.parametrize("estado", ["falta", "pendiente"])
def test_sin_encontrar_es_lo_no_visto_con_una_de_las_dos_etiquetas(estado):
    items = [item("obj-a", estado), item("obj-b", estado), item("obj-c", estado)]
    motivos = {
        "obj-a": "El huésped se lo ha llevado",
        "obj-b": "Otro",
        "obj-c": "No lo encuentro",
    }

    assert objetos_sin_encontrar(items, motivos) == ["obj-a", "obj-c"]


@pytest.mark.parametrize("estado", ["movido", "ok", "hecho", "justificado"])
def test_lo_visto_o_resuelto_no_se_da_por_no_encontrado(estado):
    motivo = "sustituido" if estado == "justificado" else None
    items = [item("obj-vaso", estado, motivo)]

    assert objetos_sin_encontrar(items, {"obj-vaso": "No lo encuentro"}) == []


def test_sin_motivo_no_hay_nada_sin_encontrar():
    assert objetos_sin_encontrar([item("obj-vaso", "falta")], {}) == []


def test_cierre_sin_encontrar_deja_la_nota_de_no_encontrado():
    [vaso] = aplicar_cierre(
        [objeto("obj-vaso", "vaso", "lavabo")],
        [item("obj-vaso", "falta")],
        ZONAS,
        "limpieza",
        FECHA,
        ["obj-vaso"],
    )

    assert vaso.situacion == "sin_confirmar"
    assert vaso.nota == "no se ha encontrado"
    assert vaso.confirmado_en is None
    assert vaso.zona_id == "lavabo"


def test_una_confirmacion_nueva_sustituye_a_la_anterior_del_mismo_objeto():
    antes = [ConfirmacionHecho(objeto_id="obj-vaso", tipo="hecho")]
    nueva = ConfirmacionJustificado(
        objeto_id="obj-vaso",
        tipo="justificado",
        motivo="retirado_para_lavar",
        nueva_zona_id=None,
    )

    assert con_confirmacion(antes, nueva) == [nueva]
