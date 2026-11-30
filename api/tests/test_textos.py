"""Criterios de aceptación de SPEC-006: las frases.

Las frases son literales: las pruebas las comparan tal cual. Cada prueba
lleva el número del criterio que comprueba.
"""

import re
from datetime import datetime
from pathlib import Path
from typing import get_args

import pytest

from app.contrato import (
    ClaseObjeto,
    ClaseObstaculo,
    Intervencion,
    ItemChecklist,
    Motivo,
    Posicion,
    Ubicacion,
    UltimaIntervencion,
)
from app.dominio.textos import (
    ETIQUETAS_NO_ENCONTRADO,
    NOTA_NO_ENCONTRADO,
    NOTA_SIN_CONFIRMAR,
    Cambio,
    a_las,
    aviso_cierre,
    bloqueo_objeto,
    bloqueo_paso,
    cambios_justificados,
    con_articulo,
    dice_no_encontrado,
    instruccion,
    instruccion_paso,
    lista_natural,
    nota_motivo,
    resumen_voz,
    texto_posicion,
    texto_ubicacion,
)
from app.semilla import cargar_semilla

HABITACION = cargar_semilla().habitaciones[0]
ZONAS = HABITACION.zonas
ZONA = {zona.id: zona for zona in ZONAS}

# 11:42 en Madrid, en invierno (UTC+1).
CERRADA = "2026-12-03T10:42:00+00:00"


def pos(fondo: str, lateral: str) -> Posicion:
    return Posicion(fondo=fondo, lateral=lateral)


def ubicacion(zona_id: str, posicion: Posicion) -> Ubicacion:
    return Ubicacion(
        zona_id=zona_id,
        posicion=posicion,
        texto=texto_ubicacion(ZONA[zona_id], posicion),
    )


def item(
    clase: str = "mando",
    estado: str = "pendiente",
    visto: Ubicacion | None = None,
    motivo: str | None = None,
    nueva_zona_id: str | None = None,
    nivel: str = "importante",
) -> ItemChecklist:
    return ItemChecklist(
        objeto_id=f"obj-{clase}",
        clase=clase,
        origen="hotel",
        nivel=nivel,
        esperado=ubicacion("mesilla-derecha", pos("delante", "izquierda")),
        estado=estado,
        visto=visto,
        instruccion=None,
        motivo=motivo,
        nueva_zona_id=nueva_zona_id,
        nota=None,
    )


def intervencion(
    rol: str = "limpieza", cerrada_en: str | None = CERRADA
) -> Intervencion:
    return Intervencion(
        id="int-1",
        estancia_id="est-demo",
        rol=rol,
        fase="cerrada",
        zonas=[zona.id for zona in ZONAS],
        zonas_capturadas=[],
        iniciada_en="2026-12-03T10:00:00+00:00",
        cerrada_en=cerrada_en,
    )


# --- 1. Las nueve posiciones ---


@pytest.mark.parametrize(
    ("fondo", "lateral", "frase"),
    [
        ("detras", "izquierda", "detrás a la izquierda"),
        ("detras", "centro", "detrás, en el centro"),
        ("detras", "derecha", "detrás a la derecha"),
        ("centro", "izquierda", "a la izquierda"),
        ("centro", "centro", "en el centro"),
        ("centro", "derecha", "a la derecha"),
        ("delante", "izquierda", "delante a la izquierda"),
        ("delante", "centro", "delante, en el centro"),
        ("delante", "derecha", "delante a la derecha"),
    ],
)
def test_1_las_nueve_posiciones(fondo: str, lateral: str, frase: str) -> None:
    assert texto_posicion(pos(fondo, lateral)) == frase


# --- 2. Ubicación ---


def test_2_ubicacion() -> None:
    assert (
        texto_ubicacion(ZONA["mesilla-derecha"], pos("delante", "izquierda"))
        == "mesilla derecha, delante a la izquierda"
    )


def test_lista_natural() -> None:
    assert (
        lista_natural(["mando", "teléfono", "botella"]) == "mando, teléfono y botella"
    )
    assert lista_natural(["mando", "teléfono"]) == "mando y teléfono"
    assert lista_natural(["mando"]) == "mando"
    assert lista_natural([]) == ""


# --- 3 a 5. Instrucción ---


