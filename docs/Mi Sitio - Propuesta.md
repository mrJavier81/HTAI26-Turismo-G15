# Mi Sitio — Propuesta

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

1. **Activa el servicio.** Marca "Quiero Mi Sitio" y recibe su código de estancia. Si ya tiene perfil, puede cargarlo con su código de vinculación después de vincular la reserva y aceptar Privacidad.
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
8. **Da su consentimiento.** La app explica en voz alta qué se guarda, quién lo ve y cuánto tiempo. Acepta o rechaza el uso durante la estancia. En el MVP, decide si conserva el perfil al finalizar.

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

En el MVP, al finalizar se ofrece borrar o guardar las ubicaciones. Si guarda, recibe un código de vinculación en una pantalla propia con opciones para copiarlo y escucharlo. Los dos resultados ofrecen volver al menú principal. Las demás opciones de esta propuesta quedan fuera de la [SPEC-023](../specs/023-checkout-perfil.md).

1. **¿Te dejas algo?** Un último barrido por zonas detecta objetos que siguen en la habitación: "Tu cargador sigue en la mesilla derecha".
2. **¿Qué hacemos con tu perfil?** Guardarlo en su código de vinculación (vale en cualquier hotel), guardarlo solo en este hotel o borrarlo. Si no responde, se borra.
3. **El hotel borra su copia** al hacer el check-out. Solo conserva un registro sin datos personales (habitación, fecha, número de avisos).

**Nueva estancia, otra habitación**

1. Lucía reserva en otro hotel y carga su perfil con su código.
2. El motor traduce cada ubicación relativa a la nueva habitación. "Al alcance desde la cama, por el lado del que me levanto" pasa a ser la mesilla izquierda si la cama está orientada al revés.
3. Solo pregunta lo que no puede resolver: "Este lavabo solo tiene repisa a la izquierda. ¿Dejo ahí el neceser?".
4. Lucía llega sabiendo dónde está todo. Y si al llegar lo cambia, vuelve a valer lo que ella deje.

## Casos de uso

Hay un diagrama general y uno por fase; al final, el catálogo completo con el actor, la fase y la prioridad de cada caso. Los actores son los de la tabla del resumen: huésped (Lucía y Andrés), recepción y gestión (Marta), limpieza (Rosa) y mantenimiento (Javi).

**Cómo leer los diagramas**

- El recuadro es el sistema; lo que queda fuera son los actores.
- Una línea continua une a un actor con los casos de uso en los que participa. El actor que inicia el caso está a la izquierda; el que solo recibe el resultado, a la derecha.
- `«include»`: el caso de origen siempre ejecuta el de destino.
- `«extend»`: el caso de origen solo ocurre a veces, y amplía al de destino.

### 1 · Visión general

```mermaid
flowchart LR
    H["👤 Huésped"]

    subgraph SYS["Mi Sitio"]
        direction TB
        G2(["Activar el servicio y,<br/>si quiere, preparar el perfil<br/>Fase 1"])
        G4(["Entrar y conocer la habitación<br/>sin acompañante · Fase 2"])
        G5(["Consultar y fijar dónde<br/>está cada cosa · Fase 3"])
        G6(["Pedir ayuda"])
        G10(["Hacer el check-out y<br/>decidir sobre el perfil · Fase 6"])
        G11(["Reutilizar el perfil<br/>en otra habitación · Fase 6"])
        G1(["Preparar las habitaciones<br/>del hotel · Fase 0"])
        G3(["Asignar habitación<br/>a la estancia · Fase 2"])
        G7(["Limpiar dejando todo<br/>en su sitio · Fase 4"])
        G8(["Reparar o sustituir<br/>sin descolocar · Fase 5"])
        G9(["Avisar al huésped<br/>de lo ocurrido"])
    end

    M["👤 Recepción y gestión"]
    R["👤 Limpieza"]
    J["👤 Mantenimiento"]

    H --- G2
    H --- G4
    H --- G5
    H --- G6
    H --- G10
    H --- G11
    H --- G9

    G1 --- M
    G3 --- M
    G6 --- M
    G7 --- R
    G8 --- J

    G7 -.->|"«include»"| G9
    G8 -.->|"«include»"| G9

    classDef actor fill:none,stroke:none,font-weight:bold
    class H,M,R,J actor
```

Cada vez que el personal toca la habitación, el caso termina con un aviso al huésped. Ese es el vínculo entre los casos del hotel y los del huésped.

### 2 · El hotel prepara las habitaciones y gestiona las estancias (Fase 0)

