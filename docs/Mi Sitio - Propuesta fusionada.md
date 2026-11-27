# Mi Sitio — Propuesta fusionada

27 nov 2026 · fabgs

## Resumen

Con Mi Sitio, la habitación se queda como la deja el huésped. Antes y después de limpiar, el personal escanea las etiquetas de cada zona y la cámara reconoce los objetos. La app no deja cerrar la habitación hasta que todo vuelve a su sitio. El huésped puede preparar un perfil desde casa, pero no está obligado: lo que deja en la habitación siempre manda.

Esta propuesta une dos documentos del equipo. De *Mi Sitio* (Saúl) vienen el diseño del servicio, las fases, los niveles de importancia, los riesgos y las etiquetas de zona. De *La habitación que recuerda* vienen la referencia automática con la captura antes de limpiar, la detección de objetos con IA y el stack.

| Persona | Rol | Cómo usa Mi Sitio |
| --- | --- | --- |
| Lucía, 34 años, ciega total | Huésped, 4 noches | iPhone con VoiceOver; todo por voz, gestos y escaneo de etiquetas |
| Andrés, 68 años, baja visión | Huésped, 3 noches | Android con ampliación y alto contraste; necesita objetos al alcance por la noche |
| Marta | Recepción y gestión | Prepara el plano de cada tipo de habitación y asigna estancias |
| Rosa | Limpieza | Móvil de planta; ficha con iconos, fotos de zona y escaneo |
| Javi | Mantenimiento | Sustituye objetos del hotel y avisa de los cambios |

**Siete principios**

1. **El huésped no tiene que hacer nada.** Lo que deja en la habitación es la referencia. El perfil desde casa es opcional.
2. **Check-in sin acompañante.** El recorrido por la habitación lo hace la app, no un empleado ni un familiar.
3. **Aprender antes de llegar, si se quiere.** En estancias de 2 a 7 días no da tiempo a memorizar la habitación; el plano se puede explorar desde casa.
4. **Los riesgos se anuncian.** El escalón de la ducha, una mampara o una mesa baja se dicen en voz alta antes de llegar a ellos.
5. **Lo importante primero.** Cada objeto tiene un nivel: imprescindible, importante o secundario.
6. **Nunca depender de la vista.** Todo se puede hacer con lector de pantalla, voz o tacto.
7. **Simple para el personal.** Iconos, fotos y un toque; como mucho un par de minutos más por habitación.

## Quién decide dónde va cada cosa

Manda lo último que ha dejado el huésped. El perfil desde casa solo sirve para preparar la habitación antes de que llegue; en cuanto el huésped mueve algo, lo que él ha dejado pasa a ser la referencia y el perfil se actualiza solo.

| Momento | Qué vale como referencia |
| --- | --- |
| Antes de llegar, con perfil | El perfil: el hotel prepara la habitación según él |
| Antes de llegar, sin perfil | La distribución por defecto del hotel |
| Durante la estancia | Cómo ha dejado las cosas el huésped, capturado en el escaneo antes de cada limpieza |
| El huésped deja algo distinto a su perfil | Vale lo que ha dejado. El perfil se actualiza y la app se lo dice: "He anotado el neceser a la izquierda del lavabo". Puede deshacerlo con un toque |
| Check-out con consentimiento | La última distribución se guarda como perfil para la próxima estancia |

**Las únicas excepciones** son de seguridad e higiene. Se registran como cambio justificado y siempre se le dicen al huésped, con el sitio exacto:

- **Zona de paso ocupada:** si el huésped deja la maleta en el camino de la cama al baño, se aparta al punto seguro más cercano. "Tu maleta está ahora junto al armario, a la izquierda".
- **Superficie que se limpia:** si hay algo sobre la cama o en el suelo, vuelve al mismo sitio después de limpiar. Si no puede volver (el suelo mojado), va a la superficie estable más cercana.
- **Higiene:** toallas del suelo, basura o vajilla sucia se retiran o se cuelgan.
- **Objeto que ya no está:** si un objeto no aparece en el escaneo antes, se anota "no estaba" (el huésped se lo ha llevado). No es una alarma ni lo busca nadie.

