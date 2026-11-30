"""Intervenciones (contrato, §6 «Intervenciones · SPEC-005»).

Solo limpieza y mantenimiento. La fase avanza `entrada` → `salida` → `cerrada`:
cada endpoint comprueba que la intervención está en la suya y, si no, da 409.
Las fotos no llegan nunca: solo las detecciones (`clase`, `posicion`, centro).
"""

from datetime import UTC, datetime
from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Body, Depends, HTTPException, Response, status
from fastapi.responses import JSONResponse

from app.almacen import Almacen
from app.contrato import (
    Checklist,
    CuerpoCaptura,
    CuerpoCerrar,
    CuerpoConfirmacion,
    CuerpoIntervencion,
    CuerpoPaso,
    ErrorApi,
    ErrorCierre,
    Intervencion,
    Modelo,
    RespuestaCerrar,
    Rol,
)
from app.dominio.avisos import avisar_cambios_del_perfil, registrar_aviso
from app.dominio.intervencion import (
    TrabajoIntervencion,
    aplicar_cierre,
    con_confirmacion,
    construir_checklist,
    fijar_referencia,
    objetos_que_ve,
    objetos_sin_encontrar,
    todo_en_su_sitio,
)
from app.dominio.perfil import cambios_del_perfil
from app.dominio.textos import aviso_cierre
from app.rutas.dependencias import AlmacenDep, solo
from app.rutas.estancias import ahora
from app.rutas.habitaciones import buscar_habitacion
from app.semilla import HabitacionSemilla

router = APIRouter(tags=["intervenciones"])

RolIntervencion = Annotated[Rol, Depends(solo("limpieza", "mantenimiento"))]

ERRORES = {
    403: {"model": ErrorApi},
    404: {"model": ErrorApi},
    409: {"model": ErrorApi},
}


class SinCuerpo(Modelo):
    """Para los endpoints sin cuerpo en el contrato: cualquier campo da 422."""


# --- Ayudas ---


def _no_existe(frase: str) -> HTTPException:
    return HTTPException(status.HTTP_404_NOT_FOUND, frase)


def _conflicto(frase: str) -> HTTPException:
    return HTTPException(status.HTTP_409_CONFLICT, frase)


def _buscar(almacen: Almacen, intervencion_id: str) -> Intervencion:
    intervencion = almacen.intervencion(intervencion_id)
    if intervencion is None:
        raise _no_existe(f"No existe la intervención {intervencion_id}.")
    return intervencion


def _en_fase(almacen: Almacen, intervencion_id: str, fase: str) -> Intervencion:
    """La intervención, si está en esa fase. Si no, 409 con lo que toca hacer."""
    intervencion = _buscar(almacen, intervencion_id)
    if intervencion.fase == "cerrada":
        raise _conflicto(
            "Esta intervención ya está cerrada. Para volver a revisar la "
            "habitación, abre una nueva."
        )
    if intervencion.fase != fase:
        if intervencion.fase == "entrada":
            raise _conflicto(
                "Aún estás en la captura de entrada. Captura todas las zonas "
                "y fija la referencia antes de seguir."
            )
        raise _conflicto(
            "La referencia ya está fijada. Sigue con la captura de salida."
        )
    return intervencion


def _habitacion(almacen: Almacen, intervencion: Intervencion) -> HabitacionSemilla:
    estancia = almacen.estancia(intervencion.estancia_id)
    if estancia is None:
        raise _no_existe(f"No existe la estancia {intervencion.estancia_id}.")
    return buscar_habitacion(almacen, estancia.habitacion_id)


def _zona_de(
    habitacion: HabitacionSemilla, intervencion: Intervencion, zona_id: str
) -> None:
    if zona_id not in {zona.id for zona in habitacion.zonas}:
        raise _no_existe(f"No existe la zona {zona_id} en esta habitación.")
    if zona_id not in intervencion.zonas:
        raise _no_existe(f"La zona {zona_id} no es de esta intervención.")


