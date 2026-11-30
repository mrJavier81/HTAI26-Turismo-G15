"""El bucle de una intervención (SPEC-005): fijar la referencia, el checklist y el cierre.

Son funciones puras. Las rutas leen del almacén, llaman a estas funciones y
guardan lo que devuelven. Comparar y decidir si se puede cerrar es de SPEC-004
(`dominio.comparacion`); las frases, de SPEC-006 (`dominio.textos`).
"""

from collections.abc import Collection, Iterable, Mapping
from typing import get_args

from pydantic import Field

from app.contrato import (
    Checklist,
    ClaseObjeto,
    CuerpoPaso,
    Deteccion,
    Intervencion,
    ItemChecklist,
    Modelo,
    ObjetoEstancia,
    Paso,
    PasoChecklist,
    Perfil,
    Rol,
    Zona,
)
from app.dominio.checkout import ReferenciaPerfil, referencias_de_entrada
from app.dominio.comparacion import Confirmacion, comparar, evaluar_cierre
from app.dominio.estancia import NIVEL_FUERA_DEL_PERFIL
from app.dominio.textos import (
    NOTA_NO_ENCONTRADO,
    NOTA_SIN_CONFIRMAR,
    dice_no_encontrado,
    instruccion,
    instruccion_paso,
    nota_motivo,
    nota_no_disponible,
    texto_ubicacion,
)

CLASES_DE_OBJETO: frozenset[str] = frozenset(get_args(ClaseObjeto))
"""Lo que se sigue. Las demás clases que manda el detector son obstáculos."""

QUEDAN_EN_SU_SITIO = frozenset({"ok", "hecho"})
"""Estados de un ítem que, al cerrar, dejan el objeto `en_su_sitio`."""

NO_VISTOS = frozenset({"falta", "pendiente"})
"""Estados de un ítem que el detector no ha visto en ninguna zona. Un `movido`
sí se ha visto, en otro sitio: de ese no se dice que no se ha encontrado."""

RETIRAN = frozenset({"retirado_para_lavar", "colgado_guardado"})
"""Motivos que, sin zona nueva, dejan el objeto `retirado`."""


class TrabajoIntervencion(Modelo):
    """Lo capturado durante una intervención. Interno: no sale tal cual por la API.

    `Intervencion` (contrato) solo dice la fase y las zonas; esto guarda lo
    que hace falta para recalcular el checklist después de cada cambio.
    """

    entrada: dict[str, list[Deteccion]] = Field(default_factory=dict)
    referencias_perfil: list[ReferenciaPerfil] = Field(default_factory=list)
    salida: dict[str, list[Deteccion]] = Field(default_factory=dict)
    pasos: dict[str, CuerpoPaso] = Field(default_factory=dict)
    confirmaciones: list[Confirmacion] = Field(default_factory=list)
    todo_en_su_sitio: bool | None = None
    """Se rellena al cerrar: todos los ítems estaban en `ok` o `hecho`."""
    checklist_cierre: Checklist | None = None
    """El checklist con el que se cerró. Lo cuentan el aviso y el resumen de voz,
    y es el que se devuelve después: los objetos ya han cambiado con el cierre."""
    no_encontrados: list[str] = Field(default_factory=list)
    """Se rellena al cerrar: los `objeto_id` que se cerraron sin encontrar
    (SPEC-028). Es lo único que queda de los motivos: su texto no se guarda."""

    def fijar_referencias_perfil(
        self, objetos: list[ObjetoEstancia], perfil: Perfil | None, zonas: list[str]
    ) -> None:
        self.referencias_perfil = referencias_de_entrada(objetos, perfil, zonas)


# --- Fijar la referencia ---


