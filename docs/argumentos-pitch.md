# Argumentos para el pitch

El banco de argumentos de Mi Sitio: frases, datos y momentos que pueden servir en los tres minutos del pitch. No es el guion: el guion sale de aquí y va en `docs/pitch.md` (SPEC-016).

Cada spec que aporte algo que se pueda contar lo añade en [«Por spec»](#por-spec) al cerrarse. **Solo lo comprobado.** Lo que esté por medir se marca así.

## La idea en una frase

> Mi Sitio es un servicio que cualquier hotel puede ofrecer con un móvil y unas etiquetas: limpieza hace una foto por zona al entrar y otra al salir, la app ve qué se ha movido y no deja cerrar la habitación hasta que lo imprescindible y los caminos están en su sitio. Después, el huésped escanea la puerta y oye «Todo en su sitio».

## Lo que sabemos del pitch

- **3 minutos exactos.** Al llegar a 0 se corta el micro. **Sin leer.**
- **Pesa más que el código y la memoria** (mentoría con DXC). Hay que **venderlo**, no explicarlo: «al hotel no le importa cómo lo has desarrollado».
- El vídeo de apoyo va **sin voz**. Lo que dice la app va en subtítulos y **lo que pasa en el vídeo se cuenta en voz alta**: puede haber personas en el jurado que no lo vean.
- Jurado con mucho peso de accesibilidad y baja visión (Banco Sabadell, Tothom, CORA, Fundación Retiluz), impacto social (Sequoia Pro, DXC, Aguas de Alicante), calidad de software (ITI, LynxView, UA) y negocio (Gusta Studio, Parque Científico).

## Una estructura posible

| Tiempo | Qué | Idea |
| --- | --- | --- |
| 0:00–0:25 | **El problema**, con una persona | Lucía es ciega. Vuelve a su habitación y el mando y su medicación no están donde los dejó. Limpieza lo movió con la mejor intención |
| 0:25–1:45 | **La solución**, con el vídeo de fondo | Captura de entrada, la botella fuera de su sitio, la app que no deja cerrar, recolocar, y Lucía que escanea la puerta y oye «Todo en su sitio» |
| 1:45–2:20 | **Por qué un hotel lo compraría** | Uno o dos minutos más por habitación, un móvil y unas etiquetas, sin instalar nada, y huéspedes que vuelven |
| 2:20–2:45 | **Confianza** | Las fotos no salen del móvil, sin datos de salud, accesible también para el personal |
| 2:45–3:00 | **Cierre** | Una frase que se recuerde. Por ejemplo, la del 10 % y el 90 % |

## Frases y datos del reto

Usarlos demuestra que hemos escuchado (fuente: [la transcripción del reto](claude_transcipcion_ideas.md)).

- **«La habitación que recuerda»**: es el nombre del reto. Mi Sitio es la forma de que la habitación recuerde.
- **«Cuando se actúa sobre un 10 %, acabas llegando al 90 %.»** Mi Sitio sirve a personas ciegas o con baja visión, mayores, con movilidad reducida… y a cualquiera que sea despistado.
- **Benidorm, primer Destino Turístico Inteligente del mundo.** Su eje de accesibilidad pasó del 62 % al **83 % en 2024**, y fue **mejor destino accesible e inclusivo de España** en los premios de FITUR de 2024.
- **El turismo accesible es de los más fieles.** Argumento directo de negocio para el hotel.
- **NaviLens:** Benidorm fue la primera ciudad en apostar por NaviLens; la segunda, Nueva York. Hoy usamos QR; mañana, las mismas etiquetas con NaviLens.
- **«No hay temporada baja; hay temporada alta o temporada maja.»** Para un guiño, no para el argumento.
- **El agua sin gas en la nevera**: el ejemplo del ponente de un objeto del hotel que el huésped quiere encontrar siempre igual.
- **La anécdota de la plaza del Castillo**: el creador de contenido en silla de ruedas que, entre tanta gente, no pudo ver el atardecer, y los paneles de cristal que se pusieron después en los miradores. Lo pensado para unos lo disfrutan todos. Contarla con nuestras palabras.

## Para el hotel: por qué lo compraría

- **Poco tiempo extra para el personal.** La propuesta estima uno o dos minutos más por habitación, y solo en las que tienen Mi Sitio. *Por medir con cronómetro (SPEC-016): hasta entonces, decirlo como estimación.*
- **Pocos toques.** Una foto por zona y «Aceptar»; botones grandes que se pulsan con guantes (56 px o más para el personal).
- **Barato.** El móvil del personal y unas etiquetas impresas. No hay que instalar nada en la habitación ni integrarlo con el sistema del hotel; si se quiere, tiene una API.
- **Sirve a un hotel de 20 habitaciones y a uno de 500**, y a otros destinos además de Benidorm.
- **Si falla algo, se sigue a mano**: sin detector, sin QR o sin red, el personal elige la zona, añade el objeto o confirma con «Hecho».
- **Fideliza:** el turismo accesible es fiel, y el perfil vuelve con el huésped (SPEC-023, si llega).

## Para el huésped: qué le cambia

- **Autonomía.** Sabe sin preguntar a nadie si sus cosas están donde las dejó.
- **«Todo en su sitio».** Escanea la puerta y lo oye. Si algo ha cambiado, se lo dice: «el vaso se ha retirado para lavar».
- **Nunca información falsa.** Si limpieza no encontró el mando, oye «No se ha encontrado el mando»: sabe que no merece la pena buscarlo a tientas y que puede llamar a recepción.
- **Lo que deja el huésped manda.** La referencia es cómo dejó la habitación, no un formulario.
- **Recorrido guiado** sin acompañante, a su ritmo y tantas veces como quiera, con referencias táctiles.
- Funciona **con su lector de pantalla** (VoiceOver o TalkBack) **o con la voz de la app**.

## Privacidad

- **Las fotos no salen del móvil.** La IA las analiza en el propio teléfono y al servidor solo sube «objeto, zona, posición».
- **Sin datos de salud.** No se guarda «medicación para el corazón»: se guarda «la botella, imprescindible».
- **Cada uno ve solo lo suyo.** Limpieza no ve el nombre del huésped ni el motivo.
- **El huésped manda sobre sus datos**: acepta qué se guarda y puede borrarlo todo cuando quiera.

## Accesibilidad: lo que se puede decir (y lo que no)

- **Sí:** «revisado contra WCAG 2.2 AA, con estos pendientes»; «probado con VoiceOver y TalkBack sin mirar la pantalla»; «la app del personal también es accesible, por si quien limpia tiene una discapacidad».
- **No:** «cumple WCAG 2.2 AA» (quedan pendientes en `docs/accesibilidad.md`) ni «probado con usuarios ciegos» (no se ha hecho). La mentora dijo que haberlo probado sin mirar está bien; hay que decirlo así.
- **Lenguaje:** «persona ciega», «persona con baja visión», «persona con discapacidad». No «invidente» (el propio ponente lo aprendió así) ni «discapacitado».

## Para la memoria y para las preguntas, no para el pitch

La mentora pidió no hablar de código en el pitch. Esto es para quien pregunte (calidad de software, universidad) y para el zip:

- Más de 800 pruebas automáticas entre la web y la API, y comprobaciones en cada PR.
- Una auditoría de accesibilidad automática que recorre la app solo con teclado, con más de 800 comprobaciones (axe, tamaño de botones, reflujo a 320 px, foco).
- Desarrollo por specs: cada función tiene sus criterios de aceptación y cómo se comprobaron.

## Preguntas difíciles

| Pregunta | Respuesta corta |
| --- | --- |
| ¿Lo habéis probado con personas ciegas? | No hemos podido. Lo hemos probado con VoiceOver y TalkBack sin mirar la pantalla, y es lo siguiente que haríamos con un hotel |
| ¿No es más trabajo para limpieza? | Una foto por zona al entrar y al salir, y solo en las habitaciones con Mi Sitio. *Dato medido: por añadir* |
| ¿Y si la IA falla? | Siempre hay salida manual: elegir la zona, añadir el objeto o confirmar con «Hecho» |
| ¿Qué pasa con las fotos? | No salen del móvil. Al servidor solo llega qué objeto está en qué zona y en qué posición |
| ¿Por qué QR y no NaviLens? | El QR funciona hoy con cualquier móvil. Las mismas etiquetas pueden ser NaviLens, que Benidorm ya usa |
| ¿Cuánto cuesta? | Un móvil que el personal ya lleva y unas etiquetas impresas |

## Por spec

Lo añade cada spec al cerrarse, si aporta algo que se pueda contar: el argumento en una frase, lo que lo respalda y el momento del vídeo en que se ve.

| Spec | Argumento | Lo respalda | En el vídeo |
| --- | --- | --- | --- |
| 004, 005, 012 | **La app no deja cerrar** si lo imprescindible o una zona de paso no está confirmado. Es el momento que más convence | Pruebas del motor de comparación y del cierre | La botella fuera de su sitio y el aviso de que no se puede cerrar |
| 006 | Las frases para el huésped son naturales y cortas, pensadas para oírlas con un lector de pantalla | Pruebas de los textos | Subtítulos de lo que dice la app |
| 007 | **La IA va en el móvil**: reconoce los objetos sin mandar la foto a ningún sitio | Pruebas y registro de red de la SPEC-007 | La foto de una zona y los objetos que detecta |
| 008 | Etiquetas QR con un punto en relieve: se encuentran al tacto y se leen con cualquier móvil | Lector y hoja de etiquetas comprobados en el móvil | Escanear la puerta |
| 010, 011 | Para el personal, una foto por zona y «Aceptar» | Recorrido con TalkBack de la SPEC-015 | Captura de entrada y de salida |
| 013 | El huésped acepta qué se guarda y puede borrarlo todo | Recorrido con VoiceOver de la SPEC-015 | La pantalla de privacidad |
| 014 | Escanea la puerta y oye qué ha pasado: «Limpieza terminada a las 11:42. Todo en su sitio» | Probado en el móvil | El final del vídeo |
| 015 | Revisado contra WCAG 2.2 AA y probado con VoiceOver y TalkBack sin mirar | `docs/accesibilidad.md` | — |
| 017 | **Encuentra sus cosas sin ver:** escanea la mesilla y oye «Mesilla derecha: mando y botella», o pulsa «Mando» y oye dónde está y a qué hora se comprobó | Pruebas de las frases y del bucle entero en la API; probado en el móvil con VoiceOver y TalkBack | Lucía escanea su mesilla y oye lo que hay encima |
| 018 | **Recorrido guiado sin acompañante**, con referencias táctiles («hasta tocar el pie de la cama») y no en pasos, que no sirven a quien va en silla de ruedas | Probado en el móvil | Lucía entra y la app la lleva hasta su mesilla |
| 021 | **Un tropiezo menos de noche:** con una silla en el camino de la cama al baño no se puede cerrar la habitación, y la app dice qué hay y qué hacer: «Hay una silla en el paso de la cama al baño. Apártala y repite la foto». La foto del paso tampoco sale del móvil | Pruebas de la API y de la pantalla; recorrido en Edge con la API real y el detector real, con el registro de red: solo sube `{ despejado, obstaculos }`. probado en el móvil con una silla real | Se deja una silla en el paso y la app no deja cerrar |
| 025 | **Para el hotel, dar de alta a un huésped es un paso:** recepción elige habitación y fechas y le da un código de seis cifras. Desde el panel ve cuándo se revisó cada habitación y cuántos avisos ha recibido el huésped, pero nunca sus preferencias ni dónde deja sus cosas | Pruebas de la API (otro rol no puede entrar; el resumen no lleva perfil ni texto de avisos) y auditoría de accesibilidad del panel | Marta crea la estancia y el código pasa al móvil de Lucía |
| 022 | **También después de una reparación:** mantenimiento cambia el mando y el huésped oye qué se ha cambiado y dónde está: «Se ha sustituido el mando; está en la mesilla derecha, delante a la izquierda». Y mantenimiento no llega a saber qué son las cosas del huésped: las ve como «no tocar» | Pruebas de la API y de la pantalla; recorrido en Edge con la API real y el registro de red: ninguna respuesta a mantenimiento dice qué es lo personal. **Por comprobar:** oír el cierre con lector de pantalla | Variante del final, tras una reparación |
| 028 | Nunca información falsa: «No se ha encontrado el mando» en vez de «Todo en su sitio» | Pruebas y Chrome de Android | Variante del final |
| 023 | Al salir, el huésped decide si guarda las ubicaciones de sus objetos para volver con ellas. El hotel borra los datos de la estancia | Prueba de ida y vuelta con la API y recorrido con teclado | Al salir copia o escucha el código de vinculación y vuelve al menú. En la siguiente visita vincula su reserva y usa ese código para recuperar sus ubicaciones |