def _capturada(intervencion: Intervencion, zona_id: str) -> None:
    if zona_id not in intervencion.zonas_capturadas:
        intervencion.zonas_capturadas.append(zona_id)


def _checklist(
    almacen: Almacen,
    intervencion: Intervencion,
    trabajo: TrabajoIntervencion | None = None,
    motivos: dict[str, str] | None = None,
) -> Checklist:
    habitacion = _habitacion(almacen, intervencion)
    return construir_checklist(
        intervencion,
        trabajo if trabajo is not None else almacen.trabajo(intervencion.id),
        almacen.objetos(intervencion.estancia_id),
        habitacion.pasos,
        habitacion.zonas,
        motivos,
    )


# --- Endpoints ---


@router.post(
    "/estancias/{estancia_id}/intervenciones",
    status_code=status.HTTP_201_CREATED,
    responses={**ERRORES, 200: {"model": Intervencion}},
    description="Abre una intervención. Si ya hay una abierta en la estancia, "
    "devuelve esa con 200.",
)
def abrir(
    estancia_id: str,
    rol: RolIntervencion,
    almacen: AlmacenDep,
    response: Response,
    cuerpo: Annotated[CuerpoIntervencion | None, Body()] = None,
) -> Intervencion:
    estancia = almacen.estancia(estancia_id)
    if estancia is None:
        raise _no_existe(f"No existe la estancia {estancia_id}.")
    abierta = next(
        (i for i in almacen.intervenciones(estancia_id) if i.fase != "cerrada"), None
    )
    if abierta is not None:
        response.status_code = status.HTTP_200_OK
        return abierta
    if estancia.estado != "activa":
        raise _conflicto(
            "Esta estancia no está activa: no hay nada que revisar con Mi Sitio."
        )

    habitacion = buscar_habitacion(almacen, estancia.habitacion_id)
    todas = [zona.id for zona in habitacion.zonas]
    pedidas = cuerpo.zonas if cuerpo and cuerpo.zonas else todas
    for zona_id in pedidas:
        if zona_id not in todas:
            raise _no_existe(f"No existe la zona {zona_id} en esta habitación.")
    intervencion = Intervencion(
        id=f"int-{uuid4().hex[:8]}",
        estancia_id=estancia_id,
        rol=rol,
        fase="entrada",
        zonas=[zona_id for zona_id in todas if zona_id in pedidas],
        zonas_capturadas=[],
        iniciada_en=ahora(),
        cerrada_en=None,
    )
    almacen.guardar_intervencion(intervencion)
    return intervencion


@router.put("/intervenciones/{intervencion_id}/entrada/{zona_id}", responses=ERRORES)
def capturar_entrada(
    intervencion_id: str,
    zona_id: str,
    cuerpo: CuerpoCaptura,
    _rol: RolIntervencion,
    almacen: AlmacenDep,
) -> Intervencion:
    intervencion = _en_fase(almacen, intervencion_id, "entrada")
    _zona_de(_habitacion(almacen, intervencion), intervencion, zona_id)
    trabajo = almacen.trabajo(intervencion_id)
    trabajo.entrada[zona_id] = cuerpo.detecciones
    _capturada(intervencion, zona_id)
    almacen.guardar_trabajo(intervencion_id, trabajo)
    almacen.guardar_intervencion(intervencion)
    return intervencion


