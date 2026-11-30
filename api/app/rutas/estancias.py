"""Estancia del huésped (contrato, §6 «Habitación y estancia»)."""

from datetime import UTC, datetime

from fastapi import APIRouter, HTTPException, Response, status

from app.almacen import Almacen
from app.contrato import (
    Consentimiento,
    CuerpoCargarPerfil,
    CuerpoCheckout,
    CuerpoConsentimiento,
    CuerpoVincular,
    ErrorApi,
    Estado,
    Estancia,
    ItemChecklist,
    Perfil,
    RespuestaCheckout,
    RespuestaVincular,
    UltimaIntervencion,
)
from app.dominio.checkout import objetos_para_volver
from app.dominio.estancia import como_estancia, como_habitacion, objetos_iniciales
from app.dominio.perfil import PERFIL_VACIO, con_niveles_del_perfil, error_del_perfil
from app.dominio.textos import frases_objeto, frases_zona, resumen_voz
from app.rutas.dependencias import AlmacenDep, EstanciaDelHuesped, RolHuesped
from app.rutas.habitaciones import buscar_habitacion

router = APIRouter(tags=["habitación y estancia"])

DEL_HUESPED = {403: {"model": ErrorApi}, 404: {"model": ErrorApi}}


def ahora() -> str:
    return datetime.now(UTC).isoformat(timespec="seconds")


@router.post(
    "/estancias/vincular",
    responses={404: {"model": ErrorApi}, 410: {"model": ErrorApi}},
)
def vincular(
    cuerpo: CuerpoVincular, _rol: RolHuesped, almacen: AlmacenDep
) -> RespuestaVincular:
    estancia = almacen.estancia_por_codigo(cuerpo.codigo.strip())
    if estancia is None:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND,
            "Ese código no existe. Revisa las seis cifras del mensaje de tu reserva.",
        )
    if estancia.estado == "finalizada":
        raise HTTPException(
            status.HTTP_410_GONE,
            "Esa estancia ya ha terminado. Si tienes otra reserva, "
            "escribe el código de la nueva.",
        )
    habitacion = buscar_habitacion(almacen, estancia.habitacion_id)
    return RespuestaVincular(
        estancia=como_estancia(estancia), habitacion=como_habitacion(habitacion)
    )


def ultima_intervencion(
    almacen: Almacen, estancia_id: str
) -> tuple[UltimaIntervencion | None, list[ItemChecklist] | None, list[str]]:
    """La última intervención cerrada de la estancia y cómo se cerró.

    Con ella van los ítems del checklist del cierre y los `objeto_id` que se
    cerraron sin encontrar (SPEC-028). Sin intervenciones cerradas,
    `(None, None, [])`.
    """
    cerradas = [
        i for i in almacen.intervenciones(estancia_id) if i.cerrada_en is not None
    ]
    if not cerradas:
        return None, None, []
    ultima = max(cerradas, key=lambda i: i.cerrada_en)
    trabajo = almacen.trabajo(ultima.id)
    final = trabajo.checklist_cierre
    return (
        UltimaIntervencion(
            rol=ultima.rol,
            cerrada_en=ultima.cerrada_en,
            todo_en_su_sitio=bool(trabajo.todo_en_su_sitio),
        ),
        final.items if final else None,
        trabajo.no_encontrados,
    )


@router.get("/estancias/{estancia_id}/estado", responses=DEL_HUESPED)
def estado(estancia: EstanciaDelHuesped, almacen: AlmacenDep) -> Estado:
    habitacion = buscar_habitacion(almacen, estancia.habitacion_id)
    ultima, items, no_encontrados = ultima_intervencion(almacen, estancia.id)
    objetos = almacen.objetos(estancia.id)
    return Estado(
        estancia_id=estancia.id,
        habitacion_id=habitacion.id,
        # El resumen cuenta lo mismo que el aviso del último cierre (SPEC-006).
        resumen_voz=resumen_voz(
            habitacion, ultima, items, no_encontrados=no_encontrados
        ),
        ultima_intervencion=ultima,
        objetos=objetos,
        # «¿Dónde está…?» y «¿Qué hay aquí?», listas para decir (SPEC-017).
        frases_objeto=frases_objeto(objetos, habitacion.zonas),
        frases_zona=frases_zona(habitacion.zonas, objetos),
    )