def fijar_referencia(
    objetos: list[ObjetoEstancia],
    entrada: dict[str, list[Deteccion]],
    zonas: list[Zona],
    perfil: Perfil | None,
    solo_hotel: bool = False,
) -> list[ObjetoEstancia]:
    """Lo visto en la captura de entrada pasa a ser dónde debe estar cada objeto.

    - Una clase vista que ya es un objeto mueve la referencia de ese objeto.
    - Una clase nueva crea un objeto `personal`, con el nivel del perfil o
      `importante` si el perfil no dice nada.
    - Un objeto que no se ha visto queda `no_estaba`.

    `zonas` son las de la intervención. Solo se tocan los objetos con la
    referencia en ellas, o sin referencia. Un objeto por clase y zona: si una
    clase sale dos veces en la misma zona, cuenta la de más confianza.

    Con `solo_hotel`, la captura es de mantenimiento (SPEC-022): solo mueve
    objetos del hotel. Los personales se quedan como estaban y lo que se vea
    de ellos no crea objetos: no salen en su checklist, así que nadie los
    confirmaría después.
    """
    por_zona = {zona.id: zona for zona in zonas}
    resultado = [o.model_copy(deep=True) for o in objetos]
    en_juego = [
        o
        for o in resultado
        if (o.zona_id is None or o.zona_id in por_zona)
        and (o.origen == "hotel" or not solo_hotel)
    ]
    vistas = _una_por_clase_y_zona(entrada, por_zona)
    asignados: set[str] = set()
    pendientes: list[tuple[str, Deteccion]] = []

    # Primero, el objeto de esa clase que ya tenía la referencia en esa zona.
    for zona_id, deteccion in vistas:
        objeto = _libre(en_juego, asignados, deteccion.clase, zona_id)
        if objeto is None:
            pendientes.append((zona_id, deteccion))
        else:
            _mover(objeto, por_zona[zona_id], deteccion)
            asignados.add(objeto.id)

    # Después, cualquier objeto libre de esa clase; si no queda, uno nuevo.
    for zona_id, deteccion in sorted(pendientes, key=lambda par: -par[1].confianza):
        objeto = _libre(en_juego, asignados, deteccion.clase)
        if objeto is None:
            if solo_hotel:
                continue
            objeto = _nuevo_personal(deteccion.clase, resultado, perfil)
            resultado.append(objeto)
        _mover(objeto, por_zona[zona_id], deteccion)
        asignados.add(objeto.id)

    for objeto in en_juego:
        if objeto.id not in asignados:
            objeto.situacion = "no_estaba"
            objeto.confirmado_en = None
            objeto.confirmado_por = None
    return resultado


def _una_por_clase_y_zona(
    entrada: dict[str, list[Deteccion]], zonas: dict[str, Zona]
) -> list[tuple[str, Deteccion]]:
    """Las detecciones de objetos, una por clase y zona, en el orden de las zonas."""
    vistas = []
    for zona_id in zonas:
        mejores: dict[str, Deteccion] = {}
        for deteccion in entrada.get(zona_id, []):
            if deteccion.clase not in CLASES_DE_OBJETO:
                continue
            actual = mejores.get(deteccion.clase)
            if actual is None or deteccion.confianza > actual.confianza:
                mejores[deteccion.clase] = deteccion
        vistas.extend((zona_id, d) for d in mejores.values())
    return vistas


def _libre(
    objetos: Iterable[ObjetoEstancia],
    asignados: set[str],
    clase: str,
    zona_id: str | None = None,
) -> ObjetoEstancia | None:
    for objeto in objetos:
        if objeto.id in asignados or objeto.clase != clase:
            continue
        if zona_id is None or objeto.zona_id == zona_id:
            return objeto
    return None


def _mover(objeto: ObjetoEstancia, zona: Zona, deteccion: Deteccion) -> None:
    objeto.zona_id = zona.id
    objeto.posicion = deteccion.posicion.model_copy()
    objeto.cx = deteccion.cx
    objeto.cy = deteccion.cy
    objeto.texto = texto_ubicacion(zona, deteccion.posicion)
    objeto.situacion = "sin_confirmar"
    objeto.nota = None
    objeto.confirmado_en = None
    objeto.confirmado_por = None


def _nuevo_personal(
    clase: str, objetos: list[ObjetoEstancia], perfil: Perfil | None
) -> ObjetoEstancia:
    preferencia = next(
        (o for o in (perfil.objetos if perfil else []) if o.clase == clase), None
    )
    ids = {o.id for o in objetos}
    id_objeto = f"obj-{clase}"
    n = 2
    while id_objeto in ids:
        id_objeto = f"obj-{clase}-{n}"
        n += 1
    return ObjetoEstancia(
        id=id_objeto,
        clase=clase,
        origen="personal",
        nivel=preferencia.nivel if preferencia else NIVEL_FUERA_DEL_PERFIL,
        noche=preferencia.noche if preferencia else False,
        zona_id=None,
        posicion=None,
        cx=None,
        cy=None,
        texto=None,
        situacion="sin_confirmar",
        nota=None,
        confirmado_en=None,
        confirmado_por=None,
    )


