# Mi Sitio — Flujo completo de uso

Nov 26, 2026 · @Saúl · Equipo Los Maldeanos · Reto «La habitación que recuerda»

## Resumen

Con Mi Sitio, una huésped ciega entra sola en su habitación: el plano se lo ha aprendido antes de llegar y la app le avisa si algo se ha movido. El personal de limpieza trabaja con una ficha que le dice qué devolver a su sitio, y no puede cerrar la habitación sin confirmar lo imprescindible.

| Persona | Rol | Cómo usa Mi Sitio |
| --- | --- | --- |
| Lucía, 34 años, ciega total | Huésped, 4 noches | iPhone con VoiceOver; todo por voz, gestos y escaneo de etiquetas |
| Andrés, 68 años, baja visión | Huésped, 3 noches | Android con ampliación y alto contraste; necesita objetos al alcance por la noche |
| Marta | Recepción y gestión | Prepara el plano de cada tipo de habitación y asigna estancias |
| Rosa | Limpieza | Móvil de planta o tablet del carro; ficha visual con iconos y fotos |
| Javi | Mantenimiento | Sustituye objetos del hotel y avisa de los cambios |

**Seis principios, sacados del testimonio y de las bases**

1. **Check-in sin acompañante.** El recorrido por la habitación lo hace la app, no un empleado ni un familiar.
2. **Aprender antes de llegar.** En estancias de 2 a 7 días no da tiempo a memorizar la habitación. El plano se aprende desde casa y en la habitación solo se confirma.
3. **Los riesgos se anuncian.** El escalón de la ducha, una mampara o una mesa baja se registran y se dicen en voz alta antes de llegar a ellos.
4. **Lo importante primero.** Cada objeto tiene un nivel: imprescindible, importante o secundario.
5. **Nunca depender de la vista.** Todo se puede hacer con lector de pantalla, voz o tacto; los colores y el plano son un apoyo, no el único camino.
6. **Simple para el personal.** Iconos, fotos y un toque. Mi Sitio añade como mucho un par de minutos por habitación.

&#91;embedded content: recorrido completo · huésped y hotel, 8 pasos\]

La huésped solo depende de la app: cada vez que el hotel toca la habitación, lo siguiente que ocurre es un aviso para ella.

## Piezas del sistema

El sistema funciona con ocho piezas: dos códigos que identifican la estancia y la habitación, tres tipos de etiqueta, un plano, el perfil del huésped y el estado real de la habitación. Un **cambio** es cualquier diferencia entre el perfil (dónde debería estar cada cosa) y el estado (dónde se ha visto por última vez).

| Pieza | Qué es | Dónde está | Quién la usa |
| --- | --- | --- | --- |
| Código de estancia | 6 cifras y un QR que llegan con la confirmación de la reserva. Vinculan el móvil a la estancia sin necesidad de crear una cuenta y caducan al hacer el check-out | Correo o SMS accesible | Huésped |
| Código de puerta | Etiqueta NaviLens (QR en el prototipo) con una marca en relieve, siempre a la misma altura. Sin un código de estancia válido solo da información pública: número de habitación, planta y salida de emergencia | Marco de la puerta, lado de la manilla | Huésped y personal |
| Etiquetas de zona | Una por cada punto de referencia: mesilla izquierda y derecha, lavabo, ducha, nevera, escritorio, armario. Vinilo laminado lavable con un punto en relieve al lado | Sobre muebles fijos | Huésped y personal |
| Etiquetas de objeto | Pegatina pequeña en los objetos del hotel: mando, teléfono, secador, hervidor, lámpara portátil | Sobre el propio objeto | Sobre todo, el personal |
| Kit de pegatinas personales (opcional) | Pegatinas genéricas, «objeto personal 1, 2, 3», para el neceser o el pastillero. El nombre real solo lo conoce el móvil del huésped | Se entrega en recepción | Huésped |
| Plano de la habitación | Cuadrícula con estancias (entrada, dormitorio, baño, balcón), muebles, zonas de paso y riesgos. Por defecto cada casilla mide 50 cm, ajustable | Panel de gestión, por tipo de habitación | Gestor; el huésped lo explora |
| Perfil Mi Sitio | Lista de objetos con su nivel, su ubicación relativa y las zonas que deben quedar despejadas | Es del huésped; el hotel tiene una copia mientras dura la estancia | Huésped (edita) y personal (consulta) |
| Estado de la habitación | Dónde se vio cada objeto en el último escaneo, quién lo escaneó y a qué hora | Backend | El sistema calcula los cambios |