```mermaid
flowchart LR
    M["👤 Recepción y gestión"]

    subgraph SYS["Mi Sitio · panel de gestión"]
        direction TB
        CU01(["CU-01 · Preparar tipo<br/>de habitación"])
        CU02(["CU-02 · Vincular etiquetas<br/>de zona y de paso"])
        CU03(["CU-03 · Registrar riesgos<br/>con su frase de voz"])
        CU04(["CU-04 · Definir zonas de paso<br/>por defecto"])
        CU05(["CU-05 · Registrar objetos<br/>del hotel"])
        CU06(["CU-06 · Generar y revisar<br/>la descripción en audio"])
        CU07(["CU-07 · Copiar a habitaciones<br/>del mismo tipo"])
        CU08(["CU-08 · Asignar habitación<br/>a la estancia"])
        CU09(["CU-09 · Consultar estado<br/>y avisos de una estancia"])
        CU10(["CU-10 · Atender petición<br/>de ayuda"])
        CU11(["CU-11 · Imprimir ficha en<br/>braille o letra grande"])
        CU54(["CU-54 · Adaptar el perfil<br/>a la habitación"])
    end

    H["👤 Huésped"]

    M --- CU01
    M --- CU07
    M --- CU08
    M --- CU09
    M --- CU10
    M --- CU11

    CU01 -.->|"«include»"| CU02
    CU01 -.->|"«include»"| CU03
    CU01 -.->|"«include»"| CU04
    CU01 -.->|"«include»"| CU05
    CU01 -.->|"«include»"| CU06
    CU08 -.->|"«include»"| CU54

    CU08 --- H
    CU10 --- H
    CU11 --- H

    classDef actor fill:none,stroke:none,font-weight:bold
    class M,H actor
```

- CU-01 se hace una vez por tipo de habitación. CU-07 lo copia y marca las habitaciones simétricas (en espejo).
- En CU-08 el huésped recibe el número de habitación. Si no hay perfil, CU-54 aplica la distribución por defecto del hotel.
- En CU-09 y CU-10 recepción ve los objetos personales solo por su nombre genérico.
- CU-11 es la salida para un huésped con el móvil sin batería o sin datos.

### 3 · Reserva y perfil desde casa (Fase 1)

```mermaid
flowchart LR
    H["👤 Huésped"]

    subgraph SYS["Mi Sitio · app del huésped"]
        direction TB
        CU12(["CU-12 · Activar Mi Sitio<br/>en la reserva"])
        CU13(["CU-13 · Vincular el móvil con<br/>el código de estancia"])
        CU20(["CU-20 · Cargar un perfil<br/>guardado"])
        CU14(["CU-14 · Elegir modo de uso:<br/>lista, plano táctil o voz"])
        CU15(["CU-15 · Explorar la habitación<br/>desde casa"])
        CU16(["CU-16 · Preparar el perfil:<br/>objetos, nivel y ubicación"])
        CU17(["CU-17 · Marcar zonas<br/>despejadas"])
        CU18(["CU-18 · Indicar preferencias<br/>de servicio"])
        CU19(["CU-19 · Dar el consentimiento"])
        CU21(["CU-21 · Preparar la habitación<br/>según el perfil"])
    end

    R["👤 Limpieza"]

    H --- CU12
    H --- CU14
    H --- CU15
    H --- CU16
    H --- CU18

    CU12 -.->|"«include»"| CU13
    CU20 -.->|"«extend»"| CU12
    CU17 -.->|"«extend»"| CU16
    CU16 -.->|"«include»"| CU19

    CU21 --- R

    classDef actor fill:none,stroke:none,font-weight:bold
    class H,R actor
```

- Solo CU-12 es obligatorio. Sin perfil, la referencia será lo que el huésped deje en la habitación.
- En CU-16 el nombre real de cada objeto personal se queda en el móvil; al hotel llega "objeto personal 1 · imprescindible · noche".
- En CU-19 el huésped elige "solo esta estancia" o "guardar para próximas veces".
- CU-21 solo ocurre si hay perfil: limpieza prepara la habitación, la escanea y queda marcada como "lista".

### 4 · Llegada y estancia (Fases 2 y 3)

