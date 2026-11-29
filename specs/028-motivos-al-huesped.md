---
id: SPEC-028
titulo: Al huésped le llega por qué no se ha confirmado un objeto
estado: hecha
owner: fabian
prioridad: P1
area: api
estimacion: 2h
depende_de: [SPEC-005, SPEC-006]
integra_con: [SPEC-012, SPEC-014, SPEC-017]
casos_de_uso: [CU-31, CU-44]
---

# SPEC-028 · Al huésped le llega por qué no se ha confirmado un objeto

## Para qué

Cuando Rosa cierra la habitación sin haber encontrado el mando, Lucía oye «No se ha podido confirmar el mando». No sabe si nadie lo ha buscado o si alguien lo ha buscado y no está. Rosa sí lo ha dicho, porque al cerrar ha elegido «No lo encuentro», pero el servidor descarta ese motivo.

Con esta spec, Lucía oye «No se ha encontrado el mando». Sabe que no merece la pena buscarlo a tientas y que puede llamar a recepción. Se oye al final de la demo, al escanear la puerta, si la limpieza se ha cerrado con un objeto sin encontrar.

## Alcance

**Entra**

- En `api/app/dominio/textos.py`, una frase nueva para el huésped: «No se ha encontrado el mando.» Sale en el aviso de cierre y en el resumen de voz de la puerta. Su versión corta, «no se ha encontrado», es la `nota` del objeto.
- **Cuándo se dice.** Tienen que darse las tres cosas:
  - el objeto es un importante que se cierra sin resolver;
  - el detector tampoco lo ha visto: su ítem está en `falta` o en `pendiente`;
  - el motivo que llega en `motivos` es una de las dos etiquetas de la SPEC-012: «No lo encuentro» o «El huésped se lo ha llevado».
- **En cualquier otro caso, como hasta ahora:** «No se ha podido confirmar el mando.» Vale para «Otro», para un texto que no sea una de las dos etiquetas y para un objeto que el detector ha visto en otro sitio (`movido`).
- El cierre (`api/app/dominio/intervencion.py` y `api/app/rutas/intervenciones.py`) recuerda qué objetos se cerraron sin encontrar, para que el resumen de la puerta diga lo mismo que el aviso. Guarda eso, no el texto del motivo.
- Una prueba que falla si las dos etiquetas que reconoce el servidor dejan de estar en `web/src/personal/confirmaciones.ts`, y un comentario en ese archivo que lo avisa.
- Poner al día las notas de las SPEC-005, SPEC-006 y SPEC-012, que hoy dicen que el motivo no llega al huésped.

**No entra**

- Cambiar el contrato. `motivos` sigue siendo texto. Cerrarlo a una lista de valores es lo limpio, pero va en un PR aparte y después de la entrega.
- Decirle al huésped la suposición del personal («te lo has llevado»). Las dos etiquetas dan la misma frase.
- Reenviar al huésped el texto que llega en `motivos`, o guardarlo.
- Cambios en lo que hace la web. Las pantallas ya leen las frases del servidor (SPEC-012 y SPEC-014). El aviso del mock sigue siendo fijo.
- Los secundarios. Siguen sin compararse y el aviso no los nombra. Se habló y se dejó para más adelante; no tiene spec.

## Criterios de aceptación

Cada uno es una prueba en `api/tests/`.

**Las frases** (`test_textos.py`)

1. **Aviso con un objeto sin encontrar.** «Limpieza terminada a las 11:42. No se ha encontrado el teléfono.»
2. **Varios.** En plural: «No se han encontrado el mando y el teléfono.»
3. **Orden.** Con todo a la vez van primero los cambios justificados, después lo no encontrado y al final lo no confirmado: «Limpieza terminada a las 11:42. El vaso se ha retirado para lavar. No se ha encontrado el teléfono. No se ha podido confirmar el cepillo de dientes.»
4. **Nunca «Todo en su sitio».** Con un objeto sin encontrar, de cualquier clase, el aviso no lo dice.
5. **Concordancia.** Con cada clase, la frase lleva su artículo: «la botella», «el cepillo de dientes».
6. **Resumen de la puerta.** «Habitación 214. Revisada hoy a las 11:42. No se ha encontrado el teléfono.»

**El cierre** (`test_intervenciones.py`)