**Cómo se detecta un cambio.** Un objeto está en su sitio cuando su etiqueta se lee junto a la etiqueta de su zona. NaviLens lee varios códigos a la vez y a distancia, así que un barrido lento con la cámara registra qué objetos hay en cada zona. En el prototipo, con QR, se escanea primero la zona y después los objetos que hay en ella. Los objetos personales sin pegatina se confirman a mano con un toque.

**Niveles de importancia** (la idea de Saulet):

| Nivel | Ejemplos | Qué implica para el personal |
| --- | --- | --- |
| Imprescindible | Medicación, gafas, objetos que se necesitan por la noche, zonas de paso | Sale destacado en rojo. La habitación no se puede cerrar sin confirmarlo |
| Importante | Cepillo de dientes, neceser, mando, lámpara, cargador, agua sin gas en la nevera | Sale en la checklist. Se puede cerrar indicando un motivo, por ejemplo «el huésped se lo ha llevado» |
| Secundario | Revistas, carta del room service, perchas extra | Solo informativo; no aparece en la checklist |

## Fase 0 · El hotel prepara la habitación

Marta prepara cada tipo de habitación una sola vez y después lo copia a todas las habitaciones de ese tipo. Así sirve igual para un hotel de 20 habitaciones que para uno de 500.

1. **Crear el tipo de habitación.** Introduce las medidas (por ejemplo, 4 × 6 m) y la app genera la cuadrícula.
2. **Dibujar estancias y muebles.** Arrastra iconos sobre la cuadrícula o parte de una plantilla: doble estándar, individual o adaptada.
   - Más adelante: escanear la habitación con un móvil con LiDAR para que proponga el plano, que después se corrige a mano (la idea de Saulet). En el prototipo, solo colocación manual.
3. **Marcar los puntos de referencia** (las zonas) y vincular cada uno a su etiqueta física: escanea la pegatina y toca la zona en el plano.
4. **Registrar los riesgos**, cada uno con su frase de voz. Por ejemplo: «La ducha tiene un escalón de 12 cm a la entrada», «La puerta del baño abre hacia dentro», «Mesa baja de cristal a la izquierda del sofá».
5. **Definir las zonas de paso por defecto:** de la entrada a la cama y de la cama al baño.
6. **Registrar los objetos del hotel** con su sitio por defecto y pegarles su etiqueta.
7. **Generar la descripción en audio** de la habitación a partir del plano y revisarla. Por ejemplo: «Al entrar, el baño queda a tu derecha. La cama está al fondo, con el cabecero contra la pared izquierda».
8. **Copiar a las habitaciones del mismo tipo** y marcar cuáles son simétricas. Las habitaciones en espejo son habituales en los hoteles, y el perfil relativo se adapta a ellas solo.

Resultado: cada habitación tiene su plano, sus zonas etiquetadas, sus riesgos y su descripción. Se hace una vez y solo se repite si cambia el mobiliario.

## Fase 1 · Reserva y perfil, desde casa

Lucía configura su habitación antes de viajar y llega conociendo el plano. Le lleva unos 10 minutos la primera vez; en las siguientes reservas carga su perfil y solo confirma.