@router.post("/intervenciones/{intervencion_id}/entrada/fijar", responses=ERRORES)
def fijar(
    intervencion_id: str,
    _rol: RolIntervencion,
    almacen: AlmacenDep,
    _cuerpo: Annotated[SinCuerpo | None, Body()] = None,
) -> Checklist:
    intervencion = _en_fase(almacen, intervencion_id, "entrada")
    habitacion = _habitacion(almacen, intervencion)
    faltan = [z for z in intervencion.zonas if z not in intervencion.zonas_capturadas]
    if faltan:
        nombres = {zona.id: zona.nombre for zona in habitacion.zonas}
        raise _conflicto(
            "Faltan zonas por capturar: "
            + ", ".join(nombres[z] for z in faltan)
            + ". Hazles la foto antes de fijar la referencia."
        )

    estancia = almacen.estancia(intervencion.estancia_id)
    zonas = [zona for zona in habitacion.zonas if zona.id in intervencion.zonas]
    trabajo = almacen.trabajo(intervencion_id)
    objetos = fijar_referencia(
        almacen.objetos(intervencion.estancia_id),
        trabajo.entrada,
        zonas,
        estancia.perfil if estancia else None,
        # Mantenimiento no toca los objetos personales (SPEC-022).
        solo_hotel=intervencion.rol == "mantenimiento",
    )
    almacen.guardar_objetos(intervencion.estancia_id, objetos)
    if estancia and estancia.perfil:
        # Lo que deja el huésped manda: el perfil se actualiza solo (SPEC-020).
        # Mantenimiento no ha mirado lo personal: lo que haya anotado de antes
        # no cuenta como visto en esta captura (SPEC-022).
        estancia.perfil, cambios = cambios_del_perfil(
            estancia.id,
            estancia.perfil,
            objetos_que_ve(intervencion.rol, objetos),
            intervencion.zonas,
        )
        if cambios:
            almacen.guardar_estancia(estancia)
            avisar_cambios_del_perfil(almacen, cambios, habitacion.zonas)
    intervencion.fase = "salida"
    intervencion.zonas_capturadas = []
    almacen.guardar_intervencion(intervencion)
    trabajo.fijar_referencias_perfil(
        objetos, estancia.perfil if estancia else None, intervencion.zonas
    )
    almacen.guardar_trabajo(intervencion.id, trabajo)
    return _checklist(almacen, intervencion, trabajo)


@router.put("/intervenciones/{intervencion_id}/salida/{zona_id}", responses=ERRORES)
def capturar_salida(
    intervencion_id: str,
    zona_id: str,
    cuerpo: CuerpoCaptura,
    _rol: RolIntervencion,
    almacen: AlmacenDep,
) -> Checklist:
    intervencion = _en_fase(almacen, intervencion_id, "salida")
    _zona_de(_habitacion(almacen, intervencion), intervencion, zona_id)
    trabajo = almacen.trabajo(intervencion_id)
    trabajo.salida[zona_id] = cuerpo.detecciones
    _capturada(intervencion, zona_id)
    almacen.guardar_trabajo(intervencion_id, trabajo)
    almacen.guardar_intervencion(intervencion)
    return _checklist(almacen, intervencion, trabajo)


@router.put("/intervenciones/{intervencion_id}/pasos/{paso_id}", responses=ERRORES)
def marcar_paso(
    intervencion_id: str,
    paso_id: str,
    cuerpo: CuerpoPaso,
    _rol: RolIntervencion,
    almacen: AlmacenDep,
) -> Checklist:
    intervencion = _en_fase(almacen, intervencion_id, "salida")
    habitacion = _habitacion(almacen, intervencion)
    if paso_id not in {paso.id for paso in habitacion.pasos}:
        raise _no_existe(f"No existe la zona de paso {paso_id} en esta habitación.")
    trabajo = almacen.trabajo(intervencion_id)
    trabajo.pasos[paso_id] = cuerpo
    almacen.guardar_trabajo(intervencion_id, trabajo)
    return _checklist(almacen, intervencion, trabajo)


@router.post("/intervenciones/{intervencion_id}/confirmaciones", responses=ERRORES)
def confirmar(
    intervencion_id: str,
    cuerpo: CuerpoConfirmacion,
    _rol: RolIntervencion,
    almacen: AlmacenDep,
) -> Checklist:
    intervencion = _en_fase(almacen, intervencion_id, "salida")
    trabajo = almacen.trabajo(intervencion_id)
    actual = _checklist(almacen, intervencion, trabajo)
    if cuerpo.objeto_id not in {item.objeto_id for item in actual.items}:
        raise _no_existe(
            f"El objeto {cuerpo.objeto_id} no está en el checklist de esta intervención."
        )
    nueva_zona_id = getattr(cuerpo, "nueva_zona_id", None)
    if nueva_zona_id is not None:
        habitacion = _habitacion(almacen, intervencion)
        if nueva_zona_id not in {zona.id for zona in habitacion.zonas}:
            raise _no_existe(f"No existe la zona {nueva_zona_id} en esta habitación.")
    trabajo.confirmaciones = con_confirmacion(trabajo.confirmaciones, cuerpo)
    almacen.guardar_trabajo(intervencion_id, trabajo)
    return _checklist(almacen, intervencion, trabajo)