## Flujo completo

El huésped solo tiene que activar el servicio; el perfil y el permiso para guardarlo son opcionales.

```mermaid
flowchart TD
    A[Perfil opcional desde casa] --> B[Llegada: QR y recorrido]
    B --> C[Estancia: deja sus cosas]
    C --> D[Captura de entrada: referencia + perfil]
    D -->|entra el personal| E[Limpieza o mantenimiento]
    E --> F[Captura de salida: se compara]
    F --> G{¿Todo coincide?}
    G -->|no| H[Recolocar o marcar cambio justificado]
    H -->|volver a escanear| F
    G -->|sí| I[Aviso al huésped: «todo en su sitio»]
    I -->|cada día de estancia| C
    I -->|al irse| J[Check-out]
    J --> K{¿Guardar el perfil?}
    K -->|sí| L[Se guarda lo último que dejó]
    L --> M[Nueva estancia en otra habitación]
    K -->|no| N[Se borra todo]
```

El bucle central se repite en cada limpieza o reparación: la captura de entrada fija lo que dejó el huésped (y actualiza su perfil), la de salida se compara y no se cierra hasta que todo coincide o queda justificado.

## Piezas del sistema y cómo se detecta un cambio

Las etiquetas van solo en los muebles (las zonas) y la cámara reconoce los objetos. Así no hay pegatinas en los objetos ni hace falta LiDAR, y funciona en cualquier móvil.

| Pieza | Qué es | Dónde está | Quién la usa |
| --- | --- | --- | --- |
| Código de estancia | 6 cifras y un QR que llegan con la reserva. Vinculan el móvil a la estancia sin crear cuenta y caducan en el check-out | Correo o SMS accesible | Huésped |
| Código de puerta | NaviLens (QR en el prototipo) con marca en relieve, siempre a la misma altura. Sin código de estancia solo da información pública | Marco de la puerta, lado de la manilla | Huésped y personal |
| Etiquetas de zona | Una por punto de referencia: mesillas, lavabo, ducha, escritorio, armario, nevera. Vinilo lavable con un punto en relieve | Sobre muebles fijos | Huésped y personal |
| Etiquetas de paso | Una al inicio de cada zona de paso (pie de la cama, entrada del baño) | Pared, a la altura de las de zona | Personal |
| Detector de objetos | IA que reconoce en la foto de cada zona los objetos de la lista (mando, teléfono, botella, vaso, cepillo, libro…) | En el móvil | Sistema |
| Kit de pegatinas personales (opcional) | Solo para objetos que la IA no distingue, como dos neceseres iguales. El nombre real solo lo conoce el móvil del huésped | Se entrega en recepción | Huésped |
| Plano de la habitación | Cuadrícula con estancias, muebles, zonas de paso y riesgos; casillas de 50 cm por defecto | Panel de gestión, por tipo de habitación | Gestor; el huésped lo explora |
| Perfil Mi Sitio (opcional) | Objetos con su nivel, su ubicación relativa y las zonas que deben quedar despejadas | Del huésped; el hotel tiene copia durante la estancia | Huésped (edita) y personal (consulta) |
| Estado de la habitación | Dónde se vio cada objeto en el último escaneo, quién escaneó y a qué hora | Backend | El sistema calcula los cambios |

### Cómo se detecta un cambio

1. **Se escanea la etiqueta de la zona** (por ejemplo, mesilla derecha). La app ya sabe dónde está la cámara.
2. **Se hace una foto de la zona.** El detector encuentra los objetos y su posición en la imagen.
3. **La posición se traduce a palabras** dividiendo la superficie en tercios respecto a la etiqueta: "mesilla derecha, delante a la izquierda".
4. **Se compara con la referencia:** misma zona y mismo tercio = en su sitio. Si no, la app dice dónde estaba y dónde está.
5. **La foto no sale del móvil.** Al servidor solo sube la lista objeto → zona → posición. La foto de entrada se queda en el móvil del personal como guía visual y se borra al cerrar la habitación.