7. **«No lo encuentro».** Con el teléfono en `falta`, `POST …/cerrar` con `{ "motivos": { "obj-telefono": "No lo encuentro" } }` devuelve el aviso del criterio 1. Después, `GET /estancias/est-demo/estado` da el resumen del criterio 6 y el teléfono `sin_confirmar`, con `nota` «no se ha encontrado».
8. **«El huésped se lo ha llevado»** da exactamente lo mismo. Ninguna frase dice quién se lo ha llevado.
9. **«Otro» y cualquier otro texto, como hasta ahora.** El aviso dice «No se ha podido confirmar el teléfono» y la `nota` es «no se ha podido confirmar». El texto que llega en `motivos` no aparece en el aviso, ni en el resumen, ni en la `nota`, ni en el checklist.
10. **Visto en otro sitio.** Si el detector ha visto el objeto en otra zona (`movido`), la frase es «No se ha podido confirmar…», aunque el motivo sea «No lo encuentro».
11. **Mayúsculas y espacios.** « no lo encuentro » se reconoce igual que «No lo encuentro».

**Las etiquetas**

12. **Sin desincronizar.** Una prueba lee `web/src/personal/confirmaciones.ts` y falla si no contiene, tal cual, las dos etiquetas que reconoce el servidor.

## Contrato

No cambia [CONTRATO.md](CONTRATO.md), ni `web/src/contrato/`, ni `api/app/contrato.py`.