@router.get("/intervenciones/{intervencion_id}/checklist", responses=ERRORES)
def ver_checklist(
    intervencion_id: str, _rol: RolIntervencion, almacen: AlmacenDep
) -> Checklist:
    intervencion = _buscar(almacen, intervencion_id)
    if intervencion.fase == "entrada":
        raise _conflicto(
            "Aún no hay checklist: termina la captura de entrada y fija la referencia."
        )
    if intervencion.fase == "cerrada":
        final = almacen.trabajo(intervencion_id).checklist_cierre
        if final is not None:
            return final
    return _checklist(almacen, intervencion)


@router.post(
    "/intervenciones/{intervencion_id}/cerrar",
    response_model=RespuestaCerrar,
    responses={**ERRORES, 409: {"model": ErrorCierre}},
    description="Cierra la intervención. Si no se puede, 409 con `bloqueos` y "
    "no cambia nada.",
)
def cerrar(
    intervencion_id: str,
    rol: RolIntervencion,
    almacen: AlmacenDep,
    cuerpo: Annotated[CuerpoCerrar | None, Body()] = None,
) -> RespuestaCerrar | JSONResponse:
    intervencion = _en_fase(almacen, intervencion_id, "salida")
    motivos = cuerpo.motivos if cuerpo else {}
    trabajo = almacen.trabajo(intervencion_id)
    checklist = _checklist(almacen, intervencion, trabajo, motivos)
    if not checklist.puede_cerrar:
        detalle = "Todavía no se puede cerrar la habitación."
        if checklist.requiere_motivo:
            detalle += (
                " Hay objetos importantes sin resolver: confírmalos o escribe "
                "por qué no están."
            )
        return JSONResponse(
            status_code=status.HTTP_409_CONFLICT,
            content=ErrorCierre(
                detail=detalle, bloqueos=checklist.bloqueos
            ).model_dump(),
        )

    momento = datetime.now(UTC)
    fecha = momento.isoformat(timespec="seconds")
    habitacion = _habitacion(almacen, intervencion)
    # De los motivos solo queda esto: qué objetos se han buscado y no están
    # (SPEC-028). El texto no se guarda ni se le reenvía al huésped.
    no_encontrados = objetos_sin_encontrar(checklist.items, motivos)
    objetos = aplicar_cierre(
        almacen.objetos(intervencion.estancia_id),
        checklist.items,
        habitacion.zonas,
        rol,
        fecha,
        no_encontrados,
    )
    intervencion.fase = "cerrada"
    intervencion.cerrada_en = fecha
    trabajo.todo_en_su_sitio = todo_en_su_sitio(checklist.items)
    trabajo.checklist_cierre = checklist.model_copy(
        update={"intervencion": intervencion}
    )
    trabajo.no_encontrados = no_encontrados
    # El texto se compone antes de guardar nada: si fallara, no queda a medias.
    texto = aviso_cierre(
        intervencion, checklist.items, habitacion.zonas, no_encontrados
    )
    almacen.guardar_objetos(intervencion.estancia_id, objetos)
    almacen.guardar_trabajo(intervencion_id, trabajo)
    almacen.guardar_intervencion(intervencion)
    # Mismo instante que `cerrada_en`, con microsegundos (ver `registrar_aviso`).
    aviso = registrar_aviso(
        almacen, intervencion.estancia_id, "intervencion_cerrada", texto, fecha=momento
    )
    return RespuestaCerrar(intervencion=intervencion, aviso=aviso)
