"""Quién llama y a qué tiene acceso (contrato, §6 «Quién llama»).

No hay login en la demo: el rol viaja en `X-Rol` y el huésped manda además el
código de su estancia en `X-Codigo-Estancia`.

- Sin `X-Rol`, o con un rol que no existe: 401.
- Con un rol que no puede usar el endpoint: 403.
- Con un código que no es el de esa estancia: 403.

Uso en una ruta:

    def ruta(rol: RolPersonal, almacen: AlmacenDep): ...
    def ruta(estancia: EstanciaDelHuesped, almacen: AlmacenDep): ...
    def ruta(rol: Annotated[Rol, Depends(solo("limpieza", "mantenimiento"))]): ...
"""

import secrets
from collections.abc import AsyncIterator, Callable
from typing import Annotated, get_args

from fastapi import Depends, Header, HTTPException, Request, status

from app.almacen import Almacen, EstanciaGuardada
from app.contrato import Rol

ROLES: tuple[Rol, ...] = get_args(Rol)
PERSONAL: tuple[Rol, ...] = ("recepcion", "limpieza", "mantenimiento")


async def obtener_almacen(request: Request) -> AsyncIterator[Almacen]:
    # El check-out debe borrar la estancia entera, incluso si otra petición
    # está fijando una captura o deshaciendo un aviso en este mismo almacén.
    async with request.app.state.turno_almacen:
        yield request.app.state.almacen


AlmacenDep = Annotated[Almacen, Depends(obtener_almacen)]


def rol_actual(x_rol: Annotated[str | None, Header()] = None) -> Rol:
    if not x_rol:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "Falta el rol. Elige quién eres en la portada y vuelve a intentarlo.",
        )
    if x_rol not in ROLES:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            f"No conozco el rol «{x_rol}». Elige uno en la portada.",
        )
    return x_rol  # type: ignore[return-value]


def solo(*roles: Rol) -> Callable[[Rol], Rol]:
    """Dependencia que deja pasar solo a esos roles; a los demás, 403."""

    def comprobar(rol: Annotated[Rol, Depends(rol_actual)]) -> Rol:
        if rol not in roles:
            raise HTTPException(
                status.HTTP_403_FORBIDDEN,
                "Con este rol no se puede ver ni hacer esto.",
            )
        return rol

    return comprobar


RolHuesped = Annotated[Rol, Depends(solo("huesped"))]
RolPersonal = Annotated[Rol, Depends(solo(*PERSONAL))]


def estancia_del_huesped(
    estancia_id: str,
    _rol: RolHuesped,
    almacen: AlmacenDep,
    x_codigo_estancia: Annotated[str | None, Header()] = None,
) -> EstanciaGuardada:
    """La estancia de la ruta, si quien llama es su huésped. Si no existe, 404."""
    estancia = almacen.estancia(estancia_id)
    if estancia is None:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND, f"No existe la estancia {estancia_id}."
        )
    comprobar_codigo(estancia, x_codigo_estancia)
    return estancia


def comprobar_codigo(estancia: EstanciaGuardada, codigo: str | None) -> None:
    """403 si el código que manda el móvil no es el de la estancia."""
    if not codigo or not secrets.compare_digest(
        codigo.encode(), estancia.codigo.encode()
    ):
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Este móvil no está vinculado a esta estancia. "
            "Vuelve a escribir el código de tu estancia.",
        )


def estancia_vigente(
    estancia: Annotated[EstanciaGuardada, Depends(estancia_del_huesped)],
) -> EstanciaGuardada:
    if estancia.estado == "finalizada":
        raise HTTPException(
            410, "Esta estancia ha terminado. Vincula tu nueva estancia."
        )
    return estancia


EstanciaDelHuesped = Annotated[EstanciaGuardada, Depends(estancia_vigente)]
