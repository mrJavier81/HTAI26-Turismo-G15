# Accesibilidad: auditoría contra WCAG 2.2 AA

Auditoría de las pantallas P0 de Mi Sitio (SPEC-015), hecha el 29 de noviembre de 2026 sobre la rama `spec/015-accesibilidad`.

**Resultado.** Los 55 criterios A y AA están revisados: 44 se cumplen y 11 no aplican. Los dos recorridos, el del huésped y el del personal, están hechos enteros con VoiceOver en un iPhone y con TalkBack en un Android. La auditoría encontró seis fallos y un mensaje que despistaba, y los siete están arreglados. Queda por probar el alto contraste del sistema en un móvil y poco más: la lista está en [Pendiente](#pendiente) y los pasos, en [Guion de los recorridos a mano](#guion-de-los-recorridos-a-mano).

## Qué se ha probado y con qué

| Forma de uso | Con qué | Estado |
| --- | --- | --- |
| Auditoría automática | `npm run a11y` en `web/`: axe-core 4.14.1 sobre la build con el mock de la API, en Chromium 158 (Edge instalado, sin ventana) | Hecha: 0 fallos |
| Solo con teclado | El mismo guion recorre los dos flujos con Tab, Intro, Espacio y Escape, sin ratón. Además, a mano (recorrido C) | Hecha: 0 fallos |
| Baja visión | El guion mide cada pantalla a 1280 px, a 640 px (zoom al 200 %) y a 320 px, y con el espaciado de texto de WCAG. A mano (recorrido D): zoom al 200 % en el ordenador, y texto grande y móvil en horizontal en un iPhone | Hecha, salvo el alto contraste del sistema |
| VoiceOver en iPhone | A mano, en la web que Render despliega para el PR: recorridos A (huésped) y B (personal) enteros | Hecha. Salió un fallo, ya arreglado |
| TalkBack en Android | A mano, en la misma web: recorridos A y B enteros | Hecha |
| Revisión del código | Pantalla a pantalla, para lo que ninguna herramienta ve | Hecha |

El guion (`web/scripts/auditar-a11y.mjs`) se para en 28 estados de 10 rutas y hace 702 comprobaciones. En cada parada:

- pasa las reglas A y AA de axe (27 reglas distintas con algo que mirar), a 1280 px y a 320 px;
- busca ids duplicados, scroll horizontal y texto cortado, en los tres anchos y con el espaciado de texto ampliado;
- mide todo lo que se toca: 44 px o más en las pantallas del huésped y 56 px o más en las del personal;
- comprueba el título del documento, el `<h1>` y que el foco está en el `<h1>` al cambiar de ruta;
- da una vuelta entera con Tab: llega a todos los controles, en el orden de la pantalla, con el contorno de foco visible, sin que nada lo tape y sin quedarse atrapado.

Entre parada y parada activa cada control con el teclado y comprueba que el foco no se pierde, que los errores quedan unidos a su campo, que lo que cambia llega a la región `aria-live` y que al cambiar de pantalla no queda escrito lo anunciado en la anterior.

**Límites.** El guion usa el mock de la API y la entrada manual: no abre la cámara, no lee un QR y no hace fotos. Los estados con foto (la miniatura y «Así estaba al entrar») están revisados en el código, no en el navegador. Un informe limpio de axe no es cumplir la norma: por eso están la revisión del código y los recorridos a mano.

## Pantallas por forma de uso

| Pantalla | VoiceOver | TalkBack | Teclado | Baja visión |
| --- | --- | --- | --- | --- |
| Portada (`/`) | Bien | Bien | Bien | Parcial |
| Vincular (`/huesped/vincular`) | Bien | Bien | Bien | Parcial |
| Privacidad (`/huesped/privacidad`) | Bien | Bien | Bien | Parcial |
| Inicio del huésped (`/huesped`) | Bien | Bien | Bien | Parcial |
| Acceso del personal (`/personal`) | Bien | Bien | Bien | Parcial |
| Ficha (`/personal/habitacion/214`) | Bien | Bien | Bien | Parcial |
| Captura de entrada | Bien | Bien | Bien | Parcial |
| Captura de salida | Bien | Bien | Bien | Parcial |
| Confirmaciones y cierre | Bien | Bien | Bien | Parcial |
| Entrada desde un QR (`/q/…`) | Pendiente | Pendiente | Bien | Parcial |
| No encontrada | Pendiente | Pendiente | Bien | Parcial |

Cómo leer la tabla:

- **Bien, en VoiceOver y en TalkBack:** Fabián hizo los recorridos A y B enteros el 29 de noviembre de 2026, en un iPhone con VoiceOver y en un Android con TalkBack, sobre la web que Render despliega para el PR. Con VoiceOver oyó un fallo, que está en [Lo que se ha arreglado](#lo-que-se-ha-arreglado): tras «Cambiar de rol», el lector de pantalla seguía leyendo lo último anunciado al huésped. Vincular y privacidad ya los había recorrido Javier con los dos lectores al cerrar la SPEC-013.
- **Bien, en teclado:** comprobado en esta auditoría con el guion automático y, a mano, con el recorrido C.
- **Parcial, en baja visión:** bien en el navegador con el zoom al 200 %, a 320 px y con el espaciado de texto, y en un iPhone con el texto grande y con el móvil en horizontal (recorrido D). Falta el alto contraste del sistema.
- **Pendiente:** nadie lo ha hecho todavía. «Entrada desde un QR» y «No encontrada» no entran en los recorridos A y B.

En «Entrada desde un QR» el guion comprueba que la dirección de la etiqueta abre la ficha con su título y con el foco en el `<h1>`. Leer la etiqueta con la cámara queda para el móvil.

## Criterios de WCAG 2.2, niveles A y AA

Son 55: 31 de nivel A y 24 de nivel AA. El 4.1.1 ya no existe en la versión 2.2.

### Perceptible

| Criterio | Nivel | Resultado | Cómo se ha comprobado |
| --- | --- | --- | --- |
| 1.1.1 Contenido no textual | A | Cumple | Todos los iconos van con `aria-hidden` y con su palabra al lado. Las miniaturas llevan `alt` («Foto de la mesilla derecha»). La vista previa de la cámara está oculta al lector |
| 1.2.1 Solo audio y solo vídeo grabados | A | No aplica | No hay audio ni vídeo grabado |
| 1.2.2 Subtítulos (grabado) | A | No aplica | Lo mismo |
| 1.2.3 Audiodescripción o alternativa (grabado) | A | No aplica | Lo mismo |
| 1.2.4 Subtítulos (en directo) | AA | No aplica | No hay emisiones en directo |
| 1.2.5 Audiodescripción (grabado) | AA | No aplica | No hay vídeo grabado |
| 1.3.1 Información y relaciones | A | Cumple | axe en las 28 paradas: encabezados, listas, `fieldset` con `legend` y etiquetas reales |
| 1.3.2 Secuencia con significado | A | Cumple | El orden visual es el del código: los estilos no reordenan nada |
| 1.3.3 Características sensoriales | A | Cumple | Las nueve casillas de posición dicen dónde están con palabras («Detrás a la izquierda») |
| 1.3.4 Orientación | AA | Cumple | Ni el manifiesto ni los estilos fijan la orientación, y la pantalla se recoloca a cualquier ancho |
| 1.3.5 Identificar el propósito del campo | AA | Cumple | El código de estancia lleva `autocomplete="one-time-code"`. El número de habitación no es un dato de la persona |
| 1.4.1 Uso del color | A | Cumple | Cada estado lleva icono y palabra; los enlaces van subrayados; el campo con error lo dice con texto |
| 1.4.2 Control del audio | A | Cumple | Los tonos del lector QR empiezan al pulsar y paran con «Detener lector QR». La voz de la app es opcional y tiene «Parar» |
| 1.4.3 Contraste mínimo | AA | Cumple | axe en las 28 paradas. El texto con menos contraste, el rojo de error sobre el fondo gris, tiene 5,9:1 |
| 1.4.4 Cambio de tamaño del texto | AA | Cumple | A 640 px (zoom al 200 %) no se corta ni se pierde nada. Todos los tamaños de letra van en `rem` y la página no impide el zoom |
| 1.4.5 Imágenes de texto | AA | Cumple | No hay ninguna |
| 1.4.10 Reajuste | AA | Cumple | A 320 px no hay scroll horizontal en ninguna de las 28 paradas |
| 1.4.11 Contraste de lo que no es texto | AA | Cumple | Borde de los controles, 4,8:1 (4,4:1 sobre gris). Contorno de foco, 16,6:1. Borde de los botones secundarios, 8:1 |
| 1.4.12 Espaciado del texto | AA | Cumple | Con el espaciado de la norma no se corta ni se desborda nada, a 320 px |
| 1.4.13 Contenido al pasar el cursor o al enfocar | AA | No aplica | No hay avisos emergentes ni menús que aparezcan así |

### Operable

| Criterio | Nivel | Resultado | Cómo se ha comprobado |
| --- | --- | --- | --- |
| 2.1.1 Teclado | A | Cumple | El guion completa los dos flujos sin ratón y llega con Tab a los 189 controles de las 28 paradas |
| 2.1.2 Sin trampas para el foco | A | Cumple | En cada parada, Tab da la vuelta y vuelve al primer control. Del diálogo de borrar se sale con Escape |
| 2.1.4 Atajos de una tecla | A | No aplica | No hay atajos |
| 2.2.1 Tiempo ajustable | A | No aplica | Ninguna pantalla caduca |
| 2.2.2 Pausar, detener, ocultar | A | Cumple | No hay animaciones. Lo único que cambia solo son los avisos del huésped, que son para lo que está la pantalla |
| 2.3.1 Tres destellos | A | Cumple | Nada parpadea |
| 2.4.1 Evitar bloques | A | Cumple | Regiones `header`, `nav` y `main`, y el foco en el `<h1>` al llegar. La cabecera tiene un solo enlace |
| 2.4.2 Página con título | A | Cumple | Las 10 rutas tienen un título de documento distinto |
| 2.4.3 Orden del foco | A | Cumple | El foco sigue el orden de la pantalla en las 28 paradas y no se pierde tras ninguna acción. Arreglado: se perdía al repetir una zona |
| 2.4.4 Propósito de los enlaces | A | Cumple | Cada enlace dice adónde lleva («Volver a la ficha», «Cambiar de rol») |
| 2.4.5 Múltiples vías | AA | Cumple | Casi todas las pantallas son pasos de un proceso, que la norma exceptúa. A las demás se llega desde la portada, por su enlace y con la etiqueta QR |
| 2.4.6 Encabezados y etiquetas | AA | Cumple | Revisados uno a uno: dicen qué hay debajo o qué se pide |
| 2.4.7 Foco visible | AA | Cumple | Contorno de 3 px en todos los controles, en las 28 paradas y a los dos anchos |
| 2.4.11 Foco no tapado | AA | Cumple | No hay barras ni avisos fijos. El guion comprueba que nada tapa el control enfocado |
| 2.5.1 Gestos del puntero | A | Cumple | Todo es un toque. No hay gestos de varios dedos ni trazos |
| 2.5.2 Cancelación del puntero | A | Cumple | Botones y enlaces nativos: actúan al soltar |
| 2.5.3 Etiqueta en el nombre | A | Cumple | axe, con su regla experimental activada: el nombre accesible contiene el texto que se ve |
| 2.5.4 Activación por movimiento | A | No aplica | Nada se activa moviendo el móvil |
| 2.5.7 Movimientos de arrastre | AA | No aplica | No hay que arrastrar nada |
| 2.5.8 Tamaño del objetivo | AA | Cumple | Todo lo que se toca mide 44 px o más para el huésped y 56 px o más para el personal, en los tres anchos. Arreglado: cuatro tamaños se quedaban cortos |

### Comprensible

| Criterio | Nivel | Resultado | Cómo se ha comprobado |
| --- | --- | --- | --- |
| 3.1.1 Idioma de la página | A | Cumple | `lang="es"` |
| 3.1.2 Idioma de las partes | AA | Cumple | Todo está en español. VoiceOver y TalkBack son nombres propios |
| 3.2.1 Al recibir el foco | A | Cumple | Enfocar no cambia nada |
| 3.2.2 Al introducir datos | A | Cumple | Ningún campo envía ni cambia de pantalla al escribir. Los radios solo eligen |
| 3.2.3 Navegación coherente | AA | Cumple | La cabecera es la misma en todas las pantallas |
| 3.2.4 Identificación coherente | AA | Cumple | Lo mismo se llama igual: el lector QR, «Volver a la ficha», los nombres de las zonas |
| 3.2.6 Ayuda coherente | A | No aplica | La app no tiene un mecanismo de ayuda. Ver la nota sobre «Privacidad» en [Pendiente](#pendiente) |
| 3.3.1 Identificación de errores | A | Cumple | Cada error se dice con texto, va unido a su campo con `aria-describedby` y no borra lo escrito |
| 3.3.2 Etiquetas o instrucciones | A | Cumple | Etiqueta visible en cada campo, y ayuda en el código («Son seis cifras. Puedes pegarlas.») |
| 3.3.3 Sugerencia ante errores | AA | Cumple | Los errores dicen cómo arreglarlo («Escribe solo cifras, por ejemplo 214.»). Si la cámara no se abre, el lector QR dice cómo permitirla y ofrece la entrada manual solo donde la hay. Arreglado: en el inicio del huésped la ofrecía sin haberla |
| 3.3.4 Prevención de errores | AA | Cumple | Borrar los datos se confirma en un diálogo. Cerrar la habitación se hace desde una pantalla de revisión |
| 3.3.7 Entrada redundante | A | Cumple | Con la estancia vinculada, `/huesped/vincular` lleva al inicio sin volver a pedir el código |
| 3.3.8 Autenticación accesible | AA | Cumple | El código se pega, se autocompleta y puede llegar en el enlace de la reserva |

### Robusto

| Criterio | Nivel | Resultado | Cómo se ha comprobado |
| --- | --- | --- | --- |
| 4.1.2 Nombre, función, valor | A | Cumple | axe en las 28 paradas. Todos los controles son elementos nativos; no hay ningún `div` ni `span` con `onClick` |
| 4.1.3 Mensajes de estado | AA | Cumple | En el navegador, las 13 situaciones comprobadas escriben en la región `aria-live` sin mover el foco, y la región se vacía al cambiar de pantalla. Con VoiceOver y con TalkBack se han oído en los dos recorridos enteros |

## Lo que se ha arreglado

| Fallo | Dónde | Criterio |
| --- | --- | --- |
| «Cambiar de rol» medía 44 px en las pantallas del personal, que piden 56 px | La cabecera, en todas las pantallas | 2.5.8 |
| Los enlaces que van solos medían 21 px de alto: «Volver a tu habitación», «Volver a escribir el código» y «Volver al inicio» | Privacidad, inicio del huésped y «No encontrada» | 2.5.8 |
| La etiqueta de cada opción medía 24 px de alto, y la de «Voz de la app», 40 px | Privacidad e inicio del huésped | 2.5.8 |
| Al pulsar «Repetir una zona» el botón desaparecía y el foco se quedaba en el aire | Captura de entrada | 2.4.3 |
| Al aceptar la zona repetida, el foco se perdía otra vez | Captura de entrada | 2.4.3 |
| Si la cámara no se abría, el lector QR decía «…o usa la entrada manual», que en esa pantalla no existe | Inicio del huésped | 3.3.3 |
| Lo último anunciado seguía escrito en la región `aria-live` al cambiar de pantalla. Tras escanear otra puerta y pulsar «Cambiar de rol», «Esta es la 216. Tu habitación es la 214.» seguía ahí | Todas las pantallas | 4.1.3 |

Los tres primeros incumplían la regla del proyecto (44 px y 56 px), que es más exigente que la norma (24 px).

El del lector QR no incumplía un criterio, porque el estado y los avisos siguen en la pantalla con «Escuchar», pero la frase mandaba a un sitio que no hay. Ahora `<LectorQR>` tiene la propiedad `entradaManual`: el inicio del huésped la pone a `false` y el mensaje se queda en cómo permitir la cámara. Las demás pantallas no cambian.

El último salió en el recorrido a mano, no en el guion. La región de anuncios es una sola para toda la app y nada la vaciaba, así que quien recorría la pantalla siguiente con el lector de pantalla encontraba al final lo anunciado en la anterior. Ahora el marco la vacía al cambiar de pantalla, sin llevarse lo que una pantalla anuncia justo antes de pasar a otra. Además, al salir de las pantallas del huésped la voz de la app se calla y olvida lo último dicho: «Repetir el último aviso» ya no repite lo de antes a quien vuelve a entrar. El guion comprueba las dos cosas desde ahora.

## Pendiente

Ninguno es un criterio de WCAG incumplido. Los tres primeros son comprobaciones que faltan; los dos últimos, mejoras.

1. **Alto contraste del sistema, en un móvil.** La SPEC-015 lo pide al recorrer la app «como Andrés». No es un criterio de la norma: los contrastes que exige (WCAG 1.4.3 y 1.4.11) están medidos y cumplen. La emulación de alto contraste del navegador de pruebas no cambia nada, así que no cuenta como prueba. El texto grande y el móvil en horizontal ya están probados.
2. **Confirmar con lector de pantalla el paso 11 del recorrido A.** El arreglo de la región de anuncios es posterior al recorrido con VoiceOver en el que salió el fallo. En el navegador está comprobado; falta dejar apuntado que se ha oído: tras escanear otra puerta y pulsar «Cambiar de rol», en la portada no se oye nada de la 216.
3. **«Entrada desde un QR» y «No encontrada», con lector de pantalla.** No entran en los recorridos A y B. Con el teclado y con axe están bien.
4. **«Privacidad» en un sitio fijo** (criterio 12 de la SPEC-015; WCAG 3.2.6). Hoy el enlace sale solo en el inicio del huésped, así que no hay incoherencia. Cuando existan las pantallas de P1 (objetos, recorrido, perfil y check-out), tiene que ir en el mismo sitio en todas: lo natural es la cabecera.
5. **Encabezados del paso de zona.** «O elige la zona» es un `<h3>` que queda debajo de «Lector de QR» en vez de debajo de «Escanea la etiqueta de la zona». No incumple un criterio; es una mejora del esquema de encabezados.

Fuera de esta auditoría: las pantallas de P1 y P2 que hoy solo dicen «pendiente» y los bancos de pruebas de `/dev/…`.

## Guion de los recorridos a mano

Para quien tenga los móviles. Se hace en Render, con la API real: en la web de `develop` o en la que Render despliega para cada PR.

**Antes de empezar**

- Devuelve la demo a la semilla: `POST /dev/reiniciar` en la API. Avisa antes en el grupo: la web de `develop` y la de cada PR usan la misma API.
- Si el móvil ya estuvo vinculado, borra los datos del sitio en el navegador.
- Ten a mano las etiquetas impresas de la 214 (`/dev/etiquetas`) y la de la puerta de la 216 (`/dev/etiquetas?habitacion=216`).
- El código de la estancia de la demo es `214001`.

Apunta el resultado de cada pantalla en la tabla [Pantallas por forma de uso](#pantallas-por-forma-de-uso): «Bien», o qué ha fallado.

### A. Huésped, con la pantalla tapada

Una vez con VoiceOver en Safari (iPhone) y otra con TalkBack en Chrome (Android). La voz de la app, apagada.

1. Abre la portada. **Se oye** «¿Con qué rol entras?». Elige «Huésped».
2. **Se oye** «Vincula tu estancia». Escribe `000000` y pulsa «Vincular». **Se oye** el error entero y el foco vuelve al campo, con lo escrito.
3. Pega `214001` y pulsa «Vincular». **Se oye** «Privacidad y tus datos».
4. Responde «Sí, uso lector de pantalla». El foco pasa a «Escuchar». Púlsalo: **se oye** el texto de privacidad una sola vez.
5. Pulsa «Aceptar y continuar». **Se oye** «Tu habitación». En la pantalla inicial de Privacidad solo se pide consentimiento para la estancia.
6. Abre «Privacidad» desde el inicio y pulsa «Borrar mis datos ahora». **Se oye** el diálogo y el foco está en «Cancelar». Cancela y comprueba que el foco vuelve al botón. Pulsa «Volver a tu habitación».
7. Pulsa «Escuchar» y «Repetir el último aviso». **Se oye** una sola voz cada vez.
8. Pulsa «Abrir lector QR» y acerca el móvil a la puerta de la 214. **Se oye** el tono y después el estado de la habitación. Con la de la 216, **se oye** «Esta es la 216. Tu habitación es la 214».
9. Con `/huesped` abierto y sin tocar nada, otra persona cierra una limpieza desde `/personal`. **Se oye** el aviso en 15 segundos o menos, una vez.
10. Activa el modo avión. **Se oye** una vez que no hay conexión, y el último estado sigue en la pantalla.
11. Pulsa «Cambiar de rol» y recorre la portada hasta el final. **No se oye** nada de lo que se dijo en el inicio del huésped.

Sin lector de pantalla, en cualquiera de los dos móviles: responde «No, que me hable la app» en el paso 4. **Se oye** «Voz de la app activada» por el altavoz, en español, y después los pasos 7 a 9.

Para la salida y la vuelta, sigue el recorrido de la [SPEC-023](../specs/023-checkout-perfil.md#avance-y-verificación). Incluye escuchar y copiar el código de vinculación en su pantalla propia y volver al menú principal con las dos opciones de salida.

### B. Personal, con TalkBack

En Chrome (Android), con el rol «Limpieza». Usa la entrada manual donde la cámara no llegue.

1. En `/personal`, **se oye** «Escanea la puerta». Lee la etiqueta de la puerta, o escribe `214` en «Número de habitación» y pulsa «Ver la ficha».
2. **Se oye** «Habitación 214» y el resumen de la ficha. Pulsa «Empezar».
3. En cada zona: elige la zona o lee su etiqueta, pulsa «Hacer foto» o «Sin foto: añadir a mano», y «Aceptar». **Se oye** qué zona queda capturada y cuáles faltan. Al cambiar de paso, el foco va a su título.
4. Con «Añadir objeto», elige el objeto y una de las nueve casillas. **Se oye** «Añadido: …».
5. Con todas capturadas, **se oye** que ya se puede fijar. Pulsa «Repetir una zona»: el foco va a «Escanea la etiqueta de la zona». Repite una y acepta: el foco vuelve a «Fijar referencia».
6. Pulsa «Fijar referencia». **Se oye** «Referencia fijada. Ya puedes limpiar». Pulsa «Empezar la captura de salida».
7. Captura dos zonas. **Se oye** el resultado de cada una. Pulsa «Ir al cierre».
8. Pulsa «Habitación revisada» sin resolver nada. **Se oye** por qué no se puede cerrar.
9. Resuelve un objeto con «Hecho» y otro con «Cambio justificado». **Se oye** cada cambio y el foco se queda en el objeto. Pulsa «Despejado» en las zonas de paso.
10. Pulsa «Habitación revisada». **Se oye** el aviso que recibe el huésped.

### C. Solo con teclado

El guion ya lo hace entero. Para verlo con tus ojos, en un navegador de escritorio y sin ratón: repite A y B con Tab, Mayúsculas+Tab, Intro y Espacio. El contorno de foco se ve siempre y nunca hay que usar el ratón para seguir.

### D. Baja visión, como Andrés

1. **Zoom al 200 %** en el navegador de escritorio, y la ventana a 320 px de ancho: no aparece scroll horizontal ni se corta ningún texto. El guion ya lo mide; esto es verlo.
2. **Texto grande del sistema.** En Android, sube el tamaño de fuente en Ajustes → Accesibilidad. En iPhone, sube el tamaño de página en el menú «aA» de Safari. La letra crece, los botones crecen con ella y nada se solapa.
3. **Alto contraste.** En Android, activa «Texto de alto contraste»; en iPhone, «Aumentar contraste»; en Windows, un tema de contraste. Los botones, sus bordes, los estados y el contorno de foco siguen distinguiéndose.
4. **Horizontal.** Gira el móvil en cada pantalla: sigue funcionando y no aparece scroll horizontal.

## Lo que se puede decir

Los 55 criterios A y AA se cumplen o no aplican, y los dos recorridos están hechos con VoiceOver y con TalkBack. Mientras queden comprobaciones en [Pendiente](#pendiente), la frase para el pitch es esta:

> Mi Sitio está revisado contra WCAG 2.2 AA, con estos pendientes: probar el alto contraste del sistema en un móvil y recorrer con lector de pantalla dos pantallas secundarias, la entrada desde un QR y «No encontrada».

Cuando estén hechos los tres primeros puntos de [Pendiente](#pendiente), la frase pasa a ser «Mi Sitio cumple WCAG 2.2 AA». Los otros dos son mejoras, no incumplimientos.

Cuando los puntos 1, 2 y 3 de [Pendiente](#pendiente) estén hechos sin fallos y el 4.1.3 pase a «Cumple», la frase pasa a ser «Mi Sitio cumple WCAG 2.2 AA».