```mermaid
flowchart LR
    H["👤 Huésped"]

    subgraph SYS["Mi Sitio · app del huésped"]
        direction TB
        CU22(["CU-22 · Escanear la puerta<br/>y oír el estado"])
        CU23(["CU-23 · Hacer el recorrido<br/>guiado"])
        CU24(["CU-24 · Consultar<br/>«¿Qué hay aquí?»"])
        CU25(["CU-25 · Preguntar<br/>«¿Dónde está…?»"])
        CU26(["CU-26 · Fijar un objeto<br/>con «Colocar aquí»"])
        CU27(["CU-27 · Repasar<br/>la habitación"])
        CU28(["CU-28 · Bloquear una zona<br/>con «No tocar»"])
        CU29(["CU-29 · Deshacer un cambio<br/>anotado en el perfil"])
        CU30(["CU-30 · Pedir ayuda<br/>a recepción"])
        CU31(["CU-31 · Avisar al huésped"])
    end

    M["👤 Recepción y gestión"]

    H --- CU22
    H --- CU23
    H --- CU24
    H --- CU25
    H --- CU26
    H --- CU27
    H --- CU28
    H --- CU31

    CU30 -.->|"«extend»"| CU25
    CU29 -.->|"«extend»"| CU31

    CU30 --- M

    classDef actor fill:none,stroke:none,font-weight:bold
    class H,M actor
```

- El huésped no tiene que usar ninguno de estos casos para que el servicio funcione: coloca sus cosas y el siguiente escaneo del personal lo registra.
- CU-22 guía con sonido hasta el código y avisa si la puerta no es la suya. Al volver a la habitación cuenta lo ocurrido desde que salió.
- CU-23 anuncia cada riesgo antes de llegar a él.
- CU-27 incluye la comprobación de noche: un repaso rápido de los objetos marcados como "noche".
- CU-31 lo inicia el sistema: limpieza va a entrar, limpieza terminada, mantenimiento ha cambiado algo o "he anotado el neceser a la izquierda del lavabo". En este último, el huésped puede deshacerlo (CU-29).
- CU-30 se ofrece cuando el huésped no encuentra un objeto.

### 5 · Limpieza (Fase 4)

```mermaid
flowchart LR
    R["👤 Limpieza"]

    subgraph SYS["Mi Sitio · app del personal"]
        direction TB
        CU32(["CU-32 · Consultar la lista<br/>del día"])
        CU33(["CU-33 · Avisar de la entrada<br/>con «Voy»"])
        CU34(["CU-34 · Abrir la ficha<br/>escaneando la puerta"])
        CU35(["CU-35 · Hacer la captura<br/>de entrada"])
        CU38(["CU-38 · Hacer la captura<br/>de salida"])
        CU44(["CU-44 · Cerrar la habitación"])
        CU36(["CU-36 · Escanear la zona<br/>y detectar los objetos"])
        CU37(["CU-37 · Fijar la referencia<br/>y actualizar el perfil"])
        CU39(["CU-39 · Comparar con<br/>la referencia"])
        CU41(["CU-41 · Comprobar las zonas<br/>despejadas"])
        CU40(["CU-40 · Recolocar y<br/>volver a escanear"])
        CU42(["CU-42 · Marcar un cambio<br/>justificado"])
        CU43(["CU-43 · Confirmar a mano<br/>con «Hecho»"])
        CU45(["CU-45 · Abrir incidencia por<br/>etiqueta ilegible"])
        CU31(["CU-31 · Avisar al huésped"])
    end

    H["👤 Huésped"]

    R --- CU32
    R --- CU33
    R --- CU34
    R --- CU35
    R --- CU38
    R --- CU44

    CU35 -.->|"«include»"| CU36
    CU35 -.->|"«include»"| CU37
    CU38 -.->|"«include»"| CU36
    CU38 -.->|"«include»"| CU39
    CU38 -.->|"«include»"| CU41
    CU40 -.->|"«extend»"| CU38
    CU42 -.->|"«extend»"| CU38
    CU43 -.->|"«extend»"| CU36
    CU45 -.->|"«extend»"| CU36
    CU33 -.->|"«include»"| CU31
    CU44 -.->|"«include»"| CU31

    CU31 --- H

    classDef actor fill:none,stroke:none,font-weight:bold
    class R,H actor
```

- CU-36 es el paso común de las dos capturas: escanear la etiqueta de la zona, hacer una foto y traducir la posición de cada objeto a un tercio de la superficie. La foto no sale del móvil.
- En CU-37, si lo que hay difiere del perfil, se actualiza el perfil; la habitación no se "corrige".
- CU-40 ocurre cuando CU-39 encuentra una diferencia; se repite hasta que la zona pasa a verde.
- CU-42 cubre las excepciones de seguridad e higiene: retirado para lavar, colgado o guardado, apartado del paso, en reparación, sustituido.
- CU-43 ocurre cuando ni el detector del móvil ni el del servidor reconocen un objeto.
- CU-45 ocurre cuando una etiqueta no se lee en 3 escaneos seguidos.
- CU-44 solo se activa con lo imprescindible y las zonas despejadas confirmados. Lo importante que quede pendiente se cierra con un motivo.

