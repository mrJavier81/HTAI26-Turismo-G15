---
id: SPEC-014
titulo: "Huésped: escanear la puerta, estado y avisos por voz"
estado: hecha
owner: fabian
prioridad: P0
area: web-huesped
estimacion: 4h
depende_de: [SPEC-001]
integra_con: [SPEC-003, SPEC-006, SPEC-008, SPEC-013]
casos_de_uso: [CU-22, CU-31]
---

# SPEC-014 · Huésped: escanear la puerta, estado y avisos por voz

## Para qué

Lucía vuelve a su habitación, escanea la puerta y oye qué ha pasado mientras no estaba: «Limpieza terminada a las 11:42. Todo en su sitio». Es el final del bucle y la frase con la que acaba la demo.

Aquí se construye también la voz de la app, que usan el resto de pantallas del huésped.

## Alcance

**Entra**

- `web/src/voz/`:
  - `decir(texto, opciones)`: lo anuncia por la región `aria-live` y, si la voz de la app está activada, también con `speechSynthesis` en español.
  - Preferencia «Voz de la app», desactivada por defecto. Se pregunta la primera vez: «¿Usas un lector de pantalla como VoiceOver o TalkBack?».
  - `repetir()`: vuelve a decir lo último.
- `/huesped`, el inicio:
  - El resumen del estado, a la vista y con botón «Escuchar».
  - Los avisos, del más reciente al más antiguo, con su hora.
  - Botones: «Escanear», «Repetir el último aviso» y «Privacidad».
- Escanear la puerta con `<LectorQR>`:
  - Si es su habitación, dice el resumen y los avisos que aún no había oído.
  - Si es otra, dice «Esta es la 216. Tu habitación es la 214».
- Pregunta por avisos nuevos cada 10 segundos mientras la app está abierta.

**No entra**

- Notificaciones push con la app cerrada.
- Indicar hacia dónde está su puerta («la segunda a tu izquierda»).
- «¿Qué hay aquí?» y «¿Dónde está…?» (SPEC-017), recorrido (SPEC-018).
- Deshacer un aviso (SPEC-020).

## Criterios de aceptación

1. **Con lector de pantalla.** Con VoiceOver o TalkBack activados y la voz de la app apagada, `decir` se oye una vez, no dos.
2. **Sin lector de pantalla.** Con la voz de la app encendida, `decir` se oye en español por el altavoz.
3. **Inicio.** `/huesped` enseña el resumen del estado y la lista de avisos.
4. **Mi puerta.** Escanear la puerta de la 214 dice el resumen y, después, los avisos nuevos desde la última vez.
5. **Otra puerta.** Escanear la puerta de otra habitación dice de cuál se trata y cuál es la suya, y no revela nada de la otra.
6. **Aviso nuevo.** Con la app abierta, un aviso creado en el servidor se anuncia en 15 segundos o menos, y una sola vez.
7. **Repetir.** «Repetir el último aviso» lo vuelve a decir.
8. **Sin red.** Si la API no responde, la app lo dice y conserva el último estado conocido con su hora.
9. **Sin vincular.** Sin estancia vinculada, `/huesped` redirige a `/huesped/vincular`.
10. **Al reabrir.** Al volver a abrir la app no se repiten en voz alta los avisos ya oídos.

## Contrato

Consume `GET /estancias/{id}/estado` y `GET /estancias/{id}/avisos?desde=`. Usa `<LectorQR>` (SPEC-008) y la estancia vinculada (SPEC-013).

Expone `decir`, `repetir` y la preferencia de voz. Los usan SPEC-013, SPEC-017, SPEC-018 y SPEC-019.

## Notas

- Desde la web no se puede saber si hay un lector de pantalla activo. Por eso se pregunta, y por eso la voz propia está apagada por defecto: con VoiceOver encendido, las dos voces se pisan.
- En iPhone, `speechSynthesis` no suena hasta que el usuario toca algo. El primer toque (aceptar la pregunta de la voz) lo desbloquea.
- Para anunciar dos veces seguidas la misma frase en una región `aria-live`, hay que vaciarla antes de volver a escribirla.
- Usa `aria-live="polite"` para estados y avisos, y `assertive` solo para riesgos y errores.
- La marca del último aviso oído se guarda en el dispositivo.

### Decisiones al implementar

- **«Esta es la 216. Tu habitación es la 214».** Ningún endpoint la devuelve. La compone la web con los dos números, como los mensajes de interfaz del lector QR. Es la única frase sobre la habitación que no viene del servidor, y así no hay que pedir nada de la otra. Lo demás que compone la web son mensajes de interfaz: «No hay conexión con el servidor…», «Todavía no hay avisos», «Voz de la app activada».
- **La pregunta del lector de pantalla** no guarda la respuesta como tal: guarda en el dispositivo si la voz de la app está activada o no. No sale del móvil.
- **La estancia vinculada.** La sesión solo guarda el código. El inicio saca la estancia y la habitación con `POST /estancias/vincular` y el código guardado, y no toca `api/sesion.ts`. Lo hablado con SPEC-013: lo resuelve esta spec.
- **«Escanear»** es el botón «Abrir lector QR» de `<LectorQR>`. Un botón aparte obligaría a tocar dos veces.
- **«Repetir el último aviso»** repite lo último que ha dicho la app. Si aún no ha dicho nada, el aviso más reciente.
- **Qué se dice solo.** Al abrir la app no se dice nada solo: se ve el estado y los avisos. Escanear la puerta dice el resumen y los avisos sin oír. Con la app abierta, cada aviso que llega se dice una vez. Si la app está abierta cuando limpieza cierra, al escanear después la puerta se oye solo el resumen: a tener en cuenta en el guion (SPEC-016).