def test_3_instruccion_otra_zona() -> None:
    movido = item(
        estado="movido", visto=ubicacion("escritorio", pos("centro", "centro"))
    )
    assert instruccion(movido, ZONAS) == (
        "Mando: está en el escritorio. Va en la mesilla derecha, delante a la izquierda."
    )


def test_4_instruccion_misma_zona() -> None:
    movido = item(
        estado="movido", visto=ubicacion("mesilla-derecha", pos("delante", "derecha"))
    )
    assert (
        instruccion(movido, ZONAS)
        == "Mando: está delante a la derecha. Va delante a la izquierda."
    )


def test_5_instruccion_falta() -> None:
    assert instruccion(item(estado="falta"), ZONAS) == (
        "Mando: no lo veo. Va en la mesilla derecha, delante a la izquierda."
    )


def test_5_instruccion_falta_concuerda_con_la_clase() -> None:
    assert instruccion(item(clase="botella", estado="falta"), ZONAS) == (
        "Botella: no la veo. Va en la mesilla derecha, delante a la izquierda."
    )
    assert instruccion(item(clase="cepillo", estado="falta"), ZONAS).startswith(
        "Cepillo de dientes: no lo veo."
    )


@pytest.mark.parametrize("estado", ["pendiente", "ok", "hecho", "justificado"])
def test_sin_instruccion_si_no_hay_que_recolocar(estado: str) -> None:
    assert instruccion(item(estado=estado), ZONAS) is None


# --- 6. Bloqueos ---


def test_6_bloqueos() -> None:
    assert bloqueo_objeto("botella", "imprescindible") == (
        "Falta confirmar la botella (imprescindible)."
    )
    assert bloqueo_paso("de la cama al baño") == (
        "Falta confirmar la zona de paso de la cama al baño."
    )


# --- SPEC-021. Obstáculos en las zonas de paso ---


def test_spec021_1_instruccion_con_una_silla() -> None:
    assert instruccion_paso("de la cama al baño", ["silla"]) == (
        "Hay una silla en el paso de la cama al baño. Apártala y repite la foto."
    )


@pytest.mark.parametrize(
    ("obstaculos", "frase"),
    [
        (["bolso"], "Hay un bolso en el paso de la cama al baño. Apártalo y repite"),
        (
            ["silla", "maleta"],
            "Hay una silla y una maleta en el paso de la cama al baño. Apártalas",
        ),
        (
            ["maleta", "bolso", "mochila"],
            "Hay una maleta, un bolso y una mochila en el paso de la cama al baño. Apártalos",
        ),
        (["silla", "silla"], "Hay una silla en el paso de la cama al baño. Apártala"),
    ],
    ids=["masculino", "dos-femeninos", "mezcla", "repetido"],
)
def test_spec021_instruccion_con_varios(
    obstaculos: list[ClaseObstaculo], frase: str
) -> None:
    assert instruccion_paso("de la cama al baño", obstaculos).startswith(frase)


def test_spec021_instruccion_sin_obstaculos_nombrados() -> None:
    assert instruccion_paso("de la cama al baño", []) == (
        "El paso de la cama al baño no está despejado. Despéjalo y repite la foto."
    )


def test_spec021_2_el_bloqueo_nombra_el_obstaculo_y_el_paso() -> None:
    assert bloqueo_paso("de la cama al baño", ["silla"]) == (
        "Hay una silla en el paso de la cama al baño."
    )


# --- 7 a 10. Aviso de cierre ---


def test_7_aviso_todo_bien() -> None:
    items = [item(estado="ok"), item(clase="botella", estado="hecho")]
    assert aviso_cierre(intervencion(), items, ZONAS) == (
        "Limpieza terminada a las 11:42. Todo en su sitio."
    )


def test_8_aviso_con_un_cambio_justificado() -> None:
    items = [
        item(estado="ok"),
        item(clase="vaso", estado="justificado", motivo="retirado_para_lavar"),
    ]
    assert aviso_cierre(intervencion(), items, ZONAS) == (
        "Limpieza terminada a las 11:42. "
        "Todo en su sitio salvo: el vaso se ha retirado para lavar."
    )


