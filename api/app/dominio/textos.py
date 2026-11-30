"""Las frases que oye el huésped y lee el personal (SPEC-006). Solo se componen aquí.

Son funciones puras. Una persona ciega las oye con un lector de pantalla:
tienen que ser naturales, cortas y sin errores de concordancia. Por eso cada
clase, obstáculo y zona va con su artículo, y las frases evitan pronombres y
adjetivos que cambien con el género («Va en…», «se ha sustituido»).
"""

from collections.abc import Collection, Iterable
from datetime import UTC, datetime
from typing import NamedTuple
from zoneinfo import ZoneInfo

from app.contrato import (
    ClaseObjeto,
    ClaseObstaculo,
    Habitacion,
    Intervencion,
    ItemChecklist,
    Motivo,
    Nivel,
    ObjetoEstancia,
    Posicion,
    Rol,
    UltimaIntervencion,
    Zona,
)

MADRID = ZoneInfo("Europe/Madrid")

# --- Vocabulario: nombre y artículo ---

NOMBRES: dict[ClaseObjeto | ClaseObstaculo, str] = {
    "mando": "mando",
    "telefono": "teléfono",
    "botella": "botella",
    "vaso": "vaso",
    "cepillo": "cepillo de dientes",
    "libro": "libro",
    "silla": "silla",
    "maleta": "maleta",
    "mochila": "mochila",
    "bolso": "bolso",
}

ARTICULOS: dict[ClaseObjeto | ClaseObstaculo, str] = {
    "mando": "el",
    "telefono": "el",
    "botella": "la",
    "vaso": "el",
    "cepillo": "el",
    "libro": "el",
    "silla": "la",
    "maleta": "la",
    "mochila": "la",
    "bolso": "el",
}

MOTIVOS: dict[Motivo, str] = {
    "retirado_para_lavar": "se ha retirado para lavar",
    "colgado_guardado": "se ha guardado",
    "apartado_del_paso": "se ha apartado del paso",
    "en_reparacion": "está en reparación",
    "sustituido": "se ha sustituido",
}

MESES = (
    "enero",
    "febrero",
    "marzo",
    "abril",
    "mayo",
    "junio",
    "julio",
    "agosto",
    "septiembre",
    "octubre",
    "noviembre",
    "diciembre",
)

_FONDO = {"delante": "delante", "detras": "detrás"}


def nombre(clase: ClaseObjeto | ClaseObstaculo) -> str:
    """El nombre genérico de la clase: «cepillo de dientes»."""
    return NOMBRES[clase]


def con_articulo(clase: ClaseObjeto | ClaseObstaculo) -> str:
    """La clase con su artículo: «la botella», «el cepillo de dientes»."""
    return f"{ARTICULOS[clase]} {NOMBRES[clase]}"


def zona_con_articulo(zona: Zona) -> str:
    """La zona con su artículo: «la mesilla derecha», «el escritorio»."""
    return f"{zona.articulo} {zona.nombre}"


# --- Posición y ubicación ---


def texto_posicion(posicion: Posicion) -> str:
    """El tercio de la zona, como en el contrato, §4: «delante a la izquierda»."""
    if posicion.fondo == "centro":
        if posicion.lateral == "centro":
            return "en el centro"
        return f"a la {posicion.lateral}"
    fondo = _FONDO[posicion.fondo]
    if posicion.lateral == "centro":
        return f"{fondo}, en el centro"
    return f"{fondo} a la {posicion.lateral}"


def texto_ubicacion(zona: Zona, posicion: Posicion) -> str:
    """Zona, coma, posición: «mesilla derecha, delante a la izquierda»."""
    return f"{zona.nombre}, {texto_posicion(posicion)}"


def en_el_sitio(zona: Zona, posicion: Posicion) -> str:
    """Posición delante y zona con preposición: «a la izquierda del lavabo»."""
    de_zona = f"del {zona.nombre}" if zona.articulo == "el" else f"de la {zona.nombre}"
    return f"{texto_posicion(posicion)} {de_zona}"


# --- El perfil se actualiza solo (SPEC-020) ---


def aviso_perfil_actualizado(clase: ClaseObjeto, zona: Zona, posicion: Posicion) -> str:
    """«He anotado el cepillo de dientes a la izquierda del lavabo.»"""
    return f"He anotado {con_articulo(clase)} {en_el_sitio(zona, posicion)}."


