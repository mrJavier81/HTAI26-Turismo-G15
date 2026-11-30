"""La ficha de la habitación para el personal, filtrada por rol (contrato, §7).

La API filtra antes de responder: lo que un rol no ve no sale del servidor.
"""

from typing import Any

from app.contrato import (
    Ficha,
    Insignias,
    Intervencion,
    ObjetoEstancia,
    Rol,
)
from app.semilla import EstanciaSemilla, HabitacionSemilla

ROLES_QUE_VEN_OBJETOS_PERSONALES: frozenset[Rol] = frozenset({"limpieza"})
"""Mantenimiento y recepción no ven la clase, el nivel ni la posición de lo personal."""

CAMPOS_DE_UN_OBJETO_RESERVADO = frozenset({"id", "origen", "zona_id", "situacion"})
"""Lo que sí llega de un objeto personal: lo justo para pintarlo como «no tocar»."""


def construir_ficha(
    habitacion: HabitacionSemilla,
    estancia: EstanciaSemilla | None,
    objetos: list[ObjetoEstancia],
    intervenciones: list[Intervencion],
) -> Ficha:
    """La ficha completa, antes de filtrar por rol.

    Sin estancia activa, la habitación no tiene Mi Sitio: todo vacío.
    """
    if estancia is None:
        return Ficha(
            habitacion_id=habitacion.id,
            estancia_id=None,
            insignias=Insignias(
                imprescindibles=0, pasos_despejados=0, avisar_antes=False
            ),
            objetos=[],
            pasos=[],
            no_tocar=[],
            intervencion_abierta=None,
        )

    perfil = estancia.perfil
    abierta = next((i for i in intervenciones if i.fase != "cerrada"), None)
    return Ficha(
        habitacion_id=habitacion.id,
        estancia_id=estancia.id,
        insignias=Insignias(
            imprescindibles=sum(
                1 for o in perfil.objetos if o.nivel == "imprescindible"
            )
            if perfil
            else 0,
            pasos_despejados=len(perfil.pasos_despejados) if perfil else 0,
            avisar_antes=perfil.preferencias.avisar_antes if perfil else False,
        ),
        objetos=objetos,
        pasos=habitacion.pasos,
        no_tocar=list(perfil.preferencias.no_tocar) if perfil else [],
        intervencion_abierta=abierta,
    )


def ficha_para_rol(ficha: Ficha, rol: Rol) -> dict[str, Any]:
    """La ficha en JSON con lo que ese rol puede ver.

    Los objetos personales llegan a mantenimiento y recepción solo con
    `id`, `origen`, `zona_id` y `situacion`; el resto de campos no se manda.
    El `id` tampoco es el suyo: «obj-botella» dice la clase, así que sale uno
    que no dice nada («personal-1»), solo para distinguirlos (SPEC-022).
    """
    if rol in ROLES_QUE_VEN_OBJETOS_PERSONALES:
        return ficha.model_dump(mode="json")

    ocultos = set(ObjetoEstancia.model_fields) - CAMPOS_DE_UN_OBJETO_RESERVADO
    reservados = {
        i: ocultos
        for i, objeto in enumerate(ficha.objetos)
        if objeto.origen == "personal"
    }
    if not reservados:
        return ficha.model_dump(mode="json")
    datos = ficha.model_dump(mode="json", exclude={"objetos": reservados})
    for n, i in enumerate(reservados, start=1):
        datos["objetos"][i]["id"] = f"personal-{n}"
    return datos
