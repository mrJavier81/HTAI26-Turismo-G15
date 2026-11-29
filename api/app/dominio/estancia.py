"""Lo que la API devuelve de la habitación y la estancia, y los objetos de partida.

La semilla y el almacén guardan campos que no salen tal cual: el `codigo` de la
estancia es secreto, el `perfil` tiene su propio endpoint y `objetos_hotel` son
los objetos por defecto de la habitación.
"""

from app.contrato import Estancia, Habitacion, ObjetoEstancia, Perfil
from app.dominio.textos import texto_ubicacion
from app.semilla import EstanciaSemilla, HabitacionSemilla

NIVEL_FUERA_DEL_PERFIL = "importante"


def como_habitacion(habitacion: HabitacionSemilla) -> Habitacion:
    """La habitación del contrato, sin los objetos por defecto."""
    return Habitacion.model_validate(habitacion.model_dump(exclude={"objetos_hotel"}))


def como_estancia(estancia: EstanciaSemilla) -> Estancia:
    """La estancia del contrato, sin el código ni el perfil."""
    return Estancia.model_validate(estancia.model_dump(exclude={"codigo", "perfil"}))


def objetos_iniciales(
    habitacion: HabitacionSemilla, perfil: Perfil | None
) -> list[ObjetoEstancia]:
    """Los objetos del hotel en su sitio por defecto, sin confirmar.

    El nivel y la noche salen del perfil si trae esa clase del hotel; si no,
    el objeto es importante. Los personales no están: aparecen cuando la
    captura de entrada los ve (SPEC-005).
    """
    zonas = {zona.id: zona for zona in habitacion.zonas}
    del_perfil = {
        objeto.clase: objeto
        for objeto in (perfil.objetos if perfil else [])
        if objeto.origen == "hotel"
    }
    objetos = []
    for objeto in habitacion.objetos_hotel:
        preferencia = del_perfil.get(objeto.clase)
        objetos.append(
            ObjetoEstancia(
                id=f"obj-{objeto.clase}",
                clase=objeto.clase,
                origen="hotel",
                nivel=preferencia.nivel if preferencia else NIVEL_FUERA_DEL_PERFIL,
                noche=preferencia.noche if preferencia else objeto.noche,
                zona_id=objeto.zona_id,
                posicion=objeto.posicion.model_copy(),
                cx=None,
                cy=None,
                texto=texto_ubicacion(zonas[objeto.zona_id], objeto.posicion),
                situacion="sin_confirmar",
                nota=None,
                confirmado_en=None,
                confirmado_por=None,
            )
        )
    return objetos