## Plan y tareas

- [x] 1. Voz en `web/src/voz/`: `decir(texto, { urgente })` sobre la región `aria-live` (con una región `assertive` nueva para riesgos y errores), `speechSynthesis` en `es-ES` solo con la voz de la app activada, `repetir()` y la preferencia guardada en el dispositivo (sin responder, apagada). Pruebas. → 1, 2, 7
- [x] 2. Pregunta de la voz la primera vez en `/huesped`: «¿Usas un lector de pantalla como VoiceOver o TalkBack?». El toque desbloquea `speechSynthesis` en iPhone. Después, casilla «Voz de la app» para cambiarlo. → 1, 2
- [x] 3. Lógica pura con pruebas: avisos sin oír desde la marca, orden del más reciente, hora del aviso, si la etiqueta es de su habitación, y la marca y el último estado conocido en el dispositivo. → 4, 5, 6, 8, 10
- [x] 4. Pantalla `/huesped`: sin código, a `/huesped/vincular`; resumen con «Escuchar»; avisos con su hora; «Repetir el último aviso»; enlace «Privacidad». → 3, 7, 9
- [x] 5. Escanear con `<LectorQR anunciarLectura={false}>`: su habitación, resumen y avisos sin oír en un solo anuncio; otra, la frase de otra puerta sin llamar a la API. → 4, 5
- [x] 6. Sondeo cada 10 s con `avisos?desde=`, en pausa con la pestaña oculta y en el acto al volver. Sin red, lo dice una vez y conserva el último estado con su hora. → 6, 8, 10
- [x] 7. Mock: `avisos` con una respuesta fija.
- [x] 8. Comprobar: build, pruebas, lint, `pytest`, `ruff`; a mano con teclado, a 320 px y al 200 %, y con la API real cerrando una intervención; en el móvil con VoiceOver o TalkBack lo que se pueda.
  - [x] Build, pruebas (167 en la web, 458 en la API), lint y `ruff`.
  - [x] Con la API real, cerrando una intervención de limpieza: el aviso se dice a los 9,7 s y una vez; la puerta dice el resumen; otra puerta no hace ninguna petición; sin red lo dice y conserva el resumen; al reabrir no se repite nada.
  - [x] A mano en el navegador: teclado, 320 px y 200 %.
  - [x] En el móvil, ya en Render: VoiceOver (iPhone) y TalkBack (Android), la voz de la app por el altavoz y el escaneo de las etiquetas impresas.

### Validación de cierre

El 29 de noviembre, el equipo confirma que la spec está probada en los móviles y funciona bien. Los recorridos a mano de la SPEC-015, hechos por Fabián sobre Render, cubren lo que estaba pendiente aquí: el huésped con VoiceOver en un iPhone y con TalkBack en un Android y sin lector con la voz de la app (criterios 1, 2, 4, 5, 6 y 8), el teclado y la baja visión al 200 % (ver `docs/accesibilidad.md`). La spec pasa a `hecha`.

### Cómo se comprobó en Render

El guion que se siguió. Mientras SPEC-013 no esté, el código se guarda con un marcador cuya dirección es `javascript:localStorage.setItem('mi-sitio:rol','huesped');localStorage.setItem('mi-sitio:codigo-estancia','214001');location.href='/huesped'`.

1. **Criterio 1.** iPhone con VoiceOver: responder «Sí, uso lector de pantalla», pulsar «Escuchar» y «Repetir el último aviso». Se oye una sola voz.
2. **Criterio 2.** Sin lector: responder «No, que me hable la app». Se oye «Voz de la app activada» en español por el altavoz, y luego «Escuchar».
3. **Criterios 4 y 5.** «Abrir lector QR» y leer la puerta de la 214 (`/dev/etiquetas`) y la de la 216 (`/dev/etiquetas?habitacion=216`). En la 214 dice el resumen; en la 216, «Esta es la 216. Tu habitación es la 214».
4. **Criterio 6.** Con `/huesped` abierto en el móvil, otra persona cierra una limpieza desde `/personal`. El aviso se oye en 15 s o menos, una vez. Comprobar que VoiceOver lo lee sin haber tocado la pantalla.
5. **Criterio 8.** Activar el modo avión con la app abierta: lo dice una vez y se sigue viendo el último estado con su hora.
6. **Teclado, 320 px y 200 %** en un navegador de escritorio: todo se alcanza con Tab, el foco se ve, y no hay scroll horizontal.
