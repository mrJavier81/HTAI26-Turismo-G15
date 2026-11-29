"""Lo que la API devuelve de la habitación y la estancia, y los objetos de partida.

La semilla y el almacén guardan campos que no salen tal cual: el `codigo` de la
estancia es secreto, el `perfil` tiene su propio endpoint y `objetos_hotel` son
los objetos por defecto de la habitación.
"""

from app.contrato import (
    ClaseObjeto,
    Estancia,
    Habitacion,
    Nivel,
    ObjetoEstancia,
    Origen,
    Perfil,
    Posicion,
    Zona,
)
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
    """Los objetos antes de la primera intervención, todos sin confirmar.

    - Los del hotel, en su sitio por defecto o en la zona que pida el perfil.
      El nivel y la noche salen del perfil si trae esa clase del hotel; si no,
      el objeto es importante.
    - Los personales del perfil con zona, en esa zona (SPEC-019). Los demás
      aparecen cuando la captura de entrada los ve (SPEC-005).
    """
    zonas = {zona.id: zona for zona in habitacion.zonas}
    preferencias = perfil.objetos if perfil else []
    del_hotel = {o.clase: o for o in preferencias if o.origen == "hotel"}
    objetos = []
    for objeto in habitacion.objetos_hotel:
        preferencia = del_hotel.get(objeto.clase)
        zona_id, posicion = objeto.zona_id, objeto.posicion
        if preferencia and preferencia.zona_id and preferencia.posicion:
            zona_id, posicion = preferencia.zona_id, preferencia.posicion
        objetos.append(
            _sin_confirmar(
                id_objeto=f"obj-{objeto.clase}",
                clase=objeto.clase,
                origen="hotel",
                nivel=preferencia.nivel if preferencia else NIVEL_FUERA_DEL_PERFIL,
                noche=preferencia.noche if preferencia else objeto.noche,
                zona=zonas[zona_id],
                posicion=posicion,
            )
        )

    ids = {o.id for o in objetos}
    for preferencia in preferencias:
        if preferencia.origen != "personal" or not (
            preferencia.zona_id and preferencia.posicion
        ):
            continue
        id_objeto = id_libre(preferencia.clase, ids)
        ids.add(id_objeto)
        objetos.append(
            _sin_confirmar(
                id_objeto=id_objeto,
                clase=preferencia.clase,
                origen="personal",
                nivel=preferencia.nivel,
                noche=preferencia.noche,
                zona=zonas[preferencia.zona_id],
                posicion=preferencia.posicion,
            )
        )
    return objetos


def id_libre(clase: str, ids: set[str]) -> str:
    """`obj-<clase>`, o `obj-<clase>-2`, `-3`… si ya está cogido."""
    id_objeto = f"obj-{clase}"
    n = 2
    while id_objeto in ids:
        id_objeto = f"obj-{clase}-{n}"
        n += 1
    return id_objeto


def _sin_confirmar(
    *,
    id_objeto: str,
    clase: ClaseObjeto,
    origen: Origen,
    nivel: Nivel,
    noche: bool,
    zona: Zona,
    posicion: Posicion,
) -> ObjetoEstancia:
    return ObjetoEstancia(
        id=id_objeto,
        clase=clase,
        origen=origen,
        nivel=nivel,
        noche=noche,
        zona_id=zona.id,
        posicion=posicion.model_copy(),
        cx=None,
        cy=None,
        texto=texto_ubicacion(zona, posicion),
        situacion="sin_confirmar",
        nota=None,
        confirmado_en=None,
        confirmado_por=None,
    )