Las **zonas de paso** se comprueban igual: se escanea la etiqueta de paso, se hace una foto del camino y el detector busca obstáculos (silla, maleta, mochila, bolso). El limpiador confirma con un toque.

Los **objetos que la IA no reconoce** se envían al servidor a un modelo de vocabulario abierto, o el personal los confirma a mano con "Hecho".

### Niveles de importancia

| Nivel | Ejemplos | Qué implica para el personal |
| --- | --- | --- |
| Imprescindible | Medicación, gafas, objetos de noche, zonas de paso | Sale destacado en rojo. La habitación no se puede cerrar sin confirmarlo |
| Importante | Cepillo de dientes, neceser, mando, lámpara, cargador, agua en la nevera | Sale en la checklist. Se puede cerrar indicando un motivo |
| Secundario | Revistas, carta del room service, perchas extra | Solo informativo; no aparece en la checklist |

## Fase 0 · El hotel prepara la habitación

Marta prepara cada tipo de habitación una sola vez y lo copia a todas las de ese tipo. Sirve igual para un hotel de 20 habitaciones que para uno de 700.

1. **Crear el tipo de habitación.** Introduce las medidas (por ejemplo, 4 × 6 m) y la app genera la cuadrícula.
2. **Dibujar estancias y muebles.** Arrastra iconos o parte de una plantilla: doble estándar, individual o adaptada.
3. **Marcar las zonas y pegar sus etiquetas:** escanea la pegatina y toca la zona en el plano. Lo mismo con las etiquetas de paso.
4. **Registrar los riesgos** con su frase de voz: "La ducha tiene un escalón de 12 cm a la entrada", "La puerta del baño abre hacia dentro".
5. **Definir las zonas de paso por defecto:** de la entrada a la cama y de la cama al baño.
6. **Registrar los objetos del hotel** con su sitio por defecto (mando, teléfono, secador, hervidor). No llevan pegatina: el detector los reconoce.
7. **Generar la descripción en audio** desde el plano y revisarla: "Al entrar, el baño queda a tu derecha. La cama está al fondo".
8. **Copiar a las habitaciones del mismo tipo** y marcar las simétricas (en espejo); el perfil relativo se adapta solo.

Resultado: cada habitación tiene plano, zonas etiquetadas, riesgos y descripción. Solo se repite si cambia el mobiliario. Más adelante, un escaneo con LiDAR (RoomPlan) puede proponer el plano automáticamente.

## Fase 1 · Reserva y perfil desde casa (opcional)

Lucía activa el servicio al reservar y, si quiere, prepara su perfil desde casa en unos 10 minutos. Si no lo hace, el servicio funciona igual: la referencia será lo que ella deje en la habitación.

1. **Activa el servicio.** Marca "Quiero Mi Sitio" y recibe su código de estancia. Si ya tiene perfil, lo carga con su código de perfil.
2. **Elige cómo usar la app.** La app detecta el lector de pantalla y ofrece tres modos:
    - **Lista** (recomendado con lector): estancias → zonas → qué hay en cada una.
    - **Plano táctil**: cada casilla es un elemento con su etiqueta; el móvil vibra al cruzar una pared o un mueble.
    - **Voz**: "¿Qué hay a la derecha de la cama?".
    - Andrés elige el plano con alto contraste y texto grande, con una leyenda de colores hablada.
3. **Conoce la habitación** (opcional). Escucha la descripción en audio, la escala ("de la puerta a la cama hay 3 metros") y los riesgos.
4. **Elige sus objetos** (opcional). Parte de una lista sugerida por niveles y añade los suyos. La medicación se nombra en su móvil como ella quiera; al hotel solo llega "objeto personal 1 · imprescindible · noche".
5. **Coloca cada objeto** con una frase relativa ("al alcance desde la cama, por el lado del que me levanto") o en la cuadrícula. Es solo el punto de partida.
6. **Marca las zonas despejadas:** "el camino de la cama al baño, siempre libre".
7. **Indica sus preferencias de servicio:** avisarle antes de limpiar, franja horaria, "no tocar la mesilla".
8. **Da su consentimiento.** La app explica en voz alta qué se guarda, quién lo ve y cuánto tiempo. Elige "solo esta estancia" o "guardar para próximas veces".

