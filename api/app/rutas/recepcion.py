"""Panel de recepción (contrato, §6 «Recepción»). SPEC-025.

Recepción da de alta estancias y ve cómo van. Solo ve cuántos objetos y avisos
hay: ni el perfil, ni la posición de los objetos, ni el texto de los avisos.
"""

import secrets
from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status

from app.almacen import Almacen, EstanciaGuardada
from app.contrato import (
    CuerpoCrearEstancia,
    ErrorApi,
    ObjetosPorNivel,
    RespuestaCrearEstancia,
    ResumenEstancia,
    Rol,
)
from app.dominio.estancia import como_estancia, objetos_iniciales
from app.rutas.dependencias import AlmacenDep, solo
from app.rutas.estancias import ultima_intervencion

router = APIRouter(tags=["recepción"])

RolRecepcion = Annotated[Rol, Depends(solo("recepcion"))]


def leer_fecha(texto: str, campo: str) -> date:
    try:
        return date.fromisoformat(texto)
    except ValueError:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            f"La fecha {campo} no es válida. Escríbela como año-mes-día, "
            "por ejemplo 2026-12-03.",
        ) from None


def codigo_libre(almacen: Almacen, habitacion_id: str) -> str:
    """Seis cifras que no usa otra estancia.

    Si la habitación tiene tres cifras, el código empieza por ella, como en la
    semilla (214001, 214002…). Si no, seis cifras al azar.
    """
    usados = {e.codigo for e in almacen.estancias()}
    if len(habitacion_id) == 3 and habitacion_id.isdigit():
        for n in range(1, 1000):
            codigo = f"{habitacion_id}{n:03d}"
            if codigo not in usados:
                return codigo
    while True:
        codigo = f"{secrets.randbelow(1_000_000):06d}"
        if codigo not in usados:
            return codigo


@router.post(
    "/estancias",
    status_code=status.HTTP_201_CREATED,
    responses={
        403: {"model": ErrorApi},
        404: {"model": ErrorApi},
        422: {"model": ErrorApi},
    },
)
def crear_estancia(
    cuerpo: CuerpoCrearEstancia, _rol: RolRecepcion, almacen: AlmacenDep
) -> RespuestaCrearEstancia:
    habitacion = almacen.habitacion(cuerpo.habitacion_id.strip())
    if habitacion is None:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND,
            f"La habitación «{cuerpo.habitacion_id}» no tiene Mi Sitio. "
            "Elige una de la lista.",
        )
    desde = leer_fecha(cuerpo.desde, "de llegada")
    hasta = leer_fecha(cuerpo.hasta, "de salida")
    if hasta < desde:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            "La fecha de salida va antes que la de llegada. Cambia una de las dos.",
        )

    codigo = codigo_libre(almacen, habitacion.id)
    estancia = EstanciaGuardada(
        id=f"est-{codigo}",
        habitacion_id=habitacion.id,
        desde=desde.isoformat(),
        hasta=hasta.isoformat(),
        estado="reservada",
        consentimiento=None,
        codigo=codigo,
        perfil=None,
    )
    almacen.guardar_estancia(estancia)
    almacen.guardar_objetos(estancia.id, objetos_iniciales(habitacion, None))
    return RespuestaCrearEstancia(estancia=como_estancia(estancia), codigo=codigo)


def resumen(almacen: Almacen, estancia: EstanciaGuardada) -> ResumenEstancia:
    objetos = almacen.objetos(estancia.id)
    ultima, _items, _no_encontrados = ultima_intervencion(almacen, estancia.id)
    return ResumenEstancia(
        estancia=como_estancia(estancia),
        codigo=estancia.codigo,
        ultima_intervencion=ultima,
        objetos=ObjetosPorNivel(
            imprescindible=sum(o.nivel == "imprescindible" for o in objetos),
            importante=sum(o.nivel == "importante" for o in objetos),
            secundario=sum(o.nivel == "secundario" for o in objetos),
        ),
        avisos=len(almacen.avisos(estancia.id)),
    )


@router.get("/estancias", responses={403: {"model": ErrorApi}})
def listar_estancias(_rol: RolRecepcion, almacen: AlmacenDep) -> list[ResumenEstancia]:
    estancias = sorted(almacen.estancias(), key=lambda e: e.desde, reverse=True)
    return [resumen(almacen, e) for e in estancias]