def test_9_aviso_con_varios() -> None:
    items = [
        item(clase="vaso", estado="justificado", motivo="retirado_para_lavar"),
        item(
            clase="libro",
            estado="justificado",
            motivo="apartado_del_paso",
            nueva_zona_id="escritorio",
        ),
    ]
    assert aviso_cierre(intervencion(), items, ZONAS) == (
        "Limpieza terminada a las 11:42. Todo en su sitio salvo: "
        "el vaso se ha retirado para lavar; "
        "el libro se ha apartado del paso y está en el escritorio."
    )


def test_10_aviso_de_mantenimiento() -> None:
    # 16:05 en Madrid.
    cerrada = intervencion(rol="mantenimiento", cerrada_en="2026-12-03T15:05:00+00:00")
    texto = aviso_cierre(cerrada, [item(estado="ok")], ZONAS)
    assert texto.startswith("Mantenimiento ha terminado a las 16:05.")
    assert texto == "Mantenimiento ha terminado a las 16:05. Todo en su sitio."


def test_aviso_exige_intervencion_cerrada() -> None:
    with pytest.raises(ValueError):
        aviso_cierre(intervencion(cerrada_en=None), [], ZONAS)


@pytest.mark.parametrize(
    ("motivo", "frase"),
    [
        ("retirado_para_lavar", "el vaso se ha retirado para lavar"),
        ("colgado_guardado", "el vaso se ha guardado"),
        ("apartado_del_paso", "el vaso se ha apartado del paso"),
        ("en_reparacion", "el vaso está en reparación"),
        ("sustituido", "el vaso se ha sustituido"),
    ],
)
def test_frase_de_cada_motivo(motivo: str, frase: str) -> None:
    items = [item(clase="vaso", estado="justificado", motivo=motivo)]
    assert aviso_cierre(intervencion(), items, ZONAS).endswith(f"salvo: {frase}.")


# --- 11. Concordancia ---

MAL_DICHO = ["el botella", "la mando", "en la escritorio", "en el mesilla"]


def _mal_dichos() -> list[str]:
    """Cada clase y cada zona con el artículo que no le toca."""
    mal = list(MAL_DICHO)
    for clase in get_args(ClaseObjeto) + get_args(ClaseObstaculo):
        articulo, nombre = con_articulo(clase).split(" ", 1)
        otro = "la" if articulo == "el" else "el"
        mal.append(f"{otro} {nombre}")
    for zona in ZONAS:
        otro = "la" if zona.articulo == "el" else "el"
        mal.append(f"en {otro} {zona.nombre}")
    return mal


@pytest.mark.parametrize("clase", get_args(ClaseObjeto))
@pytest.mark.parametrize("motivo", get_args(Motivo))
@pytest.mark.parametrize("nueva_zona_id", [None, *ZONA])
def test_11_concordancia_en_el_aviso(
    clase: str, motivo: str, nueva_zona_id: str | None
) -> None:
    items = [
        item(
            clase=clase,
            estado="justificado",
            motivo=motivo,
            nueva_zona_id=nueva_zona_id,
        )
    ]
    texto = aviso_cierre(intervencion(), items, ZONAS)
    assert con_articulo(clase) in texto
    for mal in _mal_dichos():
        assert mal not in texto, f"«{mal}» en «{texto}»"


@pytest.mark.parametrize("clase", get_args(ClaseObjeto))
@pytest.mark.parametrize("zona_vista", list(ZONA))
def test_11_concordancia_en_el_personal(clase: str, zona_vista: str) -> None:
    textos = [
        instruccion(item(clase=clase, estado="falta"), ZONAS),
        instruccion(
            item(
                clase=clase,
                estado="movido",
                visto=ubicacion(zona_vista, pos("detras", "centro")),
            ),
            ZONAS,
        ),
        bloqueo_objeto(clase, "imprescindible"),
    ]
    for texto in textos:
        for mal in _mal_dichos():
            assert mal not in texto, f"«{mal}» en «{texto}»"


def test_articulos_de_los_obstaculos() -> None:
    assert [con_articulo(c) for c in get_args(ClaseObstaculo)] == [
        "la silla",
        "la maleta",
        "la mochila",
        "el bolso",
    ]


# --- 12 y 13. Resumen por voz ---

AHORA = datetime.fromisoformat("2026-12-03T18:00:00+01:00")


def ultima(cerrada_en: str = CERRADA, todo: bool = True) -> UltimaIntervencion:
    return UltimaIntervencion(
        rol="limpieza", cerrada_en=cerrada_en, todo_en_su_sitio=todo
    )