**Qué recibe el hotel:** "Estancia del 3 al 7 · Mi Sitio · 6 objetos · 1 imprescindible · 2 zonas despejadas · avisar antes de limpiar". Ningún dato de salud ni de discapacidad. Si hay perfil, Rosa prepara la habitación según él, la escanea y queda marcada como "lista".

## Fase 2 · Llegada y check-in autónomo

El recorrido por la habitación que antes hacía un empleado o un familiar lo hace la app, al ritmo de Lucía y tantas veces como quiera.

1. **Recepción asigna la habitación.** El motor adapta el perfil (si lo hay) a esa habitación. Lucía recibe: "Tu habitación es la 214, segunda planta. Está preparada".
2. **Escanea la puerta.** La app la guía con sonido hasta encuadrar el código: "Habitación 214. Bienvenida. Revisada hoy a las 12:40. Todo en su sitio". Si se equivoca: "Esta es la 216. La tuya es la segunda puerta a tu izquierda".
3. **Recorrido guiado ("Conocer la habitación"),** con Siguiente, Repetir y Atrás:
    - "Entra y da dos pasos. A tu derecha, la puerta del baño; abre hacia dentro".
    - "A la derecha del cabecero, tu mesilla. Busca el punto en relieve y escanea".
    - "Atención: la ducha tiene un escalón de 12 cm a la entrada". El riesgo se dice antes de llegar.
4. **"¿Qué hay aquí?".** Escanear una etiqueta de zona dice su contenido: "Mesilla derecha: mando, teléfono y tu medicación".

Andrés hace el mismo recorrido sobre el plano en alto contraste: al escanear la puerta aparece "estás aquí" y cada zona confirmada se marca. Llegar desde recepción hasta la puerta queda fuera del reto; si el hotel ya tiene NaviLens en los pasillos, se integra.

## Fase 3 · Durante la estancia

Lucía deshace la maleta y coloca sus cosas como quiere, sin tocar la app. El siguiente escaneo del personal registra esa distribución como referencia y actualiza su perfil.

- **No tiene que hacer nada.** Si deja el neceser a la izquierda del lavabo aunque su perfil decía a la derecha, vale la izquierda. Tras el siguiente escaneo, la app le avisa: "He anotado el neceser a la izquierda del lavabo". Puede deshacerlo con un toque.
- **Si quiere, lo fija ella** con "Colocar aquí": escanea la etiqueta del lavabo, dice "neceser" y la app confirma. Útil para objetos que solo existen al llegar, como el pastillero, o para marcar uno como imprescindible.
- **Repaso opcional:** la app recorre las zonas y en cada una Lucía escanea la etiqueta y hace una foto. Al final escucha "6 de 6 en su sitio".
- **Al volver a la habitación:** "Desde que saliste: limpieza a las 11:20. Todo en su sitio". O bien: "Mantenimiento ha cambiado el mando. Está en tu mesilla derecha".
- **"¿Dónde está el mando?"** por voz: responde con la ubicación relativa y la hora de la última confirmación.
- **Comprobación de noche** (Andrés): antes de dormir, repaso rápido de los objetos marcados como "noche".
- **"No tocar":** puede bloquear una zona entera, por ejemplo el escritorio con su ordenador.
- **Botón de ayuda:** si no encuentra algo, avisa a recepción, que ve la habitación y el objeto por su nombre genérico.

## Fase 4 · Limpieza

Rosa limpia como siempre, pero escanea al entrar y al salir. El escaneo de entrada fija cómo lo dejó Lucía, y al salir todo tiene que estar igual. Regla de oro: lo que dejó el huésped manda, no el perfil.

