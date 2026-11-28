"""Avisos al huésped (contrato, §6 «Avisos»)."""

from datetime import datetime

from fastapi import APIRouter, HTTPException, status

from app.contrato import Aviso, ErrorApi
from app.dominio.avisos import avisos_desde
from app.rutas.dependencias import AlmacenDep, EstanciaDelHuesped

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