def test_12_resumen_sin_intervenciones() -> None:
    assert resumen_voz(HABITACION, None) == "Habitación 214. Preparada."


def test_13_resumen_tras_un_cierre() -> None:
    assert resumen_voz(HABITACION, ultima(), ahora=AHORA) == (
        "Habitación 214. Revisada hoy a las 11:42. Todo en su sitio."
    )


def test_13_resumen_con_cambios_justificados() -> None:
    items = [
        item(clase="vaso", estado="justificado", motivo="retirado_para_lavar"),
        item(
            clase="libro",
            estado="justificado",
            motivo="apartado_del_paso",
            nueva_zona_id="escritorio",
        ),
    ]
    cambios = cambios_justificados(items, ZONAS)
    assert cambios == [
        Cambio("vaso", "retirado_para_lavar"),
        Cambio("libro", "apartado_del_paso", ZONA["escritorio"]),
    ]
    aviso = aviso_cierre(intervencion(), items, ZONAS)
    resumen = resumen_voz(HABITACION, ultima(todo=False), items, ahora=AHORA)
    assert resumen == (
        "Habitación 214. Revisada hoy a las 11:42. Todo en su sitio salvo: "
        "el vaso se ha retirado para lavar; "
        "el libro se ha apartado del paso y está en el escritorio."
    )
    # Cuenta lo mismo que el aviso.
    assert resumen.split("Todo en su sitio")[1] == aviso.split("Todo en su sitio")[1]


def test_resumen_de_ayer_y_de_otro_dia() -> None:
    manana = datetime.fromisoformat("2026-12-04T09:00:00+01:00")
    assert resumen_voz(HABITACION, ultima(), ahora=manana) == (
        "Habitación 214. Revisada ayer a las 11:42. Todo en su sitio."
    )
    semana = datetime.fromisoformat("2026-12-10T09:00:00+01:00")
    assert resumen_voz(HABITACION, ultima(), ahora=semana) == (
        "Habitación 214. Revisada el 3 de diciembre a las 11:42. Todo en su sitio."
    )


def test_resumen_hoy_segun_el_dia_de_madrid() -> None:
    # 23:30 UTC del día 2 ya es el día 3 en Madrid.
    cerrada = "2026-12-02T23:30:00+00:00"
    assert resumen_voz(HABITACION, ultima(cerrada), ahora=AHORA) == (
        "Habitación 214. Revisada hoy a las 0:30. Todo en su sitio."
    )


# --- 14. Hora ---


@pytest.mark.parametrize(
    ("fecha", "frase"),
    [
        ("2026-12-03T10:42:00+00:00", "a las 11:42"),  # invierno, UTC+1
        ("2026-07-03T09:42:00+00:00", "a las 11:42"),  # verano, UTC+2
        ("2026-12-03T15:05:00Z", "a las 16:05"),  # 24 horas, no «4:05»
        ("2026-12-03T11:42:00+01:00", "a las 11:42"),  # ya en hora de Madrid
        ("2026-12-03T08:05:00+00:00", "a las 9:05"),
        ("2026-12-03T00:05:00+00:00", "a la 1:05"),
        ("2026-12-03T10:42:00", "a las 11:42"),  # sin zona: UTC
    ],
)
def test_14_hora_de_madrid_en_24_horas(fecha: str, frase: str) -> None:
    assert a_las(fecha) == frase


def test_6_el_motor_de_spec_004_usa_estos_bloqueos() -> None:
    from app.contrato import PasoChecklist
    from app.dominio.comparacion import evaluar_cierre

    cierre = evaluar_cierre(
        [item(clase="botella", estado="falta", nivel="imprescindible")],
        [
            PasoChecklist(
                paso_id="cama-bano",
                nombre="de la cama al baño",
                estado="pendiente",
                obstaculos=[],
                instruccion=None,
            )
        ],
        {},
    )
    assert cierre.bloqueos == [
        "Falta confirmar la botella (imprescindible).",
        "Falta confirmar la zona de paso de la cama al baño.",
    ]


# --- 16 y 17. Objetos que se cierran sin confirmar ---

CEPILLO_SIN_RESOLVER = item(clase="cepillo", estado="falta")