def aviso_deshecho(clase: ClaseObjeto, zona: Zona, posicion: Posicion) -> str:
    """«Deshecho. El cepillo de dientes vuelve a la derecha del lavabo.»"""
    cual = _mayuscula(con_articulo(clase))
    return f"Deshecho. {cual} vuelve {en_el_sitio(zona, posicion)}."


def lista_natural(partes: Iterable[str]) -> str:
    """Une con comas y una «y» final: «mando, teléfono y botella»."""
    partes = list(partes)
    if len(partes) <= 1:
        return "".join(partes)
    return f"{', '.join(partes[:-1])} y {partes[-1]}"


# --- Hora ---


def en_madrid(fecha: str | datetime) -> datetime:
    """La fecha en la hora de Madrid. Una fecha sin zona horaria se toma como UTC."""
    if isinstance(fecha, str):
        fecha = datetime.fromisoformat(fecha)
    if fecha.tzinfo is None:
        fecha = fecha.replace(tzinfo=UTC)
    return fecha.astimezone(MADRID)


def a_las(fecha: str | datetime) -> str:
    """La hora de Madrid en formato de 24 horas: «a las 11:42», «a la 1:05»."""
    local = en_madrid(fecha)
    preposicion = "a la" if local.hour == 1 else "a las"
    return f"{preposicion} {local.hour}:{local.minute:02d}"


def _dia(fecha: datetime, ahora: datetime) -> str:
    """«hoy», «ayer» o «el 3 de diciembre», según el día de Madrid."""
    dias = (en_madrid(ahora).date() - en_madrid(fecha).date()).days
    if dias == 0:
        return "hoy"
    if dias == 1:
        return "ayer"
    local = en_madrid(fecha)
    return f"el {local.day} de {MESES[local.month - 1]}"


# --- Para el personal: instrucción y bloqueos ---


def instruccion(item: ItemChecklist, zonas: list[Zona]) -> str | None:
    """La frase que guía al personal para recolocar un objeto movido o que falta.

    «Mando: está en el escritorio. Va en la mesilla derecha, delante a la izquierda.»
    Si el objeto no está `movido` ni `falta`, no hay nada que decir.
    """
    por_id = {zona.id: zona for zona in zonas}
    esperada = por_id[item.esperado.zona_id]
    sujeto = nombre(item.clase).capitalize()
    va_en = f"Va en {esperada.articulo} {texto_ubicacion(esperada, item.esperado.posicion)}."

    if item.estado == "falta":
        pronombre = "la" if ARTICULOS[item.clase] == "la" else "lo"
        return f"{sujeto}: no {pronombre} veo. {va_en}"
    if item.estado != "movido" or item.visto is None:
        return None
    if item.visto.zona_id == item.esperado.zona_id:
        esta = texto_posicion(item.visto.posicion)
        va = texto_posicion(item.esperado.posicion)
        return f"{sujeto}: está {esta}. Va {va}."
    vista = por_id[item.visto.zona_id]
    return f"{sujeto}: está en {zona_con_articulo(vista)}. {va_en}"


def bloqueo_objeto(clase: ClaseObjeto, nivel: Nivel) -> str:
    """Por qué no se puede cerrar: «Falta confirmar la botella (imprescindible).»"""
    return f"Falta confirmar {con_articulo(clase)} ({nivel})."


def bloqueo_paso(nombre_paso: str, obstaculos: Iterable[ClaseObstaculo] = ()) -> str:
    """Por qué no se puede cerrar una zona de paso.

    Sin revisar: «Falta confirmar la zona de paso de la cama al baño.»
    Con obstáculos (SPEC-021): «Hay una silla en el paso de la cama al baño.»
    """
    obstaculos = _sin_repetir(obstaculos)
    if obstaculos:
        return f"{_hay_en_el_paso(nombre_paso, obstaculos)}."
    return f"Falta confirmar la zona de paso {nombre_paso}."