1. **Activa el servicio.** Al reservar marca «Quiero Mi Sitio». Es voluntario. Recibe por correo o SMS un enlace y su código de estancia. Si ya tiene perfil, introduce su código de perfil o inicia sesión.
2. **Elige cómo quiere usar la app.** La app detecta el lector de pantalla y ofrece tres modos:
   - **Lista** (el recomendado con lector): estancias → zonas → qué hay en cada una. Es el camino más rápido con VoiceOver o TalkBack.
   - **Plano táctil**: la cuadrícula. Cada casilla es un elemento con su propia etiqueta, así que al deslizar el dedo el lector la anuncia: «Dormitorio. Cama, lado derecho». El móvil vibra al cruzar una pared o un mueble.
   - **Voz**: «¿Qué hay a la derecha de la cama?».
   - Andrés elige el plano con alto contraste y texto grande. Una leyenda de colores hablada explica qué es cada color: azul, baño; amarillo, muebles; rojo, riesgos.
3. **Conoce la habitación.** Escucha la descripción en audio del tipo de habitación y la escala: «Cada casilla mide medio metro. De la puerta a la cama hay 6 casillas, 3 metros». Los riesgos se anuncian aparte: «En el baño, la ducha tiene un escalón de 12 cm».
4. **Elige sus objetos.** Parte de una lista sugerida, ordenada por niveles: mando, teléfono, cargador, neceser, cepillo de dientes, gafas y agua sin gas en la nevera. Puede añadir los suyos. La medicación se nombra en el móvil como ella quiera; al hotel solo llega «objeto personal 1 · imprescindible · noche».
5. **Coloca cada objeto,** de una de dos formas:
   - **Relativa** (la que se guarda): «al alcance desde la cama, por el lado del que me levanto» (en su caso, el derecho) o «a la derecha del lavabo». La app traduce la frase a una zona del plano y se la lee para que la confirme.
   - **En la cuadrícula**: elige la casilla y la app la convierte en la referencia relativa más cercana.
6. **Marca las zonas despejadas:** «el camino de la cama al baño, siempre libre», «no mover la silla del escritorio».
7. **Indica sus preferencias de servicio:** avisarle antes de entrar a limpiar, franja horaria preferida, no tocar la mesilla.
8. **Da su consentimiento.** La app explica en voz alta qué se guarda, quién lo ve y durante cuánto tiempo. Ella elige entre «solo esta estancia» o «guardar para próximas veces». Escucha un resumen y confirma.

**Qué recibe el hotel:** «Estancia del 3 al 7 · Mi Sitio · 6 objetos · 1 imprescindible · 2 zonas despejadas · avisar antes de limpiar». Ni el nombre real de los objetos personales ni ningún dato de salud o de discapacidad. En cuanto se asigna la habitación, Rosa la prepara según el perfil (los objetos del hotel y el agua en la nevera), la escanea y queda marcada como «lista».

## Fase 2 · Llegada y check-in autónomo

El recorrido por la habitación que antes hacía un empleado o un familiar lo hace ahora la app, al ritmo de Lucía y tantas veces como quiera.

1. **Recepción asigna la habitación.** Check-in normal u online. Al asignar la 214 a la estancia, el motor adapta el perfil a esa habitación concreta. Lucía recibe un aviso: «Tu habitación es la 214, segunda planta. Está preparada según tu perfil».
   - Llegar desde recepción hasta la puerta queda fuera del alcance del reto. Si el hotel ya tiene señalética NaviLens en los pasillos, se integra.
2. **Escanea la puerta.** La app la guía con sonido hasta encuadrar el código. Como el código de estancia ya está en su móvil, escucha: «Habitación 214. Bienvenida, Lucía. Revisada hoy a las 12:40. Todo en su sitio».
   - Si se equivoca de puerta: «Esta es la 216. La tuya es la segunda puerta a tu izquierda».
3. **Recorrido guiado («Conocer la habitación»).** Instrucciones paso a paso desde la puerta, con los botones Siguiente, Repetir y Atrás:
   - «Entra y da dos pasos. A tu derecha, la puerta del baño; abre hacia dentro».
   - «Sigue recto unos 3 metros. Llegas a los pies de la cama».
   - «A la derecha del cabecero, tu mesilla. Busca el punto en relieve y escanea». Al escanear la etiqueta, la zona queda confirmada.
   - Antes de entrar al baño: «Atención: la ducha tiene un escalón de 12 cm a la entrada». El riesgo se dice antes de llegar a él, no después.