@pytest.mark.parametrize("estado", ["falta", "movido", "pendiente"])
def test_16_aviso_con_un_objeto_sin_confirmar(estado: str) -> None:
    items = [item(estado="ok"), item(clase="cepillo", estado=estado)]
    assert aviso_cierre(intervencion(), items, ZONAS) == (
        "Limpieza terminada a las 11:42. "
        "No se ha podido confirmar el cepillo de dientes."
    )


def test_16_aviso_con_varios_sin_confirmar_concuerda_en_plural() -> None:
    items = [CEPILLO_SIN_RESOLVER, item(clase="libro", estado="falta")]
    assert aviso_cierre(intervencion(), items, ZONAS) == (
        "Limpieza terminada a las 11:42. "
        "No se han podido confirmar el cepillo de dientes y el libro."
    )


def test_16_aviso_con_cambios_y_sin_confirmar() -> None:
    items = [
        item(clase="vaso", estado="justificado", motivo="retirado_para_lavar"),
        CEPILLO_SIN_RESOLVER,
    ]
    assert aviso_cierre(intervencion(), items, ZONAS) == (
        "Limpieza terminada a las 11:42. El vaso se ha retirado para lavar. "
        "No se ha podido confirmar el cepillo de dientes."
    )


@pytest.mark.parametrize("clase", get_args(ClaseObjeto))
def test_16_nunca_todo_en_su_sitio_si_algo_queda_sin_confirmar(clase: str) -> None:
    items = [item(estado="ok"), item(clase=clase, estado="falta")]
    texto = aviso_cierre(intervencion(), items, ZONAS)
    assert "Todo en su sitio" not in texto
    assert texto.endswith(f"No se ha podido confirmar {con_articulo(clase)}.")
    for mal in _mal_dichos():
        assert mal not in texto


def test_17_resumen_con_un_objeto_sin_confirmar() -> None:
    resumen = resumen_voz(
        HABITACION, ultima(todo=False), [CEPILLO_SIN_RESOLVER], ahora=AHORA
    )
    assert resumen == (
        "Habitación 214. Revisada hoy a las 11:42. "
        "No se ha podido confirmar el cepillo de dientes."
    )


def test_17_resumen_sin_checklist_no_dice_todo_en_su_sitio_si_no_lo_esta() -> None:
    assert resumen_voz(HABITACION, ultima(todo=False), ahora=AHORA) == (
        "Habitación 214. Revisada hoy a las 11:42."
    )


@pytest.mark.parametrize(
    ("motivo", "nota"),
    [
        ("retirado_para_lavar", "se ha retirado para lavar"),
        ("colgado_guardado", "se ha guardado"),
        ("apartado_del_paso", "se ha apartado del paso"),
        ("en_reparacion", "está en reparación"),
        ("sustituido", "se ha sustituido"),
    ],
)
def test_nota_de_un_justificado_vale_para_cualquier_clase(
    motivo: str, nota: str
) -> None:
    assert nota_motivo(motivo) == nota


def test_nota_sin_confirmar_no_lleva_el_motivo() -> None:
    assert NOTA_SIN_CONFIRMAR == "no se ha podido confirmar"


# --- SPEC-028. Objetos que se cierran sin encontrar ---
#
# Los números de estas pruebas son los criterios de la SPEC-028.

TELEFONO_SIN_VER = item(clase="telefono", estado="falta")


def test_028_1_aviso_con_un_objeto_sin_encontrar() -> None:
    items = [item(estado="ok"), TELEFONO_SIN_VER]
    assert aviso_cierre(intervencion(), items, ZONAS, ["obj-telefono"]) == (
        "Limpieza terminada a las 11:42. No se ha encontrado el teléfono."
    )


def test_028_2_aviso_con_varios_sin_encontrar_concuerda_en_plural() -> None:
    items = [item(clase="mando", estado="pendiente"), TELEFONO_SIN_VER]
    aviso = aviso_cierre(intervencion(), items, ZONAS, ["obj-mando", "obj-telefono"])
    assert aviso == (
        "Limpieza terminada a las 11:42. No se han encontrado el mando y el teléfono."
    )


