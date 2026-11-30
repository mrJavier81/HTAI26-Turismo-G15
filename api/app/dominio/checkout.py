"""Preferencias portátiles. Una captura de salida nunca cambia lo que se guarda."""

from app.contrato import Modelo, ObjetoEstancia, ObjetoPerfil, Perfil


class ReferenciaPerfil(Modelo):
    visto: ObjetoPerfil
    al_fijar: ObjetoPerfil | None


def referencias_de_entrada(
    objetos: list[ObjetoEstancia], perfil: Perfil | None, zonas: list[str]
) -> list[ReferenciaPerfil]:
    entradas = {(o.clase, o.origen): o for o in perfil.objetos} if perfil else {}
    referencias = []
    for objeto in objetos:
        if objeto.zona_id not in zonas:
            continue
        visto = ObjetoPerfil.model_validate(objeto, from_attributes=True)
        if objeto.situacion == "no_estaba":
            visto.zona_id = None
            visto.posicion = None
        referencias.append(
            ReferenciaPerfil(
                visto=visto, al_fijar=entradas.get((visto.clase, visto.origen))
            )
        )
    return referencias


def objetos_para_volver(
    perfil: Perfil | None, referencias: list[ReferenciaPerfil]
) -> list[ObjetoPerfil]:
    actuales = {(o.clase, o.origen): o for o in perfil.objetos} if perfil else {}
    resultado = actuales.copy()
    for referencia in referencias:
        visto, anterior = referencia.visto, referencia.al_fijar
        clave = (visto.clase, visto.origen)
        actual = actuales.get(clave)
        if anterior and not actual:
            resultado.pop(clave, None)
            continue
        if actual and (
            anterior is None
            or (actual.zona_id, actual.posicion)
            != (anterior.zona_id, anterior.posicion)
        ):
            # El huésped editó o deshizo esa ubicación después de la captura.
            resultado[clave] = actual
        else:
            resultado[clave] = visto.model_copy(
                update={"nivel": actual.nivel, "noche": actual.noche} if actual else {}
            )
    return list(resultado.values())