def instruccion_paso(nombre_paso: str, obstaculos: Iterable[ClaseObstaculo]) -> str:
    """La frase que guía al personal para despejar una zona de paso (SPEC-021).

    «Hay una silla en el paso de la cama al baño. Apártala y repite la foto.»
    Con varios: «Hay una silla y una maleta en el paso… Apártalas y repite la foto.»
    """
    obstaculos = _sin_repetir(obstaculos)
    if not obstaculos:
        return f"El paso {nombre_paso} no está despejado. Despéjalo y repite la foto."
    if len(obstaculos) == 1:
        pronombre = "la" if ARTICULOS[obstaculos[0]] == "la" else "lo"
    else:
        femenino = all(ARTICULOS[o] == "la" for o in obstaculos)
        pronombre = "las" if femenino else "los"
    return (
        f"{_hay_en_el_paso(nombre_paso, obstaculos)}. "
        f"Apárta{pronombre} y repite la foto."
    )


def _sin_repetir(obstaculos: Iterable[ClaseObstaculo]) -> list[ClaseObstaculo]:
    """Los obstáculos en el orden en que llegan, cada uno una vez."""
    return list(dict.fromkeys(obstaculos))


def _hay_en_el_paso(nombre_paso: str, obstaculos: list[ClaseObstaculo]) -> str:
    """«Hay una silla y un bolso en el paso de la cama al baño», sin punto."""
    con_indefinido = (
        f"{'una' if ARTICULOS[o] == 'la' else 'un'} {NOMBRES[o]}" for o in obstaculos
    )
    return f"Hay {lista_natural(con_indefinido)} en el paso {nombre_paso}"


# --- Para el huésped: aviso de cierre y resumen ---


class Cambio(NamedTuple):
    """Un cambio justificado, para contárselo al huésped."""

    clase: ClaseObjeto
    motivo: Motivo
    nueva_zona: Zona | None = None


def texto_cambio(cambio: Cambio) -> str:
    """«el libro se ha apartado del paso y está en el escritorio»."""
    texto = f"{con_articulo(cambio.clase)} {MOTIVOS[cambio.motivo]}"
    if cambio.nueva_zona is not None:
        texto += f" y está en {zona_con_articulo(cambio.nueva_zona)}"
    return texto


def cambios_justificados(items: list[ItemChecklist], zonas: list[Zona]) -> list[Cambio]:
    """Los ítems justificados del checklist, en su orden, como `Cambio`."""
    por_id = {zona.id: zona for zona in zonas}
    return [
        Cambio(
            clase=item.clase,
            motivo=item.motivo,
            nueva_zona=por_id[item.nueva_zona_id] if item.nueva_zona_id else None,
        )
        for item in items
        if item.estado == "justificado" and item.motivo is not None
    ]


SIN_RESOLVER = frozenset({"pendiente", "falta", "movido"})
"""Estados de un ítem que el cierre deja sin confirmar (solo importantes: los
imprescindibles sin resolver no dejan cerrar)."""

NOTA_SIN_CONFIRMAR = "no se ha podido confirmar"
CODIGO_VINCULACION_DESCONOCIDO = (
    "Ese código de vinculación no existe. Revísalo y vuelve a intentarlo."
)
"""La `nota` de un objeto que se cierra sin confirmar. El texto que escribe el
personal no llega al huésped por ningún sitio."""

ETIQUETAS_NO_ENCONTRADO = ("No lo encuentro", "El huésped se lo ha llevado")
"""Los motivos del cierre que cuentan que el objeto se ha buscado y no está.

Son dos etiquetas de la pantalla de cierre (SPEC-012), tal como las manda la
web en `motivos`. El huésped no las oye: oye la frase de aquí, la misma para
las dos (SPEC-028). Si cambian en la web, falla una prueba de `test_textos.py`.
"""

NOTA_NO_ENCONTRADO = "no se ha encontrado"
"""La `nota` de un objeto que se cierra sin encontrar (SPEC-028)."""


def nota_motivo(motivo: Motivo) -> str:
    """La `nota` de un objeto con un cambio justificado: «se ha retirado para lavar».

    Sin participios («retirado», «retirada»): vale para cualquier clase.
    """
    return MOTIVOS[motivo]


def nota_no_disponible(nota: str | None) -> str:
    """La `nota` de un objeto que mantenimiento retira (SPEC-022).

    «no está disponible: vuelve mañana», o «no está disponible» si no hay
    nota. Es el único texto del personal que oye el huésped: va sin espacios
    de sobra y sin punto final, que lo pone la frase.
    """
    limpia = (nota or "").strip().rstrip(".").strip()
    return f"no está disponible: {limpia}" if limpia else "no está disponible"