1. **Lista del día.** La 214 aparece con la insignia Mi Sitio y tres iconos: un imprescindible, dos zonas despejadas y "avisar antes". Al pulsar "Voy", Lucía recibe: "Limpieza entrará en unos 10 minutos".
2. **Escanea la puerta** con su usuario de limpieza y se abre la ficha: plano con iconos y las zonas con objetos. No aparece el nombre del huésped ni ningún motivo.
3. **Captura de entrada (~1 min).** En cada zona: escanear la etiqueta y hacer una foto. El detector registra qué hay y dónde. Esto es la **referencia**. Si algo difiere del perfil, se actualiza el perfil, no se "corrige" la habitación.
4. **Limpia con normalidad.** Puede mover lo que necesite.
5. **Captura de salida, zona por zona.** La checklist se marca sola cuando el detector ve cada objeto en su tercio de zona. Lo que no reconoce se confirma con "Hecho".
6. **Diferencias.** "Mando: detectado en el escritorio → llevar a la mesilla derecha, delante a la izquierda", con la miniatura de la zona como estaba. Rosa lo coloca y vuelve a escanear: pasa a verde.
7. **Zonas despejadas.** Escanea la etiqueta de paso y hace una foto; si el detector ve una silla o una maleta, avisa. Es obligatorio confirmarlo.
8. **Cambios justificados con un toque:** Retirado para lavar, Colgado / guardado, Apartado del paso, En reparación, Sustituido. Se indica la nueva zona si la hay.
9. **Cerrar.** "Habitación revisada" solo se activa con lo imprescindible y las zonas despejadas confirmados. Lo importante pendiente se cierra con un motivo.
10. **Aviso al huésped:** "Limpieza terminada a las 11:42. Todo en su sitio" o "Todo en su sitio salvo: la toalla del suelo está colgada en el baño".

**Para el personal:** iconos y fotos en el idioma de cada trabajador, botones grandes que se pulsan con guantes. Unos dos minutos más por habitación, y solo en las que tienen Mi Sitio. La miniatura de referencia se borra al cerrar la habitación.

## Fase 5 · Mantenimiento

Javi usa el mismo escaneo de entrada y salida que limpieza, pero solo ve los objetos del hotel y las zonas despejadas. Los objetos personales le aparecen como "no tocar".

1. **Incidencia:** el mando de la 214 no funciona. Javi escanea la puerta y hace la captura de entrada de las zonas en las que va a trabajar.
2. **"Sustituir objeto":** deja el mando nuevo en el mismo sitio, escanea la zona y lo marca como sustituido. No hace falta pegatina: el detector ve un mando en el mismo tercio de la mesilla.
3. **Si algo no puede volver,** como una lámpara que se lleva a reparar, lo marca "no disponible hasta mañana".
4. **Si mueve un mueble,** la captura de salida detecta si bloquea una zona de paso y no le deja cerrar.
5. **Aviso a Lucía,** por notificación y al escanear la puerta: "Mantenimiento ha cambiado el mando a las 16:05. El nuevo está en tu mesilla derecha" o "Se ha retirado la lámpara de pie para repararla; vuelve mañana. Tu camino al baño está despejado".

## Fase 6 · Check-out y nueva estancia

Al irse, Lucía decide qué pasa con su perfil, y por defecto se borra. Si lo guarda, se guarda la última distribución que dejó en la habitación, no la que puso desde casa.

**Check-out**

1. **¿Te dejas algo?** Un último barrido por zonas detecta objetos que siguen en la habitación: "Tu cargador sigue en la mesilla derecha".
2. **¿Qué hacemos con tu perfil?** Guardarlo en su código de perfil (vale en cualquier hotel), guardarlo solo en este hotel o borrarlo. Si no responde, se borra.
3. **El hotel borra su copia** al hacer el check-out. Solo conserva un registro sin datos personales (habitación, fecha, número de avisos).

**Nueva estancia, otra habitación**

1. Lucía reserva en otro hotel y carga su perfil con su código.
2. El motor traduce cada ubicación relativa a la nueva habitación. "Al alcance desde la cama, por el lado del que me levanto" pasa a ser la mesilla izquierda si la cama está orientada al revés.
3. Solo pregunta lo que no puede resolver: "Este lavabo solo tiene repisa a la izquierda. ¿Dejo ahí el neceser?".
4. Lucía llega sabiendo dónde está todo. Y si al llegar lo cambia, vuelve a valer lo que ella deje.

