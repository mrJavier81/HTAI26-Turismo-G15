"""Utilidades para ensayar la demo."""

from fastapi import APIRouter, Response, status

from app.rutas.dependencias import AlmacenDep

router = APIRouter(tags=["dev"])


@router.post("/dev/reiniciar", status_code=status.HTTP_204_NO_CONTENT)
def reiniciar(almacen: AlmacenDep) -> Response:
    """Devuelve todo a la semilla, como recién arrancado."""
    almacen.reiniciar()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
