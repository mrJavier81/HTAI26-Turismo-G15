from fastapi import APIRouter

from app.contrato import Salud

router = APIRouter()


@router.get("/salud")
def salud() -> Salud:
    return Salud(estado="ok")