def donde_ha_quedado(item: ItemChecklist, zonas: list[Zona]) -> str:
    """Dónde está un objeto sustituido: «la mesilla derecha, delante a la izquierda».

    Donde lo vio la captura de salida; si no lo vio, su sitio de referencia.
    """
    por_id = {zona.id: zona for zona in zonas}
    lugar = item.visto if item.visto and item.visto.zona_id in por_id else item.esperado
    zona = por_id.get(lugar.zona_id)
    if zona is None:
        return lugar.texto
    return f"{zona.articulo} {texto_ubicacion(zona, lugar.posicion)}"


def dice_no_encontrado(motivo: str) -> bool:
    """Si el motivo del personal es una de `ETIQUETAS_NO_ENCONTRADO`.

    No distingue mayúsculas ni espacios al principio y al final. Cualquier
    otro texto es un motivo sin más: no se interpreta ni se reenvía.
    """
    return motivo.strip().casefold() in {
        etiqueta.casefold() for etiqueta in ETIQUETAS_NO_ENCONTRADO
    }


def sin_encontrar(
    items: list[ItemChecklist], no_encontrados: Collection[str]
) -> list[ClaseObjeto]:
    """Las clases de los ítems que se cierran sin encontrar, en su orden.

    `no_encontrados` son los `objeto_id` que decide el cierre
    (`dominio.intervencion.objetos_sin_encontrar`).
    """
    return [
        item.clase
        for item in items
        if item.estado in SIN_RESOLVER and item.objeto_id in no_encontrados
    ]


def sin_confirmar(
    items: list[ItemChecklist], no_encontrados: Collection[str] = ()
) -> list[ClaseObjeto]:
    """Las clases de los demás ítems que se cierran sin resolver, en su orden."""
    return [
        item.clase
        for item in items
        if item.estado in SIN_RESOLVER and item.objeto_id not in no_encontrados
    ]


def _mayuscula(texto: str) -> str:
    return texto[:1].upper() + texto[1:]


def _balance(
    cambios: list[Cambio],
    no_encontrados: list[ClaseObjeto],
    no_confirmados: list[ClaseObjeto],
) -> str:
    """Cómo ha quedado la habitación, sin decir nunca algo que no se ha visto.

    - Todo confirmado: «Todo en su sitio.» o «Todo en su sitio salvo: …; ….»
    - Con objetos sin resolver no se dice «Todo en su sitio»: primero los
      cambios, si los hay; después «No se ha encontrado el teléfono.»; y al
      final «No se ha podido confirmar el cepillo de dientes.»
    """
    lista_cambios = "; ".join(texto_cambio(c) for c in cambios)
    if not no_encontrados and not no_confirmados:
        if not cambios:
            return "Todo en su sitio."
        return f"Todo en su sitio salvo: {lista_cambios}."
    frases = [f"{_mayuscula(lista_cambios)}."] if cambios else []
    return " ".join(frases + _sin_resolver(no_encontrados, no_confirmados))


def _sin_resolver(
    no_encontrados: list[ClaseObjeto], no_confirmados: list[ClaseObjeto]
) -> list[str]:
    """«No se ha encontrado el teléfono.» y «No se ha podido confirmar el vaso.»"""
    frases = []
    if no_encontrados:
        verbo = "ha" if len(no_encontrados) == 1 else "han"
        objetos = lista_natural(con_articulo(clase) for clase in no_encontrados)
        frases.append(f"No se {verbo} encontrado {objetos}.")
    if no_confirmados:
        verbo = "ha" if len(no_confirmados) == 1 else "han"
        objetos = lista_natural(con_articulo(clase) for clase in no_confirmados)
        frases.append(f"No se {verbo} podido confirmar {objetos}.")
    return frases


DE_MANTENIMIENTO = frozenset({"sustituido", "en_reparacion"})
"""Los motivos que el aviso de mantenimiento cuenta con su propia frase."""


