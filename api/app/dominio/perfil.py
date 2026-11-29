"""El perfil desde casa (SPEC-019): comprobarlo y llevarlo a los objetos.

Lo que deja el huésped manda (FUNDAMENTOS, «Lo que no se negocia», 4): el
perfil solo coloca objetos antes de la primera intervención. Después ya no
mueve nada; solo cambia el nivel y la noche de los objetos de esa clase.
"""

from app.contrato import ObjetoEstancia, Perfil
from app.dominio.textos import con_articulo, zona_con_articulo
from app.semilla import HabitacionSemilla

PERFIL_VACIO = Perfil.model_validate(
    {
        "objetos": [],
        "pasos_despejados": [],
        "preferencias": {"avisar_antes": False, "no_tocar": []},
    }
)


def error_del_perfil(perfil: Perfil, habitacion: HabitacionSemilla) -> str | None:
    """La primera cosa que no encaja con la habitación, en una frase; o `None`.

    - Una clase sale una sola vez: el alias del móvil va por clase.
    - Zona y posición van juntas: las dos, o ninguna («donde lo deje»).
    - Zonas y zonas de paso tienen que existir en la habitación.
    """
    zonas = {zona.id: zona for zona in habitacion.zonas}
    pasos = {paso.id for paso in habitacion.pasos}
    vistas: set[str] = set()

    for objeto in perfil.objetos:
        cual = con_articulo(objeto.clase)
        if objeto.clase in vistas:
            return f"El perfil trae dos veces {cual}. Deja solo uno."
        vistas.add(objeto.clase)
        if objeto.zona_id is not None and objeto.zona_id not in zonas:
            return (
                f"La zona de {cual} no existe en esta habitación. "
                "Elige una de la lista o «Donde lo deje»."
            )
        if objeto.zona_id is not None and objeto.posicion is None:
            zona = zona_con_articulo(zonas[objeto.zona_id])
            return (
                f"Falta en qué parte de {zona} va {cual}. "
                "Elige una de las nueve posiciones."
            )
        if objeto.zona_id is None and objeto.posicion is not None:
            return (
                f"{cual.capitalize()} tiene posición pero no zona. "
                "Elige la zona o «Donde lo deje»."
            )

    for paso_id in perfil.pasos_despejados:
        if paso_id not in pasos:
            return (
                f"La zona de paso «{paso_id}» no existe en esta habitación. "
                "Elige una de la lista."
            )
    for zona_id in perfil.preferencias.no_tocar:
        if zona_id not in zonas:
            return (
                f"La zona «{zona_id}» no existe en esta habitación. "
                "Elige una de la lista para «no tocar»."
            )
    return None


def con_niveles_del_perfil(
    objetos: list[ObjetoEstancia], perfil: Perfil
) -> list[ObjetoEstancia]:
    """Los objetos con el nivel y la noche que pide el perfil para su clase.

    Solo los de la misma clase y origen. No cambia dónde están: eso lo
    decide lo que deja el huésped.
    """
    preferencias = {(o.clase, o.origen): o for o in perfil.objetos}
    resultado = []
    for objeto in objetos:
        copia = objeto.model_copy(deep=True)
        preferencia = preferencias.get((objeto.clase, objeto.origen))
        if preferencia:
            copia.nivel = preferencia.nivel
            copia.noche = preferencia.noche
        resultado.append(copia)
    return resultado