# --- Checklist ---


def objetos_que_ve(rol: Rol, objetos: list[ObjetoEstancia]) -> list[ObjetoEstancia]:
    """Mantenimiento no ve la clase ni la posición de lo personal (contrato, §7)."""
    if rol == "mantenimiento":
        return [o for o in objetos if o.origen == "hotel"]
    return objetos


def construir_checklist(
    intervencion: Intervencion,
    trabajo: TrabajoIntervencion,
    objetos: list[ObjetoEstancia],
    pasos: list[Paso],
    zonas: list[Zona],
    motivos: dict[str, str] | None = None,
) -> Checklist:
    """El checklist de la captura de salida, recalculado desde cero.

    `zonas` son las de la habitación: dan nombre a `visto.texto` y a la
    `instruccion` de cada ítem, que `comparar` deja sin rellenar.
    """
    items = con_textos(
        comparar(
            objetos_que_ve(intervencion.rol, objetos),
            trabajo.salida,
            trabajo.confirmaciones,
            intervencion.zonas,
        ),
        zonas,
    )
    pasos_checklist = [_paso(paso, trabajo.pasos.get(paso.id)) for paso in pasos]
    cierre = evaluar_cierre(items, pasos_checklist, motivos or {})
    return Checklist(
        intervencion=intervencion,
        items=items,
        pasos=pasos_checklist,
        puede_cerrar=cierre.puede_cerrar,
        bloqueos=cierre.bloqueos,
        requiere_motivo=cierre.requiere_motivo,
    )


def con_textos(items: list[ItemChecklist], zonas: list[Zona]) -> list[ItemChecklist]:
    """Los ítems con `visto.texto` y la `instruccion` para recolocar."""
    por_zona = {zona.id: zona for zona in zonas}
    resultado = []
    for item in items:
        item = item.model_copy(deep=True)
        if item.visto is not None and item.visto.zona_id in por_zona:
            item.visto.texto = texto_ubicacion(
                por_zona[item.visto.zona_id], item.visto.posicion
            )
        item.instruccion = instruccion(item, zonas)
        resultado.append(item)
    return resultado


def _paso(paso: Paso, marcado: CuerpoPaso | None) -> PasoChecklist:
    if marcado is None:
        estado, obstaculos = "pendiente", []
    elif marcado.despejado:
        estado, obstaculos = "despejado", []
    else:
        estado, obstaculos = "obstaculo", list(marcado.obstaculos)
    return PasoChecklist(
        paso_id=paso.id,
        nombre=paso.nombre,
        estado=estado,
        obstaculos=obstaculos,
        instruccion=(
            instruccion_paso(paso.nombre, obstaculos) if estado == "obstaculo" else None
        ),
    )


def con_confirmacion(
    confirmaciones: list[Confirmacion], nueva: Confirmacion
) -> list[Confirmacion]:
    """Las confirmaciones con la nueva; sustituye la anterior del mismo objeto."""
    return [c for c in confirmaciones if c.objeto_id != nueva.objeto_id] + [nueva]


# --- Cierre ---


def todo_en_su_sitio(items: list[ItemChecklist]) -> bool:
    return all(item.estado in QUEDAN_EN_SU_SITIO for item in items)


def objetos_sin_encontrar(
    items: list[ItemChecklist], motivos: Mapping[str, str]
) -> list[str]:
    """Los `objeto_id` que se cierran sin encontrar, en el orden del checklist.

    Son los ítems que el detector no ha visto (`NO_VISTOS`) y cuyo motivo, de
    los que manda el personal al cerrar, dice que se ha buscado y no está
    (`textos.dice_no_encontrado`). El aviso, el resumen y la `nota` los cuentan
    con «no se ha encontrado» en vez de «no se ha podido confirmar» (SPEC-028).
    """
    return [
        item.objeto_id
        for item in items
        if item.estado in NO_VISTOS
        and dice_no_encontrado(motivos.get(item.objeto_id, ""))
    ]