def _balance_mantenimiento(
    items: list[ItemChecklist], zonas: list[Zona], no_encontrados: Collection[str]
) -> str:
    """Cómo deja la habitación mantenimiento (SPEC-022).

    «Se ha sustituido el mando; está en la mesilla derecha, delante a la
    izquierda. El teléfono no está disponible: vuelve mañana.» Primero lo
    sustituido, con dónde está, y después lo que no está disponible, con su
    nota. Sin «nuevo» ni «nueva»: vale para cualquier clase. Lo demás se
    cuenta como en limpieza; si no hay nada de lo suyo, igual que limpieza.
    """
    justificados = [
        item for item in items if item.estado == "justificado" and item.motivo
    ]
    frases = [
        f"Se ha sustituido {con_articulo(item.clase)}; "
        f"está en {donde_ha_quedado(item, zonas)}."
        for item in justificados
        if item.motivo == "sustituido"
    ]
    frases += [
        f"{_mayuscula(con_articulo(item.clase))} {nota_no_disponible(item.nota)}."
        for item in justificados
        if item.motivo == "en_reparacion"
    ]
    otros = [
        cambio
        for cambio in cambios_justificados(items, zonas)
        if cambio.motivo not in DE_MANTENIMIENTO
    ]
    faltan = sin_encontrar(items, no_encontrados)
    dudosos = sin_confirmar(items, no_encontrados)
    if not frases:
        return _balance(otros, faltan, dudosos)
    if otros:
        frases.append(f"{_mayuscula('; '.join(texto_cambio(c) for c in otros))}.")
    return " ".join(frases + _sin_resolver(faltan, dudosos))


def _como_ha_quedado(
    items: list[ItemChecklist],
    zonas: list[Zona],
    no_encontrados: Collection[str],
    rol: Rol = "limpieza",
) -> str:
    if rol == "mantenimiento":
        return _balance_mantenimiento(items, zonas, no_encontrados)
    return _balance(
        cambios_justificados(items, zonas),
        sin_encontrar(items, no_encontrados),
        sin_confirmar(items, no_encontrados),
    )


def aviso_cierre(
    intervencion: Intervencion,
    items: list[ItemChecklist],
    zonas: list[Zona],
    no_encontrados: Collection[str] = (),
) -> str:
    """El aviso al huésped al cerrar una intervención.

    «Limpieza terminada a las 11:42. Todo en su sitio salvo: el vaso se ha
    retirado para lavar.» `items` son todos los del checklist: también los que
    se cierran sin resolver. De esos, los `objeto_id` de `no_encontrados` se
    nombran con «No se ha encontrado…» y los demás con «No se ha podido
    confirmar…».
    """
    if intervencion.cerrada_en is None:
        raise ValueError("La intervención tiene que estar cerrada para avisar.")
    hora = a_las(intervencion.cerrada_en)
    if intervencion.rol == "mantenimiento":
        encabezado = f"Mantenimiento ha terminado {hora}."
    else:
        encabezado = f"Limpieza terminada {hora}."
    balance = _como_ha_quedado(items, zonas, no_encontrados, intervencion.rol)
    return f"{encabezado} {balance}"


def resumen_voz(
    habitacion: Habitacion,
    ultima_intervencion: UltimaIntervencion | None,
    items: list[ItemChecklist] | None = None,
    ahora: datetime | None = None,
    no_encontrados: Collection[str] = (),
) -> str:
    """Lo que se oye al escanear la puerta.

    Sin intervenciones: «Habitación 214. Preparada.» Tras un cierre:
    «Habitación 214. Revisada hoy a las 11:42. Todo en su sitio.» `items` es el
    checklist con el que se cerró la última intervención y `no_encontrados`,
    los objetos que se cerraron sin encontrar: cuenta lo mismo que su aviso.
    Sin `items`, solo se dice «Todo en su sitio» si `todo_en_su_sitio`.
    """
    if ultima_intervencion is None:
        return f"{habitacion.nombre}. Preparada."
    cerrada = en_madrid(ultima_intervencion.cerrada_en)
    cuando = _dia(cerrada, ahora or datetime.now(UTC))
    revisada = f"{habitacion.nombre}. Revisada {cuando} {a_las(cerrada)}."
    if items is not None:
        balance = _como_ha_quedado(
            items, habitacion.zonas, no_encontrados, ultima_intervencion.rol
        )
        return f"{revisada} {balance}"
    if ultima_intervencion.todo_en_su_sitio:
        return f"{revisada} Todo en su sitio."
    return revisada


# --- Para el huésped: «¿Dónde está…?» y «¿Qué hay aquí?» (SPEC-017) ---

NO_ESTA = frozenset({"retirado", "no_disponible"})
"""Situaciones de un objeto que no está en la habitación: se dice su nota."""