## Stack tecnológico

Para el hackathon: una sola **PWA** (app web instalable) para huésped y personal. Al no necesitar LiDAR ni AR, una web accesible funciona igual en el iPhone de Lucía y en el Android de Andrés, y se enseña con un enlace.

| Pieza | Hackathon | Producción |
| --- | --- | --- |
| Apps de huésped y personal | PWA con React + Vite; HTML semántico y ARIA para VoiceOver y TalkBack | Apps nativas (Swift y Kotlin) para NaviLens, Siri y avisos más fiables |
| Lectura de etiquetas | QR con la cámara (librería zxing-js, funciona también en Safari) | NaviLens, si ofrecen integración (pregunta abierta) |
| Detección de objetos | YOLO de Ultralytics exportado a ONNX y ejecutado en el navegador con ONNX Runtime Web. Una foto por zona, no vídeo | El mismo modelo en Core ML / TFLite, más rápido |
| Objetos no reconocidos | Detector de vocabulario abierto (YOLO-World o Grounding DINO) en el servidor, o confirmación manual | Igual |
| Voz | Lector de pantalla del sistema + síntesis de voz del navegador; botones grandes si el reconocimiento de voz no está disponible | Voz nativa y Siri / Asistente |
| Avisos al huésped | Notificaciones web (en iPhone requieren añadir la PWA a la pantalla de inicio) y aviso al escanear la puerta | Notificaciones nativas |
| Plano táctil | Cuadrícula HTML: cada casilla es un botón con su etiqueta; vibración donde el navegador lo permita | Igual o nativo con vibración fina |
| Backend | Python + FastAPI: comparación, textos por zonas, adaptación del perfil | Igual |
| Base de datos, login y roles | Supabase (PostgreSQL con seguridad por fila) | Igual, alojado en la UE |
| Panel de gestión | Misma PWA, vista de escritorio para Marta | Integración con el PMS del hotel |

### Qué se procesa dónde

- **En el móvil:** lectura de etiquetas, detección de los objetos comunes, voz. Las fotos no salen del dispositivo.
- **En el servidor:** comparación antes / después, textos, adaptación del perfil a otra habitación y los objetos que el móvil no reconoce (el recorte se borra al procesarlo).
- **Si el móvil del personal es lento,** la detección se hace en el servidor con la misma foto. El móvil del huésped nunca hace trabajo pesado.

## Privacidad y qué ve cada rol

Nunca se guarda el tipo de discapacidad ni ningún dato de salud: es una categoría especial del artículo 9 del RGPD y no hace falta para el servicio. La reserva pide necesidades funcionales ("objeto al alcance por la noche", "paso libre"), no "soy ciego".

| Rol | Ve | No ve |
| --- | --- | --- |
| Huésped | Su perfil completo y los nombres reales de sus objetos (solo en su móvil) | Nada de otros huéspedes |
| Recepción y gestión | Estancia, habitación, número de objetos, estado y avisos | Nombres reales de los objetos personales |
| Limpieza | Plano, iconos, foto de entrada de su turno, imprescindibles y zonas despejadas | Nombre del huésped, motivo, tipo de discapacidad |
| Mantenimiento | Objetos del hotel y zonas despejadas; los personales, como "no tocar" | Lo mismo que limpieza y el detalle de los objetos personales |

| Dato | Cuánto se guarda |
| --- | --- |
| Plano, zonas, riesgos | Permanente (no es dato personal) |
| Fotos de zona | No se guardan; la de entrada se borra al cerrar la habitación |
| Estado de objetos y cambios justificados | Hasta el check-out |
| Perfil | Por defecto se borra en el check-out; solo se guarda con consentimiento explícito, y el huésped puede exportarlo o borrarlo cuando quiera |

**Medidas técnicas:** permisos por rol en la base de datos (no solo en la app), acceso de limpieza solo durante su turno, cifrado en tránsito y en reposo, registro de quién consultó cada habitación. En el prototipo, todos los datos son ficticios.

