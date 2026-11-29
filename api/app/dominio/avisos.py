"""Los avisos al huésped: guardarlos y leerlos (SPEC-006).

SPEC-005, SPEC-020 y SPEC-022 crean avisos con `registrar_aviso`. El texto
llega ya compuesto por `app.dominio.textos`.
"""

from datetime import UTC, datetime
from uuid import uuid4

from app.almacen import Almacen
from app.almacen.base import EstanciaGuardada
from app.contrato import Aviso, Zona
from app.dominio.perfil import CambioPerfil
from app.dominio.textos import aviso_deshecho, aviso_perfil_actualizado, en_madrid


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


# --- El perfil se actualiza solo (SPEC-020) ---


class NoSePuedeDeshacer(Exception):
    """El aviso ya no se puede deshacer. El mensaje es la frase para el huésped."""


def avisar_cambios_del_perfil(
    almacen: Almacen, cambios: list[CambioPerfil], zonas: list[Zona]
) -> list[Aviso]:
    """Un aviso deshacible por cada cambio del perfil, con el cambio guardado.

    Un aviso nuevo para una clase deja los anteriores de esa clase sin poder
    deshacer: deshacer uno viejo pisaría lo último que se ha anotado.
    """
    por_id = {zona.id: zona for zona in zonas}
    nuevos = []
    for cambio in cambios:
        _cerrar_los_de_la_clase(almacen, cambio)
        aviso = registrar_aviso(
            almacen,
            cambio.estancia_id,
            "perfil_actualizado",
            aviso_perfil_actualizado(
                cambio.nuevo.clase,
                por_id[cambio.nuevo.zona_id],
                cambio.nuevo.posicion,
            ),
            se_puede_deshacer=True,
        )
        almacen.guardar_cambio_de_aviso(aviso.id, cambio)
        nuevos.append(aviso)
    return nuevos


def deshacer_aviso(
    almacen: Almacen, aviso: Aviso, estancia: EstanciaGuardada, zonas: list[Zona]
) -> list[Aviso]:
    """Devuelve la entrada del perfil a como estaba antes del aviso.

    No mueve nada en la habitación: la referencia sigue siendo lo que se vio en
    la captura de entrada. Devuelve el aviso, ya sin poder deshacer, y otro que
    dice lo deshecho. Si no se puede, `NoSePuedeDeshacer` con la frase.
    """
    cambio = almacen.cambio_de_aviso(aviso.id)
    if not aviso.se_puede_deshacer or cambio is None:
        raise NoSePuedeDeshacer("Este aviso ya está deshecho o no se puede deshacer.")
    anterior = cambio.anterior
    entrada = next(
        (
            o
            for o in (estancia.perfil.objetos if estancia.perfil else [])
            if o.clase == anterior.clase and o.origen == anterior.origen
        ),
        None,
    )
    if entrada is None:
        raise NoSePuedeDeshacer(
            "Ese objeto ya no está en tu perfil, así que no hay nada que deshacer. "
            "Puedes volver a añadirlo en «Tu perfil»."
        )
    entrada.zona_id = anterior.zona_id
    entrada.posicion = anterior.posicion
    almacen.guardar_estancia(estancia)

    aviso = aviso.model_copy(update={"se_puede_deshacer": False})
    almacen.guardar_aviso(aviso)
    por_id = {zona.id: zona for zona in zonas}
    deshecho = registrar_aviso(
        almacen,
        estancia.id,
        "perfil_actualizado",
        aviso_deshecho(anterior.clase, por_id[anterior.zona_id], anterior.posicion),
    )
    return [aviso, deshecho]


def _cerrar_los_de_la_clase(almacen: Almacen, cambio: CambioPerfil) -> None:
    for aviso in almacen.avisos(cambio.estancia_id):
        if not aviso.se_puede_deshacer:
            continue
        previo = almacen.cambio_de_aviso(aviso.id)
        if previo and previo.nuevo.clase == cambio.nuevo.clase:
            almacen.guardar_aviso(aviso.model_copy(update={"se_puede_deshacer": False}))
