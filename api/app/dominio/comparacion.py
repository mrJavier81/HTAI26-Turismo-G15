"""Motor de comparación (SPEC-004).

Decide si cada objeto ha vuelto a su sitio y si la habitación se puede cerrar.
Son funciones puras: SPEC-005 las llama para recalcular el checklist después
de cada cambio. La regla de «mismo sitio» es la del contrato, §4.
"""

from dataclasses import dataclass
from math import dist, isclose
from typing import NamedTuple

from app.contrato import (
    ConfirmacionHecho,
    ConfirmacionJustificado,
    Deteccion,
    ItemChecklist,
    ObjetoEstancia,
    PasoChecklist,
    Posicion,
    Ubicacion,
)
from app.dominio.textos import bloqueo_objeto, bloqueo_paso

TOLERANCIA_MISMO_SITIO = 0.15
"""Distancia máxima entre centros, en fracción de la foto, para ser el mismo sitio.

Evita falsos «movido» cuando un objeto cae justo en la frontera entre dos
tercios. Si se cambia, se cambia también en el contrato, §4.
"""

RESUELTOS = frozenset({"ok", "hecho", "justificado"})
"""Estados de un ítem que no impiden cerrar."""

Confirmacion = ConfirmacionHecho | ConfirmacionJustificado


@dataclass(frozen=True)
class Lugar:
    """Dónde está algo: zona, tercio y, si se conoce, el centro en la foto."""

    zona_id: str
    posicion: Posicion
    cx: float | None = None
    cy: float | None = None


class Cierre(NamedTuple):
    puede_cerrar: bool
    bloqueos: list[str]
    requiere_motivo: list[str]


def mismo_sitio(a: Lugar, b: Lugar) -> bool:
    """Misma zona y, además, mismo tercio o centros a 0,15 o menos."""
    if a.zona_id != b.zona_id:
        return False
    if a.posicion == b.posicion:
        return True
    if a.cx is None or a.cy is None or b.cx is None or b.cy is None:
        return False
    distancia = dist((a.cx, a.cy), (b.cx, b.cy))
    return distancia <= TOLERANCIA_MISMO_SITIO or isclose(
        distancia, TOLERANCIA_MISMO_SITIO
    )


def comparar(
    objetos: list[ObjetoEstancia],
    salida: dict[str, list[Deteccion]],
    confirmaciones: list[Confirmacion],
    zonas: list[str],
) -> list[ItemChecklist]:
    """El estado de cada objeto en la captura de salida, frente a su referencia.

    `salida` tiene una clave por zona ya capturada, con lo que se ha visto en
    ella. Los ítems salen en el orden de `objetos`.
    """
    seguidos = [o for o in objetos if _se_sigue(o, zonas)]
    libres = {zona_id: list(dets) for zona_id, dets in salida.items()}
    vistos: dict[str, Lugar] = {}

    # Primero, cada objeto busca su clase en su propia zona.
    for objeto in seguidos:
        candidatas = [
            d for d in libres.get(objeto.zona_id, []) if d.clase == objeto.clase
        ]
        if candidatas:
            referencia = _referencia(objeto)
            elegida = max(
                candidatas,
                key=lambda d: (
                    mismo_sitio(referencia, _lugar(objeto.zona_id, d)),
                    d.confianza,
                ),
            )
            libres[objeto.zona_id].remove(elegida)
            vistos[objeto.id] = _lugar(objeto.zona_id, elegida)

    # Solo las detecciones que sobran explican que algo esté en otra zona.
    for objeto in seguidos:
        if objeto.id in vistos:
            continue
        candidatas = [
            (zona_id, d)
            for zona_id, dets in libres.items()
            for d in dets
            if d.clase == objeto.clase
        ]
        if candidatas:
            zona_id, elegida = max(candidatas, key=lambda par: par[1].confianza)
            libres[zona_id].remove(elegida)
            vistos[objeto.id] = _lugar(zona_id, elegida)

    ultima = {c.objeto_id: c for c in confirmaciones}
    return [
        _item(
            objeto,
            vistos.get(objeto.id),
            objeto.zona_id in salida,
            ultima.get(objeto.id),
        )
        for objeto in seguidos
    ]