def aplicar_cierre(
    objetos: list[ObjetoEstancia],
    items: list[ItemChecklist],
    zonas: list[Zona],
    rol: Rol,
    fecha: str,
    no_encontrados: Collection[str] = (),
) -> list[ObjetoEstancia]:
    """Lo que el cierre deja en los objetos de la estancia.

    - `ok` o `hecho`: `en_su_sitio`, confirmado por el rol en esa fecha.
    - `justificado`: según el motivo (ver las Notas de la spec) y con su nota.
    - Un importante sin resolver: `sin_confirmar`, con `NOTA_NO_ENCONTRADO` si
      está en `no_encontrados` y con `NOTA_SIN_CONFIRMAR` si no. El texto que
      escribe el personal no se guarda ni llega al huésped.
    Los objetos que no salen en el checklist no cambian.
    """
    por_zona = {zona.id: zona for zona in zonas}
    por_objeto = {item.objeto_id: item for item in items}
    resultado = []
    for objeto in objetos:
        objeto = objeto.model_copy(deep=True)
        item = por_objeto.get(objeto.id)
        if item is not None:
            _cerrar_objeto(
                objeto, item, por_zona, rol, fecha, objeto.id in no_encontrados
            )
        resultado.append(objeto)
    return resultado


def _cerrar_objeto(
    objeto: ObjetoEstancia,
    item: ItemChecklist,
    zonas: dict[str, Zona],
    rol: Rol,
    fecha: str,
    no_encontrado: bool = False,
) -> None:
    if item.estado in QUEDAN_EN_SU_SITIO:
        objeto.situacion = "en_su_sitio"
        objeto.nota = None
    elif item.estado == "justificado" and item.motivo is not None:
        objeto.nota = nota_motivo(item.motivo)
        if item.motivo == "en_reparacion":
            objeto.situacion = "no_disponible"
            if rol == "mantenimiento":
                # «No disponible», con la nota de quien lo retira (SPEC-022).
                objeto.nota = nota_no_disponible(item.nota)
        elif item.nueva_zona_id is not None:
            _a_zona_nueva(objeto, item, zonas[item.nueva_zona_id])
            objeto.situacion = "en_su_sitio"
        elif item.motivo in RETIRAN:
            objeto.situacion = "retirado"
        else:  # apartado_del_paso o sustituido, sin zona nueva: donde estaba.
            if item.motivo == "sustituido" and rol == "mantenimiento":
                _a_donde_se_vio(objeto, item, zonas)
            objeto.situacion = "en_su_sitio"
    else:
        objeto.situacion = "sin_confirmar"
        objeto.nota = NOTA_NO_ENCONTRADO if no_encontrado else NOTA_SIN_CONFIRMAR
        return
    objeto.confirmado_en = fecha
    objeto.confirmado_por = rol


def _a_donde_se_vio(
    objeto: ObjetoEstancia, item: ItemChecklist, zonas: dict[str, Zona]
) -> None:
    """Lo sustituido queda anotado donde lo vio la captura de salida (SPEC-022).

    Es lo que el aviso le dice al huésped (`textos.donde_ha_quedado`). Si la
    captura no lo vio, o lo vio en su mismo tercio, la referencia no cambia.
    """
    visto = item.visto
    if visto is None or visto.zona_id not in zonas:
        return
    if visto.zona_id == objeto.zona_id and visto.posicion == objeto.posicion:
        return
    objeto.zona_id = visto.zona_id
    objeto.posicion = visto.posicion.model_copy()
    # El centro era del sitio anterior: ya no sirve para comparar.
    objeto.cx = None
    objeto.cy = None
    objeto.texto = texto_ubicacion(zonas[visto.zona_id], visto.posicion)


def _a_zona_nueva(objeto: ObjetoEstancia, item: ItemChecklist, zona: Zona) -> None:
    """La referencia pasa a la zona nueva: a donde se vio, si se vio allí."""
    if item.visto is not None and item.visto.zona_id == zona.id:
        objeto.posicion = item.visto.posicion.model_copy()
    # El centro era de la foto de otra zona: ya no sirve para comparar.
    objeto.cx = None
    objeto.cy = None
    objeto.zona_id = zona.id
    objeto.texto = (
        texto_ubicacion(zona, objeto.posicion) if objeto.posicion else zona.nombre
    )