4. **«¿Qué hay aquí?».** A partir de ese momento, escanear cualquier etiqueta de zona dice su contenido: «Mesilla derecha: mando, teléfono y tu medicación. Todo en su sitio». El nombre real del objeto lo pone el móvil de Lucía; el sistema solo maneja «objeto personal 1».

Andrés hace el mismo recorrido, pero sobre el plano en alto contraste: al escanear la puerta aparece «estás aquí», y cada zona confirmada se marca en el plano.

## Fase 3 · Edición inicial y escaneo de la habitación

Al deshacer la maleta, Lucía ajusta el perfil con la habitación delante y hace un repaso que fija el estado de referencia: la habitación tal como ella quiere encontrarla.

**Editar en el sitio («Colocar aquí»)**

1. Escanea una etiqueta de zona, por ejemplo la del lavabo.
2. Dice o elige el objeto («neceser») o escanea su pegatina.
3. La app confirma: «Neceser, a la izquierda del lavabo. Antes estaba a la derecha. ¿Guardar?». Al guardar se actualizan a la vez el perfil y el estado.
4. También puede editar por voz («mueve el neceser a la izquierda del lavabo») o desde el modo lista.

**Registrar objetos que solo existen al llegar.** Lucía deja el pastillero en la mesilla, le pega la pegatina «objeto personal 1» del kit (opcional), escanea la mesilla y después la pegatina. Marca el objeto como imprescindible y de noche.

**Repasar la habitación (el escaneo de verificación)**

1. La app recorre las zonas en orden y guía hasta cada una: «Siguiente: mesilla derecha».
2. En cada zona, Lucía escanea la etiqueta y oye lo que debería haber. Después hace un barrido lento con la cámara: las pegatinas detectadas se marcan como presentes.
3. Si algo no cuadra, la app lo dice: «Falta el mando. Se vio por última vez en el escritorio, hoy a las 12:40».
4. Al terminar, escucha un resumen («6 de 6 en su sitio») y lo guarda como estado de referencia.

La ficha del personal se actualiza al momento, con una marca de «nuevo» en lo que ha cambiado. Andrés hace lo mismo tocando las zonas en el plano: cada zona se amplía con iconos grandes y el nombre del objeto.

## Fase 4 · Durante la estancia

Cada vez que Lucía vuelve a la habitación, el escaneo de la puerta le cuenta qué ha pasado en su ausencia. Así nunca tiene que buscar a ciegas.

- **Al volver:** «Desde que saliste: limpieza a las 11:20. Todo en su sitio». O bien: «Mantenimiento ha cambiado el mando. Está en tu mesilla derecha».
- **«¿Dónde está el mando?»**, por voz: la app responde con la ubicación relativa y la hora de la última confirmación. Es un extra para el prototipo, solo si sobra tiempo.
- **Comprobación de noche** (Andrés): antes de dormir, un repaso rápido de los objetos marcados como «noche», solo en la mesilla.
- **Cambiar preferencias en cualquier momento:** el cambio llega al instante a la ficha del personal, marcado como nuevo.
- **«No tocar»:** puede bloquear una zona entera durante la estancia, por ejemplo el escritorio con su ordenador.
- **Botón de ayuda:** si no encuentra algo, avisa a recepción, que ve en qué habitación y qué objeto (por su nombre genérico) se ha perdido.

## Fase 5 · Limpieza

Rosa limpia como siempre. La diferencia es que escanea la habitación al entrar y al salir, y la app le dice exactamente qué ha cambiado y dónde va cada cosa, con el mismo lenguaje de zonas que usa Lucía. Regla de oro: al terminar, todo vuelve al sitio acordado en el perfil.