def evaluar_cierre(
    items: list[ItemChecklist],
    pasos: list[PasoChecklist],
    motivos: dict[str, str],
) -> Cierre:
    """Si se puede cerrar y, si no, por qué.

    Bloquean los imprescindibles sin resolver y las zonas de paso que no están
    despejadas. Un importante sin resolver necesita un motivo en `motivos`.
    """
    bloqueos: list[str] = []
    requiere_motivo: list[str] = []
    for item in items:
        if item.estado in RESUELTOS:
            continue
        if item.nivel == "imprescindible":
            bloqueos.append(bloqueo_objeto(item.clase, item.nivel))
        elif not motivos.get(item.objeto_id, "").strip():
            requiere_motivo.append(item.objeto_id)
    for paso in pasos:
        if paso.estado != "despejado":
            bloqueos.append(bloqueo_paso(paso.nombre, paso.obstaculos))
    return Cierre(
        puede_cerrar=not bloqueos and not requiere_motivo,
        bloqueos=bloqueos,
        requiere_motivo=requiere_motivo,
    )


def _se_sigue(objeto: ObjetoEstancia, zonas: list[str]) -> bool:
    """Si el objeto sale en el checklist de esta intervención."""
    return (
        objeto.nivel != "secundario"
        and objeto.situacion != "no_estaba"
        and objeto.zona_id is not None
        and objeto.posicion is not None
        and objeto.zona_id in zonas
    )


def _referencia(objeto: ObjetoEstancia) -> Lugar:
    return Lugar(objeto.zona_id, objeto.posicion, objeto.cx, objeto.cy)


def _lugar(zona_id: str, deteccion: Deteccion) -> Lugar:
    return Lugar(zona_id, deteccion.posicion, deteccion.cx, deteccion.cy)


def _item(
    objeto: ObjetoEstancia,
    visto: Lugar | None,
    zona_capturada: bool,
    confirmacion: Confirmacion | None,
) -> ItemChecklist:
    if visto is None:
        estado = "falta" if zona_capturada else "pendiente"
    elif mismo_sitio(_referencia(objeto), visto):
        estado = "ok"
    else:
        estado = "movido"

    motivo = None
    nueva_zona_id = None
    nota = None
    if isinstance(confirmacion, ConfirmacionHecho):
        estado = "hecho"
    elif isinstance(confirmacion, ConfirmacionJustificado):
        estado = "justificado"
        motivo = confirmacion.motivo
        nueva_zona_id = confirmacion.nueva_zona_id
        nota = _nota(confirmacion)

    # `visto.texto` e `instruccion` necesitan los nombres de las zonas, que
    # `comparar` no recibe: los rellena SPEC-005 con `textos.texto_ubicacion`
    # y `textos.instruccion`.
    return ItemChecklist(
        objeto_id=objeto.id,
        clase=objeto.clase,
        origen=objeto.origen,
        nivel=objeto.nivel,
        esperado=Ubicacion(
            zona_id=objeto.zona_id, posicion=objeto.posicion, texto=objeto.texto or ""
        ),
        estado=estado,
        visto=(
            Ubicacion(zona_id=visto.zona_id, posicion=visto.posicion, texto="")
            if visto
            else None
        ),
        instruccion=None,
        motivo=motivo,
        nueva_zona_id=nueva_zona_id,
        nota=nota,
    )


def _nota(confirmacion: ConfirmacionJustificado) -> str | None:
    """La nota de un «No disponible», sin espacios de sobra (SPEC-022).

    Solo acompaña a `en_reparacion` (contrato, §6): con otro motivo no se
    guarda, para que al huésped no le llegue un texto que nadie ha repasado.
    """
    if confirmacion.motivo != "en_reparacion":
        return None
    return (confirmacion.nota or "").strip() or None