def test_028_3_primero_los_cambios_despues_lo_no_encontrado_y_al_final_lo_demas() -> (
    None
):
    items = [
        CEPILLO_SIN_RESOLVER,
        TELEFONO_SIN_VER,
        item(clase="vaso", estado="justificado", motivo="retirado_para_lavar"),
    ]
    assert aviso_cierre(intervencion(), items, ZONAS, ["obj-telefono"]) == (
        "Limpieza terminada a las 11:42. El vaso se ha retirado para lavar. "
        "No se ha encontrado el teléfono. "
        "No se ha podido confirmar el cepillo de dientes."
    )


@pytest.mark.parametrize("clase", get_args(ClaseObjeto))
def test_028_4_y_5_nunca_todo_en_su_sitio_y_cada_clase_con_su_articulo(
    clase: str,
) -> None:
    items = [item(estado="ok"), item(clase=clase, estado="falta")]
    texto = aviso_cierre(intervencion(), items, ZONAS, [f"obj-{clase}"])
    assert "Todo en su sitio" not in texto
    assert texto.endswith(f"No se ha encontrado {con_articulo(clase)}.")
    for mal in _mal_dichos():
        assert mal not in texto


def test_028_6_resumen_con_un_objeto_sin_encontrar() -> None:
    resumen = resumen_voz(
        HABITACION,
        ultima(todo=False),
        [TELEFONO_SIN_VER],
        ahora=AHORA,
        no_encontrados=["obj-telefono"],
    )
    assert resumen == (
        "Habitación 214. Revisada hoy a las 11:42. No se ha encontrado el teléfono."
    )
    # Cuenta lo mismo que el aviso.
    aviso = aviso_cierre(intervencion(), [TELEFONO_SIN_VER], ZONAS, ["obj-telefono"])
    assert resumen.split("11:42. ")[1] == aviso.split("11:42. ")[1]


def test_028_sin_la_lista_de_no_encontrados_se_oye_lo_de_siempre() -> None:
    assert aviso_cierre(intervencion(), [TELEFONO_SIN_VER], ZONAS) == (
        "Limpieza terminada a las 11:42. No se ha podido confirmar el teléfono."
    )


def test_028_un_objeto_resuelto_no_se_da_por_no_encontrado() -> None:
    items = [item(clase="telefono", estado="hecho")]
    assert aviso_cierre(intervencion(), items, ZONAS, ["obj-telefono"]) == (
        "Limpieza terminada a las 11:42. Todo en su sitio."
    )


def test_028_nota_de_un_objeto_sin_encontrar() -> None:
    assert NOTA_NO_ENCONTRADO == "no se ha encontrado"


@pytest.mark.parametrize(
    "motivo",
    [
        "No lo encuentro",
        "El huésped se lo ha llevado",
        " no lo encuentro ",
        "EL HUÉSPED SE LO HA LLEVADO\n",
    ],
)
def test_028_11_las_etiquetas_se_reconocen_sin_mirar_mayusculas_ni_espacios(
    motivo: str,
) -> None:
    assert dice_no_encontrado(motivo)


@pytest.mark.parametrize(
    "motivo",
    ["", "Otro", "No lo encuentro, creo", "MOTIVO-ESCRITO No lo encuentro."],
)
def test_028_9_cualquier_otro_texto_no_es_una_etiqueta(motivo: str) -> None:
    assert not dice_no_encontrado(motivo)


CONFIRMACIONES_TS = (
    Path(__file__).resolve().parents[2]
    / "web"
    / "src"
    / "personal"
    / "confirmaciones.ts"
)


def test_028_12_las_etiquetas_son_las_que_manda_la_web() -> None:
    """Si alguien cambia una etiqueta en la web, el servidor dejaría de reconocerla."""
    fuente = CONFIRMACIONES_TS.read_text(encoding="utf-8")
    lista = re.search(r"MOTIVOS_PENDIENTE[^=]*=\s*\[(.*?)\]", fuente, re.DOTALL)
    assert lista, "No encuentro MOTIVOS_PENDIENTE en confirmaciones.ts."
    etiquetas_web = re.findall(r'"([^"]+)"', lista.group(1))
    for etiqueta in ETIQUETAS_NO_ENCONTRADO:
        assert etiqueta in etiquetas_web, (
            f"«{etiqueta}» ya no está en MOTIVOS_PENDIENTE de la web: "
            "cámbiala también en ETIQUETAS_NO_ENCONTRADO de textos.py."
        )