1. **Lista del día.** La 214 aparece con la insignia Mi Sitio y tres iconos: un imprescindible, dos zonas despejadas y «avisar antes». Al pulsar «Voy», Lucía recibe el aviso: «Limpieza entrará en unos 10 minutos».
2. **Escanea la puerta** con su usuario de limpieza y se abre la ficha de la 214: el plano con iconos y una foto de referencia por zona. No aparece el nombre del huésped ni ningún motivo. El pastillero sale como un icono genérico con la indicación «devolver aquí». Su foto solo se muestra si Lucía lo ha autorizado.
3. **Escaneo de entrada.** Un barrido rápido de cada zona registra cómo estaba todo antes de tocar nada. Si falta algo, queda constancia de que ya faltaba.
4. **Limpia con normalidad.** Puede mover lo que necesite, como levantar el neceser para limpiar el lavabo.
5. **Escaneo de salida, zona por zona.** La checklist se marca sola cuando se detectan las pegatinas. Lo que no lleva pegatina se confirma con «Hecho» y, si se quiere, una foto.
6. **Diferencias.** La app compara lo escaneado con el perfil y muestra lo que no cuadra: «Mando: detectado en el escritorio → llevar a la mesilla derecha». Rosa lo coloca y vuelve a escanear: pasa a verde.
7. **Zonas despejadas.** «Camino de la cama al baño: ¿libre?». Es obligatorio confirmarlo, en rojo hasta que se hace.
8. **Cerrar.** «Habitación revisada» solo se activa con todo lo imprescindible y todas las zonas despejadas confirmados. Lo importante pendiente se puede cerrar con un motivo: «no estaba en la habitación» o «el huésped lo tiene en uso».
9. **Aviso al huésped:** «Limpieza terminada a las 11:42. Todo en su sitio». Si algo quedó pendiente, se le dice cuál y por qué.

**Si Lucía movió algo sin actualizar la app:** vuelve a su sitio acordado y la app se lo cuenta: «El cargador estaba en el escritorio; se ha dejado en tu mesilla derecha». Si prefiere el escritorio, lo cambia con un toque.

**Para el personal:** la ficha funciona primero con iconos y fotos, en el idioma de cada trabajador, y con botones grandes que se pueden pulsar con guantes. Añade unos dos minutos por habitación, y solo en las que tienen Mi Sitio.

## Fase 6 · Mantenimiento

Javi solo ve lo que necesita: los objetos del hotel y las zonas despejadas. Los objetos personales le aparecen como «no tocar». Cualquier cambio que haga le llega a Lucía por voz.

1. **Incidencia:** el mando de la 214 no funciona. Javi abre la ficha escaneando la puerta.
2. **«Sustituir objeto»:** escanea la pegatina del mando viejo y después la del nuevo, y quedan vinculados. Deja el nuevo en la mesilla derecha y escanea la zona.
3. **Si algo no puede volver**, por ejemplo una lámpara que se lleva a reparar, lo marca como «no disponible hasta mañana».
4. **Si mueve un mueble**, la app le avisa si bloquea una zona despejada antes de que pueda cerrar.
5. **Aviso a Lucía,** por notificación y la próxima vez que escanee la puerta: «Mantenimiento ha cambiado el mando a las 16:05. El nuevo está en tu mesilla derecha». O bien: «Se ha retirado la lámpara de pie para repararla; vuelve mañana. Tu camino al baño está despejado».

## Fase 7 · Check-out y nueva estancia

Al irse, Lucía decide qué pasa con su perfil, y por defecto se borra. Si lo guarda, en su próxima estancia llega con la habitación ya «aprendida», aunque sea distinta.

**Check-out**

1. **¿Te dejas algo?** Un último barrido detecta las pegatinas personales que siguen en la habitación: «Tu objeto personal 1 sigue en la mesilla derecha».
2. **¿Qué hacemos con tu perfil?** Tres opciones: guardarlo en su código de perfil o en su cuenta (le sirve en cualquier hotel del destino), guardarlo solo en este hotel o borrarlo. Si no responde, se borra.
3. **El hotel borra su copia** al hacer el check-out. Solo conserva un registro sin datos personales (habitación, fecha, número de avisos), útil para mejorar el servicio.