### 6 · Mantenimiento (Fase 5)

```mermaid
flowchart LR
    J["👤 Mantenimiento"]

    subgraph SYS["Mi Sitio · app del personal"]
        direction TB
        CU46(["CU-46 · Atender una incidencia"])
        CU47(["CU-47 · Sustituir un objeto<br/>del hotel"])
        CU48(["CU-48 · Marcar un objeto como<br/>no disponible"])
        CU34(["CU-34 · Abrir la ficha<br/>escaneando la puerta"])
        CU35(["CU-35 · Hacer la captura<br/>de entrada"])
        CU38(["CU-38 · Hacer la captura<br/>de salida"])
        CU44(["CU-44 · Cerrar la habitación"])
        CU31(["CU-31 · Avisar al huésped"])
    end

    H["👤 Huésped"]

    J --- CU46

    CU46 -.->|"«include»"| CU34
    CU46 -.->|"«include»"| CU35
    CU46 -.->|"«include»"| CU38
    CU46 -.->|"«include»"| CU44
    CU47 -.->|"«extend»"| CU46
    CU48 -.->|"«extend»"| CU46
    CU44 -.->|"«include»"| CU31

    CU31 --- H

    classDef actor fill:none,stroke:none,font-weight:bold
    class J,H actor
```

- Mantenimiento reutiliza CU-34, CU-35, CU-38 y CU-44 de limpieza, pero solo captura las zonas en las que va a trabajar.
- Solo ve los objetos del hotel y las zonas despejadas; los objetos personales le aparecen como "no tocar".
- En CU-47 no hace falta pegatina: el detector ve el objeto nuevo en el mismo tercio de la zona.
- Si mueve un mueble y bloquea una zona de paso, CU-38 lo detecta y CU-44 no le deja cerrar.

### 7 · Check-out y nueva estancia (Fase 6)

```mermaid
flowchart LR
    H["👤 Huésped"]

    subgraph SYS["Mi Sitio · app del huésped"]
        direction TB
        CU49(["CU-49 · Hacer el check-out"])
        CU50(["CU-50 · Revisar si se deja algo"])
        CU51(["CU-51 · Decidir qué hacer<br/>con el perfil"])
        CU52(["CU-52 · Borrar la copia<br/>del hotel"])
        CU53(["CU-53 · Exportar o borrar<br/>el perfil"])
        CU20(["CU-20 · Cargar un perfil<br/>guardado"])
        CU54(["CU-54 · Adaptar el perfil<br/>a la habitación"])
        CU55(["CU-55 · Resolver una duda<br/>de adaptación"])
    end

    H --- CU49
    H --- CU53
    H --- CU20

    CU49 -.->|"«include»"| CU50
    CU49 -.->|"«include»"| CU51
    CU49 -.->|"«include»"| CU52
    CU20 -.->|"«include»"| CU54
    CU55 -.->|"«extend»"| CU54

    classDef actor fill:none,stroke:none,font-weight:bold
    class H actor
```

- En CU-51 hay tres opciones: guardar en el código de vinculación (vale en cualquier hotel), guardar solo en este hotel o borrar. Si el huésped no responde, se borra.
- Lo que se guarda es la última distribución que dejó en la habitación, no la que preparó desde casa.
- CU-53 está disponible en cualquier momento, no solo en el check-out.
- CU-54 traduce cada ubicación relativa a la nueva habitación, también si es simétrica. CU-55 solo aparece cuando no puede resolverlo: "Este lavabo solo tiene repisa a la izquierda. ¿Dejo ahí el neceser?".

### Catálogo de casos de uso

La prioridad es la del apartado *Prioridades*. Un guion indica que ese caso no tiene prioridad asignada.

