# Mi Sitio · Memoria

**La habitación que recuerda dónde dejaste tus cosas.** Reto de Turismo del I Hackathon de Tecnologías Accesibles e Inclusivas · Grupo 15 · 30 de noviembre de 2026

> **Pruébalo sin instalar nada:** [misitio-web.onrender.com](https://misitio-web.onrender.com/) en el móvil. Elige «Huésped» (código de estancia `214001`) o «Limpieza» (habitación 214). Si lleva rato sin usarse, tarda alrededor de un minuto en despertar.

---

## 0 · Mi Sitio en una página

> Limpieza hace una foto por zona al entrar y otra al salir. La app ve qué se ha movido y **no deja cerrar la habitación** hasta que lo imprescindible y los caminos están en su sitio. Después, el huésped escanea la puerta y oye «Todo en su sitio».

<table>
<tr>
<td align="center" width="33%"><img src="memoria/1-captura-entrada.png" width="220" alt="Pantalla «Captura de entrada» de la habitación 214. La app ha visto en la foto de la mesilla derecha «Mando: detrás a la izquierda». Botones grandes: Aceptar, Añadir objeto, Hacer foto y Cambiar de zona. Debajo, las cuatro zonas pendientes."></td>
<td align="center" width="33%"><img src="memoria/2-no-deja-cerrar.png" width="220" alt="Pantalla «Confirmaciones y cierre». La botella, imprescindible, está en su sitio. El mando aparece como movido: «está en el escritorio, va en la mesilla derecha, delante a la izquierda», con los botones Hecho y Cambio justificado. Al final, el aviso «Todavía no se puede cerrar la habitación: falta confirmar las zonas de paso»."></td>
<td align="center" width="33%"><img src="memoria/3-huesped-oye.png" width="220" alt="Pantalla «Tu habitación» del huésped. Avisos: «Limpieza terminada a las 11:42. Todo en su sitio» y «He anotado el cepillo de dientes a la izquierda del lavabo», con un botón Deshacer. Botones Escuchar, Abrir lector QR, Tus objetos, Recorrido guiado, Tu perfil y Privacidad."></td>
</tr>
<tr>
<td align="center"><b>1.</b> Limpieza hace una foto por zona. Lo que dejó el huésped es la referencia</td>
<td align="center"><b>2.</b> Al salir, la app compara y no deja cerrar si falta algo</td>
<td align="center"><b>3.</b> El huésped lo oye con su lector de pantalla o con la voz de la app</td>
</tr>
</table>

| Para el huésped | Para el hotel | Para el destino |
| --- | --- | --- |
| Encuentra sus cosas **sin ver y sin preguntar** | **Un móvil y unas etiquetas** impresas. Sin obras ni integraciones | Se lleva a cualquier hotel: **QR hoy, NaviLens mañana** |

---

## 1 · El problema

> Una persona ciega o con baja visión organiza la habitación para encontrar sus cosas sin ayuda. Basta una limpieza bienintencionada para que el mando, las gafas o la medicación ya no estén donde los dejó.

- **Lucía, 34 años, ciega.** Cuatro noches de hotel. Vuelve de cenar y su medicación no está en la mesilla: le toca buscarla a tientas o llamar a recepción.
- **Andrés, 68 años, baja visión.** Necesita el agua y el teléfono al alcance por la noche, y el camino al baño libre.
- **El personal no tiene cómo saberlo.** Limpia bien, pero no sabe qué es importante para ese huésped ni dónde iba cada cosa.
- **«Cuando actúas sobre un 10 %, acabas llegando al 90 %.»** Sirve también a personas mayores, con movilidad reducida… y a cualquier despistado.

---

## 2 · Cómo funciona

> Un ciclo que se repite en cada limpieza o reparación. Las etiquetas van en los muebles y la cámara reconoce los objetos: no hay pegatinas en las cosas del huésped ni sensores en la habitación.

![El ciclo de cada limpieza: 1, captura de entrada, una foto por zona, y lo que dejó el huésped manda. 2, limpieza. 3, captura de salida: la app compara objeto, zona y posición. 4, ¿todo en su sitio? Si no, no deja cerrar si falta algo imprescindible o hay un obstáculo en el paso: se recoloca o se justifica y se repite la foto. 5, si sí, se cierra y el huésped oye «Limpieza terminada. Todo en su sitio».](memoria/bucle.svg)

| Paso | Qué pasa |
| --- | --- |
| **Etiquetas** | Un QR con un punto en relieve en la puerta y en cada mueble (mesillas, escritorio, lavabo) y al principio de cada camino |
| **Foto por zona** | La IA reconoce los objetos **en el propio móvil** y traduce su posición a palabras: «mesilla derecha, delante a la izquierda» |
| **Lo importante primero** | Cada objeto tiene un nivel: **imprescindible** (no se cierra sin él), **importante** (se cierra con un motivo) o **secundario** |
| **Caminos libres** | Una silla o una maleta en el camino de la cama al baño impide cerrar: «Hay una silla en el paso de la cama al baño. Apártala y repite la foto» |
| **Siempre hay salida manual** | Si falla la cámara, el QR o la red, el personal elige la zona, añade el objeto o confirma con «Hecho» |
| **Objetos que la IA no conoce** | Para un neceser o unas gafas, el personal puede pedir una segunda opinión al servidor con «No lo veo: buscar mejor» |

**Lo que hace el huésped:** nada obligatorio. Escanea la puerta y oye qué ha pasado. Si quiere, además:

- **«¿Qué hay aquí?»**: escanea la mesilla y oye «Mesilla derecha: mando y botella».
- **«¿Dónde está…?»**: pulsa «Mando» y oye dónde está y a qué hora se comprobó.
- **Recorrido guiado** al llegar, sin acompañante y con referencias táctiles («hasta tocar el pie de la cama»).
- **Perfil desde casa**, antes de llegar, para que el hotel le prepare la habitación.

---

## 3 · Lo que piden las bases

> El reto pedía enseñar tres cosas en el prototipo. Las tres funcionan en la app desplegada.

| Lo que piden las bases | ¿Hecho? | Cómo lo resuelve Mi Sitio |
| --- | --- | --- |
| Registrar dónde quiere el huésped sus objetos | ✅ Sí | La **captura de entrada** fija cómo lo dejó el huésped. Si cambia algo respecto a su perfil, **lo que deja manda**: la app lo anota, se lo dice y puede deshacerlo |
| Que el personal lo consulte y deje la habitación como estaba **tras una limpieza o una reparación** | ✅ Sí | **Limpieza**: captura de salida, lista de lo que hay que recolocar y bloqueo del cierre. **Mantenimiento**: solo las zonas en las que trabaja, «Sustituido» o «No disponible», y no ve ni toca los objetos personales |
| Conservar las preferencias para **otra estancia**, si el huésped lo autoriza | ✅ Sí | En el **check-out** elige «Borrar todo» (marcado por defecto) o «Guardar mi perfil». Si lo guarda, recibe un código y la próxima vez su habitación se prepara igual |

---

## 4 · Para el hotel: tiempo y coste

> Al hotel le importa que no sea caro y que no añada tiempo. Mi Sitio usa el móvil que el personal ya lleva y unas etiquetas impresas, y añade unos minutos solo en las habitaciones que lo piden.

| | Medido en la habitación 214 (4 zonas y 2 caminos) |
| --- | --- |
| ⏱️ **Captura de entrada** | **[POR MEDIR] s** · [POR MEDIR] toques |
| ⏱️ **Captura de salida y cierre** | **[POR MEDIR] s** · [POR MEDIR] toques |
| **Total por limpieza** | **[POR MEDIR]**, con cronómetro en un móvil Android |

- **Coste:** el móvil de planta y una hoja de etiquetas. Nada que instalar en la habitación, ni integración obligatoria con el sistema del hotel (tiene API si se quiere).
- **Pocos toques y botones grandes:** 56 px o más en las pantallas del personal, que se pulsan con guantes.
- **La app del personal también es accesible**, por si quien limpia tiene una discapacidad.
- **Fideliza:** el turismo accesible es de los más fieles, y el perfil vuelve con el huésped.

---

## 5 · Accesibilidad

> Revisado contra **WCAG 2.2 nivel AA**: de los 55 criterios A y AA, 44 se cumplen y 11 no aplican. Probado con **VoiceOver y TalkBack sin mirar la pantalla**. No lo hemos podido probar con personas ciegas: es lo primero que haríamos con un hotel.

| Forma de uso | Cómo se ha probado | Resultado |
| --- | --- | --- |
| Lector de pantalla | Recorridos enteros del huésped y del personal con VoiceOver (iPhone) y TalkBack (Android) | ✅ Hecho |
| Solo teclado | Guion automático y a mano | ✅ 0 fallos |
| Baja visión | Zoom al 200 %, 320 px de ancho, texto grande y espaciado de WCAG | ✅ Hecho, salvo el alto contraste del sistema |
| Auditoría automática | axe y comprobaciones propias en cada pantalla: 38 paradas y **962 comprobaciones** | ✅ 0 fallos (30 nov) |

- **Pendiente:** probar el alto contraste del sistema en un móvil, y dos pantallas secundarias con lector de pantalla. Detalle en [accesibilidad.md](accesibilidad.md).
- **Voz doble resuelta:** el huésped elige entre su lector de pantalla o la voz de la app, para no oír las dos a la vez.
- **Nunca información falsa:** si limpieza no encontró el mando, oye «No se ha encontrado el mando» y no «Todo en su sitio».

---

## 6 · Privacidad

> Las fotos no salen del móvil y no se guarda ningún dato de salud ni de discapacidad. Cada rol ve solo lo que necesita, y el perfil se borra en el check-out salvo que el huésped diga lo contrario.

| Rol | Ve | No ve |
| --- | --- | --- |
| Huésped | Su habitación, sus objetos y sus avisos | Nada de otros huéspedes |
| Limpieza | Zonas, iconos de los objetos, nivel y caminos | El nombre del huésped y por qué usa Mi Sitio |
| Mantenimiento | Objetos del hotel y caminos | Los objetos personales: solo «Objeto personal · no tocar» |

- **Al servidor solo sube «objeto, zona, posición».** La IA analiza la foto en el móvil. Única excepción, y solo si el personal pulsa «No lo veo: buscar mejor»: sale el recorte de esa zona y el servidor lo borra al procesarlo.
- **Sin datos de salud:** no se guarda «medicación para el corazón», sino «la botella, imprescindible».
- **Por defecto, todo se borra en el check-out.** El código de estancia caduca.
- **Datos ficticios** en todo el prototipo.

---

## 7 · Se lleva a otro hotel o destino

> No depende del edificio ni de un proveedor. Lo que hace falta para empezar es imprimir etiquetas y dar de alta las zonas de cada tipo de habitación.

- **Igual para 20 que para 500 habitaciones:** las zonas se definen por tipo de habitación, no una a una.
- **Cualquier móvil:** es una web instalable. Funciona en el iPhone del huésped y en el Android del personal, sin tienda de aplicaciones.
- **QR hoy, NaviLens mañana:** las mismas etiquetas pueden ser NaviLens, que Benidorm ya usa en la ciudad.
- **Un servicio más del destino accesible:** encaja con Benidorm como Destino Turístico Inteligente y se puede ofrecer en otros destinos.

---

## 8 · Lo que queda fuera

> Lo construido cubre las bases. Esto es lo siguiente, y está descrito en [la propuesta](Mi%20Sitio%20-%20Propuesta.md).

| Siguiente paso | Para qué |
| --- | --- |
| **Probar con personas ciegas y con baja visión** en un hotel real | Validar lo que hoy está probado con lectores de pantalla |
| Adaptar el perfil a **otra habitación** (por ejemplo, en espejo) | Hoy el perfil vuelve a una habitación del mismo tipo |
| **Plano táctil** de la habitación | Explorarla desde casa antes de llegar |
| **Panel de gestión** para recepción | Dar de alta zonas y estancias sin tocar datos |
| NaviLens real y apps nativas | Avisos más fiables y lectura de etiquetas a más distancia |
| Integración con el sistema de reservas del hotel | Activar Mi Sitio al reservar |

---

## 9 · Cómo se ha construido

> Durante el hackathon, con desarrollo por especificaciones: cada función tiene sus criterios de aceptación, y cada cambio entra revisado y con las pruebas en verde.

| Qué | Cuánto |
| --- | --- |
| **Especificaciones** | 28, una por función, en [`specs/`](../specs/README.md) |
| **Pruebas automáticas** | Más de 650 entre la web y la API, en cada cambio |
| **Auditoría de accesibilidad** | Automática y repetible (`npm run a11y`), más recorridos a mano |
| **Stack** | Web instalable con React y TypeScript · API con Python y FastAPI · detector YOLO en el navegador con ONNX Runtime Web |

### Por dónde empezar a leer el zip

| Si quieres… | Abre |
| --- | --- |
| Entender Mi Sitio en cinco minutos | Esta memoria |
| Ver el diseño completo del servicio: fases, casos de uso y riesgos | [`docs/Mi Sitio - Propuesta.md`](Mi%20Sitio%20-%20Propuesta.md) |
| Ver la auditoría de accesibilidad | [`docs/accesibilidad.md`](accesibilidad.md) |
| Ver los requisitos y cómo se comprobó cada uno | [`specs/`](../specs/README.md), una spec por función |
| Arrancar la app en local | [`README.md`](../README.md) |
| El código | `web/` (la app) y `api/` (el servidor) |