**Nueva estancia, otra habitación**

1. Lucía reserva en otro hotel de Benidorm y carga su perfil con su código.
2. El motor traduce cada ubicación relativa a la nueva habitación. «Al alcance desde la cama, por el lado del que me levanto» se convierte en la mesilla izquierda, porque en esta habitación la cama está orientada al revés.
3. Solo pregunta lo que no puede resolver solo: «Este lavabo solo tiene repisa a la izquierda. ¿Dejo ahí el neceser?».
4. Lucía repasa el nuevo plano desde casa y llega sabiendo dónde está todo. Su método personal viaja con ella, y eso resuelve el problema de las estancias cortas.

## Casos límite, privacidad y demo

**Casos límite**

| Situación | Qué hace Mi Sitio |
| --- | --- |
| Etiqueta despegada o ilegible | Si una zona no se lee en 3 escaneos seguidos, se crea una incidencia para mantenimiento |
| No encuentra un objeto | Indica dónde se vio por última vez y ofrece el botón de ayuda a recepción |
| Móvil sin batería o sin datos | El perfil queda guardado en la PWA para usarlo sin conexión. Recepción puede imprimir la ficha en braille o en letra grande |
| Dos huéspedes con perfiles distintos | Cada uno tiene su lado (mesilla, lado del lavabo). Si dos objetos piden el mismo sitio, la app pregunta |
| Huésped con perro guía | La zona del cuenco y la cama del perro se registra como zona despejada que no se toca |
| Trabajador que no habla español | La ficha funciona con iconos y fotos y el idioma se elige al iniciar sesión |

**Qué ve cada rol**

| Rol | Ve | No ve |
| --- | --- | --- |
| Huésped | Su perfil completo y los nombres reales de sus objetos (solo en su móvil) | Nada de otros huéspedes |
| Recepción y gestión | Estancia, habitación, número de objetos, estado y avisos | Nombres reales de los objetos personales |
| Limpieza | Plano, iconos, fotos de zona, imprescindibles y zonas despejadas | Nombre del huésped, motivo, tipo de discapacidad |
| Mantenimiento | Objetos del hotel y zonas despejadas; los personales, como «no tocar» | Lo mismo que limpieza, y además el detalle de los objetos personales |

Nunca se guarda el tipo de discapacidad ni ningún dato de salud. Se pide consentimiento explícito, el perfil se borra al hacer el check-out salvo que el huésped decida guardarlo, y puede exportarlo o eliminarlo en cualquier momento (RGPD). En el prototipo, todos los datos son ficticios.

**Qué entra en la demo**

| Momento | Qué se enseña | Simplificación |
| --- | --- | --- |
| Reserva | Perfil con 5 objetos, modo lista y plano táctil, consentimiento | Plano ya creado por el gestor |
| Llegada | QR en la puerta, recorrido guiado de 4 pasos, aviso del escalón | Sin orientación por los pasillos |
| Edición y repaso | «Colocar aquí» y repaso de 5 zonas con resumen | QR, una etiqueta cada vez, sin barrido de varios códigos |
| Limpieza | Se mueven 2 objetos, aparecen las diferencias y se bloquea el cierre por la zona despejada | Fotos de referencia preparadas de antemano |
| Mantenimiento | Sustituir el mando y aviso por voz | — |
| Nueva estancia | Habitación en espejo; el perfil se adapta y solo pregunta una cosa | — |

Se explican pero no se construyen: el escaneo con LiDAR, NaviLens real y el barrido que lee varios códigos a la vez.

## Diagrama de casos de uso

&#91;embedded content: casos de uso · 4 actores, 22 casos\]

Cerrar la habitación y sustituir un objeto incluyen siempre un aviso al huésped: es el vínculo entre los dos lados. Seguir el recorrido guiado es una extensión opcional del check-in, y cerrar la habitación no es posible sin confirmar lo imprescindible.