| ID | Caso de uso | Actor principal | Fase | Prioridad |
| --- | --- | --- | --- | --- |
| CU-01 | Preparar tipo de habitación | Recepción y gestión | 0 | Extra |
| CU-02 | Vincular etiquetas de zona y de paso | Recepción y gestión | 0 | Extra |
| CU-03 | Registrar riesgos con su frase de voz | Recepción y gestión | 0 | Extra |
| CU-04 | Definir zonas de paso por defecto | Recepción y gestión | 0 | Extra |
| CU-05 | Registrar objetos del hotel | Recepción y gestión | 0 | Extra |
| CU-06 | Generar y revisar la descripción en audio | Recepción y gestión | 0 | Extra |
| CU-07 | Copiar a habitaciones del mismo tipo | Recepción y gestión | 0 | Extra |
| CU-08 | Asignar habitación a la estancia | Recepción y gestión | 2 | — |
| CU-09 | Consultar estado y avisos de una estancia | Recepción y gestión | 3 | Extra |
| CU-10 | Atender petición de ayuda | Recepción y gestión | 3 | — |
| CU-11 | Imprimir ficha en braille o letra grande | Recepción y gestión | 3 | — |
| CU-12 | Activar Mi Sitio en la reserva | Huésped | 1 | — |
| CU-13 | Vincular el móvil con el código de estancia | Huésped | 1 | — |
| CU-14 | Elegir modo de uso: lista, plano táctil o voz | Huésped | 1 | Extra (plano táctil) |
| CU-15 | Explorar la habitación desde casa | Huésped | 1 | — |
| CU-16 | Preparar el perfil: objetos, nivel y ubicación | Huésped | 1 | Muy recomendable |
| CU-17 | Marcar zonas despejadas | Huésped | 1 | Muy recomendable |
| CU-18 | Indicar preferencias de servicio | Huésped | 1 | — |
| CU-19 | Dar el consentimiento | Huésped | 1 | Imprescindible |
| CU-20 | Cargar un perfil guardado | Huésped | 1 y 6 | Extra |
| CU-21 | Preparar la habitación según el perfil | Limpieza | 1 | — |
| CU-22 | Escanear la puerta y oír el estado | Huésped | 2 y 3 | Imprescindible |
| CU-23 | Hacer el recorrido guiado | Huésped | 2 | Muy recomendable |
| CU-24 | Consultar «¿Qué hay aquí?» | Huésped | 2 y 3 | — |
| CU-25 | Preguntar «¿Dónde está…?» | Huésped | 3 | — |
| CU-26 | Fijar un objeto con «Colocar aquí» | Huésped | 3 | — |
| CU-27 | Repasar la habitación | Huésped | 3 | — |
| CU-28 | Bloquear una zona con «No tocar» | Huésped | 3 | — |
| CU-29 | Deshacer un cambio anotado en el perfil | Huésped | 3 | — |
| CU-30 | Pedir ayuda a recepción | Huésped | 3 | — |
| CU-31 | Avisar al huésped | Sistema | 3, 4 y 5 | Imprescindible |
| CU-32 | Consultar la lista del día | Limpieza | 4 | — |
| CU-33 | Avisar de la entrada con «Voy» | Limpieza | 4 | — |
| CU-34 | Abrir la ficha escaneando la puerta | Limpieza, Mantenimiento | 4 y 5 | Imprescindible |
| CU-35 | Hacer la captura de entrada | Limpieza, Mantenimiento | 4 y 5 | Imprescindible |
| CU-36 | Escanear la zona y detectar los objetos | Limpieza, Mantenimiento | 4 y 5 | Imprescindible |
| CU-37 | Fijar la referencia y actualizar el perfil | Sistema | 4 y 5 | Imprescindible (referencia), muy recomendable (perfil) |
| CU-38 | Hacer la captura de salida | Limpieza, Mantenimiento | 4 y 5 | Imprescindible |
| CU-39 | Comparar con la referencia | Sistema | 4 y 5 | Imprescindible |
| CU-40 | Recolocar y volver a escanear | Limpieza, Mantenimiento | 4 y 5 | Imprescindible |
| CU-41 | Comprobar las zonas despejadas | Limpieza, Mantenimiento | 4 y 5 | Muy recomendable |
| CU-42 | Marcar un cambio justificado | Limpieza, Mantenimiento | 4 y 5 | — |
| CU-43 | Confirmar a mano con «Hecho» | Limpieza, Mantenimiento | 4 y 5 | Imprescindible |
| CU-44 | Cerrar la habitación | Limpieza, Mantenimiento | 4 y 5 | Imprescindible |
| CU-45 | Abrir incidencia por etiqueta ilegible | Limpieza, Mantenimiento | 4 y 5 | — |
| CU-46 | Atender una incidencia | Mantenimiento | 5 | — |
| CU-47 | Sustituir un objeto del hotel | Mantenimiento | 5 | — |
| CU-48 | Marcar un objeto como no disponible | Mantenimiento | 5 | — |
| CU-49 | Hacer el check-out | Huésped | 6 | — |
| CU-50 | Revisar si se deja algo | Huésped | 6 | — |
| CU-51 | Decidir qué hacer con el perfil | Huésped | 6 | — |
| CU-52 | Borrar la copia del hotel | Sistema | 6 | — |
| CU-53 | Exportar o borrar el perfil | Huésped | Cualquiera | — |
| CU-54 | Adaptar el perfil a la habitación | Sistema | 2 y 6 | Extra |
| CU-55 | Resolver una duda de adaptación | Huésped | 6 | Extra |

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