- **Consume** el cuerpo de `POST /intervenciones/{id}/cerrar` ([contrato, §6](CONTRATO.md#6-api)), `{ "motivos": { "<objeto_id>": "frase" } }`, tal como está. Lo nuevo es que el servidor mira si la frase es una de las dos etiquetas.
- **Expone** lo mismo, con otra frase dentro: `Aviso.texto`, `Estado.resumen_voz` y `ObjetoEstancia.nota`.

## Notas

- **Cambia una decisión de las SPEC-005 y SPEC-006.** Las dos dejaron escrito que el motivo del personal no llega al huésped por ningún sitio. Lo que querían evitar sigue en pie: el texto del personal no se reenvía ni se guarda, y nunca se dice «Todo en su sitio» con algo sin aparecer. Lo que cambia es que el servidor distingue «no encontrado» de «no confirmado» y lo dice con una frase suya.
- **Por qué no se reenvía el texto.** `motivos` acepta cualquier texto. La web solo manda tres etiquetas, pero otro cliente podría mandar lo que fuera, y acabaría leído en voz alta al huésped. Las frases para el huésped las genera el servidor ([FUNDAMENTOS.md](FUNDAMENTOS.md#lo-que-no-se-negocia)).
- **El hecho, no la suposición.** «El huésped se lo ha llevado» es lo que cree quien limpia. Puede no ser verdad y, con un objeto del hotel, suena a acusación. Al huésped le basta saber que se ha buscado y no está.
- **Si el detector lo ha visto, no se dice que no se ha encontrado.** Un `movido` es un objeto visto en otra zona: «no se ha encontrado» contradiría lo que ha visto la app.
- **El servidor depende del texto de dos etiquetas de la web.** Si alguien las cambia en `confirmaciones.ts`, el huésped vuelve a oír «no se ha podido confirmar»: se pierde el detalle, pero no se dice nada falso. La prueba del criterio 12 avisa antes de que pase.
- **Los imprescindibles no cambian.** Sin resolver, siguen sin dejar cerrar, así que nunca llegan a esta frase.
- **En la demo** solo se oye contra la API real. Con `VITE_API_MOCK=1` el aviso del cierre es fijo.

## Plan y tareas

- [x] **Frases** (`dominio/textos.py`): las dos etiquetas y `dice_no_encontrado`, que las reconoce sin distinguir mayúsculas ni espacios; `NOTA_NO_ENCONTRADO`; el balance con tres grupos, en el orden del criterio 3. `aviso_cierre` y `resumen_voz` reciben `no_encontrados`, con un argumento opcional: quien no lo pasa oye lo de siempre. Criterios 1 a 6 y 11.
- [x] **Cierre** (`dominio/intervencion.py`): `objetos_sin_encontrar` saca de los ítems y de `motivos` qué objetos se cierran sin encontrar (solo `falta` o `pendiente`, con una de las dos etiquetas); `TrabajoIntervencion.no_encontrados` los recuerda; `aplicar_cierre` les pone la nota nueva. Criterios 9 y 10.
- [x] **Rutas** (`rutas/intervenciones.py` y `rutas/estancias.py`): `cerrar` calcula la lista, la guarda y se la pasa al aviso y al cierre; `estado` se la pasa al resumen. Criterios 7 y 8.
- [x] **Etiquetas** (`tests/test_textos.py`): la prueba que lee `web/src/personal/confirmaciones.ts`. Criterio 12.
- [x] **Pruebas que ya había:** la de «el motivo escrito no llega al huésped» se queda como está y sigue pasando. La que sustituye `aviso_cierre` y `resumen_voz` por dobles acepta el argumento nuevo.
- [x] **Specs al día:** una nota en las SPEC-005, SPEC-006 y SPEC-012, con un enlace a esta.
- [x] **Comprobar:** `pytest` (497), `ruff check .` y `ruff format --check .`. En la web, `npm test` (309), `npm run lint` y `npm run build`. A mano, con la API en local y por HTTP: los cuatro casos de la tabla de abajo.

**Cómo se ha comprobado cada criterio**

| Criterio | Prueba |
| --- | --- |
| 1, 2, 3 | `test_textos.py`: `test_028_1_…`, `test_028_2_…` y `test_028_3_…`, con la frase literal |
| 4 y 5 | `test_028_4_y_5_…`, una vez por cada una de las seis clases |
| 6 | `test_028_6_…`: el resumen literal, y que cuenta lo mismo que el aviso |
| 7, 8 y 11 | `test_intervenciones.py`: `test_028_cerrar_sin_encontrar_se_lo_dice_al_huesped`, con las dos etiquetas y con otras mayúsculas y espacios. Mira el aviso, el resumen y la `nota` de `/estado`, y que ningún texto diga «llevado» ni «encuentro» |
| 9 | `test_028_9_…` en los dos archivos: «Otro» y otros textos dan la frase de siempre, y el texto no sale en el aviso, en `/estado` ni en el checklist |
| 10 | `test_028_10_…`: con el teléfono visto en la mesilla izquierda, el ítem es `movido` y la frase es «No se ha podido confirmar…» |
| 12 | `test_028_12_las_etiquetas_son_las_que_manda_la_web` |

La lógica pura tiene además sus pruebas en `test_intervencion_dominio.py`: qué se da por no encontrado (`falta` y `pendiente` sí; `movido`, `ok`, `hecho` y `justificado` no) y la nota que deja el cierre.

A mano, contra la API levantada en local, se ha recorrido el bucle entero por HTTP cuatro veces, con el teléfono sin resolver:

| El detector | Motivo | Aviso, resumen de la puerta y nota |
| --- | --- | --- |
| No lo ve | «No lo encuentro» | «No se ha encontrado el teléfono.» · «no se ha encontrado» |
| No lo ve | «El huésped se lo ha llevado» | Lo mismo |
| No lo ve | «Otro» | «No se ha podido confirmar el teléfono.» · «no se ha podido confirmar» |
| Lo ve en otra zona | «No lo encuentro» | «No se ha podido confirmar el teléfono.» · «no se ha podido confirmar» |

**En Chrome de Android,** en un emulador con Android 16 y Chrome 133, contra la web y la API de este PC. La entrada y la salida se han mandado a la API, porque piden cámara; el cierre y lo del huésped se han hecho en las pantallas:

- **Cierre, como limpieza.** Al elegir «No lo encuentro» y pulsar «Habitación revisada», la pantalla enseña «Limpieza terminada a las 13:18. No se ha encontrado el teléfono.» y la región `aria-live` recibe ese mismo aviso.
- **Huésped, al pulsar «Escuchar».** La pantalla enseña y la región recibe «Habitación 214. Revisada hoy a las 13:18. No se ha encontrado el teléfono.»
- **Huésped, con la app abierta.** Un segundo cierre, con «El huésped se lo ha llevado», llega solo a la lista de avisos y a la región, con la misma frase.

**Sin comprobar:** oírlo con TalkBack o con VoiceOver. En el emulador se ha visto lo que la web le entrega al lector de pantalla, no lo que el lector dice. No es un criterio y la web no cambia: enseña y anuncia las frases del servidor, como ya hacía.

**Dónde oírlo.** En la preview de Render de este PR no se puede: Render solo despliega ahí la web, que llama a la API de `develop`. Se podrá oír cuando esto esté en `develop`: cerrar con un importante sin resolver, elegir «No lo encuentro» y escanear la puerta como huésped.

**Decisiones tomadas:**

- **Un punto final ya es otro texto.** «No lo encuentro.» no se reconoce: la holgura es solo de mayúsculas y de espacios alrededor, como dice el criterio 11. La web manda la etiqueta sin punto.
- **Las pruebas van en los archivos de la SPEC-005 y la SPEC-006,** con el prefijo `test_028_` para no chocar con sus números de criterio.
- **Se toca `web/src/personal/confirmaciones.ts`** (SPEC-012, hecha): solo un comentario junto a las etiquetas. La web hace lo mismo que antes.
- **`ultima_intervencion`,** en `rutas/estancias.py`, devuelve también la lista de no encontrados de ese cierre. Cada intervención guarda la suya: la siguiente no la arrastra, y hay una prueba de eso.
- **No se mira el nivel.** Un imprescindible sin resolver no deja cerrar, así que al cierre solo llegan importantes sin resolver.

**Pendiente fuera de esta spec:** `cerrada_en` tiene precisión de segundos. Si dos intervenciones de la misma estancia se cerraran en el mismo segundo, el resumen de la puerta contaría la primera. No pasa en el uso real, porque una intervención dura minutos, pero la prueba que cierra dos seguidas tiene que separarlas a mano.