NOTA_NO_ESTA = {"retirado": "se ha retirado", "no_disponible": "no está disponible"}
"""Lo que se dice de un objeto que no está en la habitación y no tiene nota."""

NOTA_NO_SE_VIO = "no se vio en la última revisión"
"""Lo que se dice de un objeto que la captura de entrada no vio (`no_estaba`)."""


def _se_da_por_alli(objeto: ObjetoEstancia) -> bool:
    """Si el objeto cuenta como presente en su zona.

    Cuenta si se ha confirmado allí, o si nadie lo ha comprobado todavía y es
    su sitio de partida. No cuenta si no está en la habitación, si la
    captura no lo vio o si se cerró sin encontrarlo o sin confirmarlo: de
    esos no se dice que están en ningún sitio.
    """
    if objeto.situacion == "en_su_sitio":
        return True
    return objeto.situacion == "sin_confirmar" and objeto.nota is None


def frase_donde_esta(
    objeto: ObjetoEstancia, zonas: list[Zona], ahora: datetime | None = None
) -> str:
    """Lo que se oye al preguntar por un objeto.

    - En su sitio: «El mando está en la mesilla derecha, delante a la
      izquierda. Confirmado hoy a las 11:42.»
    - Sin comprobar: «… delante a la izquierda. Todavía no se ha comprobado.»
    - Fuera de la habitación, su nota: «El vaso se ha retirado para lavar.»
    - Sin encontrar, sin confirmar o sin ver: lo que pasó y su sitio: «El
      teléfono no se ha encontrado. Su sitio es el escritorio, a la izquierda.»
    """
    sujeto = _mayuscula(con_articulo(objeto.clase))
    if objeto.situacion in NO_ESTA:
        return f"{sujeto} {objeto.nota or NOTA_NO_ESTA[objeto.situacion]}."

    por_id = {zona.id: zona for zona in zonas}
    zona = por_id.get(objeto.zona_id) if objeto.zona_id else None
    if zona is None or objeto.posicion is None:
        return f"No hay ningún sitio anotado para {con_articulo(objeto.clase)}."
    sitio = f"{zona.articulo} {texto_ubicacion(zona, objeto.posicion)}"

    if not _se_da_por_alli(objeto):
        que_paso = NOTA_NO_SE_VIO if objeto.situacion == "no_estaba" else objeto.nota
        return f"{sujeto} {que_paso}. Su sitio es {sitio}."

    frases = [f"{sujeto} está en {sitio}."]
    if objeto.nota:
        # Un cambio que lo ha dejado en otra zona: «Se ha apartado del paso.»
        frases.append(f"{_mayuscula(objeto.nota)}.")
    if objeto.situacion == "en_su_sitio" and objeto.confirmado_en:
        cuando = _dia(en_madrid(objeto.confirmado_en), ahora or datetime.now(UTC))
        frases.append(f"Confirmado {cuando} {a_las(objeto.confirmado_en)}.")
    else:
        frases.append("Todavía no se ha comprobado.")
    return " ".join(frases)


def frase_que_hay(zona: Zona, objetos: list[ObjetoEstancia]) -> str:
    """Lo que se oye al escanear la etiqueta de una zona.

    «Mesilla derecha: mando y botella.» o «Mesilla izquierda: no hay nada
    anotado.» Solo nombra lo que se da por allí, en el orden de `objetos`.
    """
    nombres = [
        nombre(objeto.clase)
        for objeto in objetos
        if objeto.zona_id == zona.id and _se_da_por_alli(objeto)
    ]
    contenido = lista_natural(nombres) if nombres else "no hay nada anotado"
    return f"{_mayuscula(zona.nombre)}: {contenido}."


def frases_objeto(
    objetos: list[ObjetoEstancia], zonas: list[Zona], ahora: datetime | None = None
) -> dict[str, str]:
    """`Estado.frases_objeto`: de cada objeto, su «¿Dónde está…?»."""
    return {objeto.id: frase_donde_esta(objeto, zonas, ahora) for objeto in objetos}


def frases_zona(zonas: list[Zona], objetos: list[ObjetoEstancia]) -> dict[str, str]:
    """`Estado.frases_zona`: de cada zona de la habitación, su «¿Qué hay aquí?»."""
    return {zona.id: frase_que_hay(zona, objetos) for zona in zonas}
