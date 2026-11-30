"""Avisos al huésped (contrato, §6 «Avisos»)."""

from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Header, HTTPException, status

from app.contrato import Aviso, ErrorApi
from app.dominio.avisos import NoSePuedeDeshacer, avisos_desde, deshacer_aviso
from app.rutas.dependencias import (
    AlmacenDep,
    EstanciaDelHuesped,
    RolHuesped,
    comprobar_codigo,
)

router = APIRouter(tags=["avisos"])


@router.get(
    "/estancias/{estancia_id}/avisos",
    responses={
        403: {"model": ErrorApi},
        404: {"model": ErrorApi},
        422: {"model": ErrorApi},
    },
)
def avisos(
    estancia: EstanciaDelHuesped, almacen: AlmacenDep, desde: str | None = None
) -> list[Aviso]:
    """Los avisos de la estancia, del más antiguo al más reciente.

    Con `desde` (fecha ISO 8601), solo los posteriores a esa fecha.
    """
    limite = _fecha(desde) if desde else None
    return avisos_desde(almacen.avisos(estancia.id), limite)


@router.post(
    "/avisos/{aviso_id}/deshacer",
    responses={
        401: {"model": ErrorApi},
        403: {"model": ErrorApi},
        404: {"model": ErrorApi},
        409: {"model": ErrorApi},
    },
)
def deshacer(
    aviso_id: str,
    _rol: RolHuesped,
    almacen: AlmacenDep,
    x_codigo_estancia: Annotated[str | None, Header()] = None,
) -> list[Aviso]:
    """Deshace un aviso `perfil_actualizado` (SPEC-020).

    La entrada del perfil vuelve a como estaba; la habitación no se toca.
    Devuelve el aviso, ya sin poder deshacer, y el que dice lo deshecho.
    """
    aviso = almacen.aviso(aviso_id)
    estancia = almacen.estancia(aviso.estancia_id) if aviso else None
    if aviso is None or estancia is None:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND,
            "No encuentro ese aviso. Vuelve al inicio para ver los avisos al día.",
        )
    comprobar_codigo(estancia, x_codigo_estancia)
    habitacion = almacen.habitacion(estancia.habitacion_id)
    try:
        return deshacer_aviso(almacen, aviso, estancia, habitacion.zonas)
    except NoSePuedeDeshacer as error:
        raise HTTPException(status.HTTP_409_CONFLICT, str(error)) from None


def _fecha(texto: str) -> datetime:
    """Lee una fecha ISO 8601. Si no se entiende, 422 con una frase legible."""
    texto = texto.strip()
    candidatas = [texto]
    # Un «+» sin codificar en la URL llega como espacio: «…T11:42:00 01:00».
    if texto[-6:-5] == " ":
        candidatas.append(f"{texto[:-6]}+{texto[-5:]}")
    for candidata in candidatas:
        try:
            return datetime.fromisoformat(candidata)
        except ValueError:
            continue
    raise HTTPException(
        status.HTTP_422_UNPROCESSABLE_CONTENT,
        f"No entiendo la fecha «{texto}». "
        "Usa el formato ISO, por ejemplo 2026-12-03T11:42:00+01:00.",
    )