@router.put("/estancias/{estancia_id}/consentimiento", responses=DEL_HUESPED)
def consentimiento(
    cuerpo: CuerpoConsentimiento, estancia: EstanciaDelHuesped, almacen: AlmacenDep
) -> Estancia:
    estancia.consentimiento = Consentimiento(
        aceptado=cuerpo.aceptado, guardar_perfil=cuerpo.guardar_perfil, fecha=ahora()
    )
    almacen.guardar_estancia(estancia)
    return como_estancia(estancia)


@router.delete(
    "/estancias/{estancia_id}/datos",
    status_code=status.HTTP_204_NO_CONTENT,
    responses=DEL_HUESPED,
)
def borrar_datos(estancia: EstanciaDelHuesped, almacen: AlmacenDep) -> Response:
    """Borra el perfil, los objetos personales y los avisos.

    Los objetos del hotel vuelven a su sitio por defecto, sin confirmar.
    """
    habitacion = buscar_habitacion(almacen, estancia.habitacion_id)
    estancia.perfil = None
    almacen.guardar_estancia(estancia)
    almacen.guardar_objetos(estancia.id, objetos_iniciales(habitacion, None))
    almacen.borrar_avisos(estancia.id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# --- Perfil desde casa · SPEC-019 ---


@router.get("/estancias/{estancia_id}/perfil", responses=DEL_HUESPED)
def leer_perfil(estancia: EstanciaDelHuesped) -> Perfil:
    """El perfil de la estancia. Sin perfil, uno vacío."""
    return estancia.perfil or PERFIL_VACIO


@router.put(
    "/estancias/{estancia_id}/perfil",
    responses={**DEL_HUESPED, 422: {"model": ErrorApi}},
)
def guardar_perfil(
    cuerpo: Perfil, estancia: EstanciaDelHuesped, almacen: AlmacenDep
) -> Perfil:
    """Guarda el perfil y lo lleva a los objetos de la estancia.

    Antes de la primera intervención, los objetos se rehacen con el perfil:
    los que tienen zona aparecen ahí, sin confirmar. Después, lo que deja el
    huésped manda: solo cambian el nivel y la noche.
    """
    habitacion = buscar_habitacion(almacen, estancia.habitacion_id)
    error = error_del_perfil(cuerpo, habitacion)
    if error:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, error)

    estancia.perfil = cuerpo
    almacen.guardar_estancia(estancia)
    if almacen.intervenciones(estancia.id):
        objetos = con_niveles_del_perfil(almacen.objetos(estancia.id), cuerpo)
    else:
        objetos = objetos_iniciales(habitacion, cuerpo)
    almacen.guardar_objetos(estancia.id, objetos)
    return cuerpo


@router.post("/estancias/{estancia_id}/checkout", responses=DEL_HUESPED)
def checkout(
    cuerpo: CuerpoCheckout, estancia: EstanciaDelHuesped, almacen: AlmacenDep
) -> RespuestaCheckout | None:
    codigo = None
    if cuerpo.perfil == "guardar":
        referencias = [
            referencia
            for intervencion in almacen.intervenciones(estancia.id)
            for referencia in almacen.trabajo(intervencion.id).referencias_perfil
        ]
        codigo = almacen.guardar_para_volver(
            objetos_para_volver(estancia.perfil, referencias)
        )
    estancia.estado = "finalizada"
    estancia.perfil = None
    estancia.consentimiento = None
    almacen.guardar_estancia(estancia)
    almacen.guardar_objetos(estancia.id, [])
    almacen.borrar_intervenciones(estancia.id)
    almacen.borrar_avisos(estancia.id)
    return RespuestaCheckout(codigo_perfil=codigo) if codigo else None


@router.post("/estancias/{estancia_id}/perfil/cargar", responses=DEL_HUESPED)
def cargar_perfil(
    cuerpo: CuerpoCargarPerfil, estancia: EstanciaDelHuesped, almacen: AlmacenDep
) -> Perfil:
    objetos = almacen.recuperar_para_volver(cuerpo.codigo_perfil.strip().upper())
    if objetos is None:
        raise HTTPException(
            404, "Ese código de perfil no existe. Revísalo y vuelve a intentarlo."
        )
    if almacen.intervenciones(estancia.id):
        raise HTTPException(
            409,
            "La habitación ya tiene una intervención. Consulta tu perfil desde el inicio.",
        )
    perfil = PERFIL_VACIO.model_copy(deep=True)
    perfil.objetos = objetos
    habitacion = buscar_habitacion(almacen, estancia.habitacion_id)
    estancia.perfil = perfil
    almacen.guardar_estancia(estancia)
    almacen.guardar_objetos(estancia.id, objetos_iniciales(habitacion, perfil))
    return perfil