## Casos límite y riesgos técnicos

El riesgo técnico principal es que la IA no reconozca un objeto en la foto. Siempre hay salida manual: el personal lo confirma con "Hecho" y la habitación se puede cerrar.

| Situación | Qué hace Mi Sitio |
| --- | --- |
| La IA no reconoce un objeto o está tapado | Lo envía al detector del servidor; si tampoco, confirmación manual con "Hecho" |
| Dos objetos iguales (dos vasos) | Se distinguen por zona ("vaso del baño", "vaso de la mesilla"); si comparten zona, pegatina personal opcional |
| El huésped deja algo en la zona de paso | Se aparta al punto seguro más cercano y se le dice dónde exactamente |
| Etiqueta de zona despegada o ilegible | Si no se lee en 3 escaneos seguidos, incidencia para mantenimiento |
| Poca luz en la habitación | La app pide encender la luz antes de la foto; para la demo, llevar una lámpara |
| No encuentra un objeto | Indica dónde se vio por última vez y ofrece el botón de ayuda a recepción |
| Móvil sin batería o sin datos | El perfil queda guardado en la PWA sin conexión; recepción puede imprimir la ficha en braille o letra grande |
| Dos huéspedes con perfiles distintos | Cada uno tiene su lado; si dos objetos piden el mismo sitio, la app pregunta |
| Huésped con perro guía | La zona del cuenco y la cama del perro es una zona despejada que no se toca |
| Trabajador que no habla español | Ficha con iconos y fotos; idioma elegido al iniciar sesión |

## Demo, reparto y evolución futura

La demo enseña el bucle completo con una habitación simulada, 6 objetos que la IA ya reconoce (mando, teléfono, botella, vaso, cepillo de dientes, libro) y etiquetas QR impresas.

| Momento | Qué se enseña | Simplificación |
| --- | --- | --- |
| Reserva | Perfil opcional con 5 objetos, modo lista y plano táctil, consentimiento | Plano ya creado por el gestor |
| Llegada | QR en la puerta, recorrido guiado de 4 pasos, aviso del escalón | Sin orientación por los pasillos |
| Estancia | Lucía mueve el neceser y el mando sin tocar la app | — |
| Limpieza | Captura de entrada; la app anota "neceser a la izquierda" y actualiza el perfil. Se mueven 2 objetos y se deja una silla en el paso: la app los detecta y bloquea el cierre | Una foto por zona |
| Vuelta del huésped | VoiceOver lee "Todo en su sitio salvo: la toalla está colgada"; pregunta "¿dónde está el mando?" | — |
| Mantenimiento | Sustituir el mando y aviso por voz | — |
| Nueva estancia | Habitación en espejo; el perfil guardado (con la distribución real) se adapta y solo pregunta una cosa | — |

### Prioridades

- [ ] **Imprescindible:** backend con zonas, estado y comparación; lectura de QR; detección con YOLO en el navegador; captura de entrada y salida con checklist; aviso por voz al huésped; pantalla de privacidad
- [ ] **Muy recomendable:** perfil desde casa y regla "lo que deja el huésped manda"; zonas de paso con detección de obstáculos; recorrido guiado
- [ ] **Extra:** plano táctil, nueva estancia en habitación en espejo, panel de gestión

### Reparto (equipo de 4)

| Persona | Se encarga de |
| --- | --- |
| 1 | App del personal: capturas, checklist, diferencias, cambios justificados |
| 2 | IA: YOLO a ONNX en el navegador, tercios de zona, detector del servidor |
| 3 | Backend y base de datos: comparación, perfil que se actualiza, roles, consentimiento |
| 4 | App del huésped: lista, voz, recorrido guiado, pruebas con VoiceOver y TalkBack, pitch |

### Se explica pero no se construye

- NaviLens real y lectura de varios códigos a la vez.
- Escaneo con LiDAR (RoomPlan) para proponer el plano automáticamente.
- Guiado con realidad aumentada hasta el objeto y aviso de obstáculos en tiempo real.
- Integración con el sistema de reservas del hotel.
