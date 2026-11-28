"""Habitación y ficha (contrato, §6 «Habitación y estancia»)."""

from fastapi import APIRouter, HTTPException, status
from fastapi.responses import JSONResponse

from app.almacen import Almacen
from app.contrato import ErrorApi, Ficha, Habitacion
from app.dominio.estancia import como_habitacion
from app.dominio.ficha import construir_ficha, ficha_para_rol
from app.rutas.dependencias import AlmacenDep, RolPersonal
from app.semilla import HabitacionSemilla

router = APIRouter(tags=["habitación y estancia"])

NO_EXISTE = {404: {"model": ErrorApi}}


def buscar_habitacion(almacen: Almacen, habitacion_id: str) -> HabitacionSemilla:
    habitacion = almacen.habitacion(habitacion_id)
    if habitacion is None:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND, f"No existe la habitación {habitacion_id}."
        )
    return habitacion


@router.get("/habitaciones/{habitacion_id}", responses=NO_EXISTE)
def habitacion(habitacion_id: str, almacen: AlmacenDep) -> Habitacion:
    return como_habitacion(buscar_habitacion(almacen, habitacion_id))


@router.get(
    "/habitaciones/{habitacion_id}/ficha",
    response_model=Ficha,
    responses=NO_EXISTE,
    description="Filtrada por rol (contrato, §7). A mantenimiento y recepción "
    "los objetos personales les llegan solo con id, origen, zona_id y situacion.",
)
def ficha(habitacion_id: str, rol: RolPersonal, almacen: AlmacenDep) -> JSONResponse:
    habitacion = buscar_habitacion(almacen, habitacion_id)
    estancia = almacen.estancia_activa(habitacion_id)
    completa = construir_ficha(
        habitacion,
        estancia,
        objetos=almacen.objetos(estancia.id) if estancia else [],
        intervenciones=almacen.intervenciones(estancia.id) if estancia else [],
    )
    # Se responde ya en JSON: los objetos reservados no encajan en ObjetoEstancia.
    return JSONResponse(ficha_para_rol(completa, rol))
