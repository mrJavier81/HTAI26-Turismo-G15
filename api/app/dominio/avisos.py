"""Los avisos al huésped: guardarlos y leerlos (SPEC-006).

SPEC-005, SPEC-020 y SPEC-022 crean avisos con `registrar_aviso`. El texto
llega ya compuesto por `app.dominio.textos`.
"""

from datetime import UTC, datetime
from uuid import uuid4

from app.almacen import Almacen
from app.contrato import Aviso
from app.dominio.textos import en_madrid


def registrar_aviso(
    almacen: Almacen,
    estancia_id: str,
    tipo: str,
    texto: str,
    se_puede_deshacer: bool = False,
    fecha: datetime | None = None,
) -> Aviso:
    """Guarda un aviso nuevo para la estancia y lo devuelve.

    `tipo` es uno de los del contrato (`Aviso.tipo`); si no, falla al validar.

    La fecha lleva microsegundos: dos avisos del mismo segundo siguen
    llegando por separado a quien pregunta con `desde`.
    """
    aviso = Aviso(
        id=f"av-{uuid4().hex[:12]}",
        estancia_id=estancia_id,
        fecha=(fecha or datetime.now(UTC)).isoformat(),
        tipo=tipo,
        texto=texto,
        se_puede_deshacer=se_puede_deshacer,
    )
    almacen.guardar_aviso(aviso)
    return aviso


def avisos_desde(avisos: list[Aviso], desde: datetime | None = None) -> list[Aviso]:
    """Del más antiguo al más reciente; con `desde`, solo los posteriores."""
    ordenados = sorted(avisos, key=lambda aviso: en_madrid(aviso.fecha))
    if desde is None:
        return ordenados
    limite = en_madrid(desde)
    return [aviso for aviso in ordenados if en_madrid(aviso.fecha) > limite]
