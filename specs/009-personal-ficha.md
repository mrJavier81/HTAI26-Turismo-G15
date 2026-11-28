---
id: SPEC-009
titulo: "Personal: ficha de la habitación"
estado: hecha
owner: fabian
prioridad: P0
area: web-personal
estimacion: 2.5h
depende_de: [SPEC-001]
integra_con: [SPEC-003, SPEC-005, SPEC-008]
casos_de_uso: [CU-34]
---

# SPEC-009 · Personal: ficha de la habitación

## Para qué

Rosa llega a la 214, escanea la puerta y ve de un vistazo qué tiene de especial esa habitación: qué objetos importan, cuáles son imprescindibles y qué caminos tienen que quedar libres. No ve quién es el huésped ni por qué lo necesita.

Es la primera pantalla de la demo de limpieza.

## Alcance

**Entra**

- `/personal`: botón para escanear la puerta y entrada manual del número de habitación.
- `/personal/habitacion/:habitacion`, la ficha:
  - Insignias: número de imprescindibles, número de zonas de paso y «avisar antes».
  - Los objetos agrupados por zona, cada uno con icono, nombre y nivel.
  - Las zonas de paso que deben quedar libres.
  - Las zonas marcadas como «no tocar».
- Botón «Empezar»: abre la intervención y lleva a la captura de entrada. Si ya hay una abierta, «Continuar» lleva a la fase en la que está.
- Un icono por clase de objeto, con su texto.

**No entra**

- La lista del día y el aviso «Voy» (CU-32 y CU-33): no tienen spec; créala si sobra tiempo.
- Las capturas (SPEC-010 y SPEC-011).
- Plano dibujado de la habitación.

## Criterios de aceptación

1. **Entrar.** Escanear la etiqueta de la puerta de la 214, o teclear 214, abre su ficha.
2. **Sin datos del huésped.** La ficha no enseña nombre, código de estancia ni motivo.
3. **Por zonas.** Los objetos salen agrupados por zona, con los imprescindibles primero.
4. **Imprescindible sin depender del color.** Cada imprescindible lleva un icono y la palabra «Imprescindible», además del color.
5. **Secundarios.** Los objetos secundarios no salen.
6. **No tocar.** Las zonas de `no_tocar` salen marcadas, y los objetos que llegan sin clase (rol de mantenimiento) salen como «Objeto personal · no tocar».
7. **Empezar.** «Empezar» crea la intervención y abre `/personal/intervencion/:id/entrada`.
8. **Continuar.** Con una intervención abierta, el botón dice «Continuar» y lleva a la entrada o a la salida según su fase.
9. **Sin Mi Sitio.** Si la habitación no tiene estancia activa, la pantalla dice «Esta habitación no tiene Mi Sitio» y no ofrece nada más.
10. **Con guantes y una mano.** A 320 px de ancho no hay scroll horizontal y los botones miden 56 px o más de alto.

## Contrato

Consume `GET /habitaciones/{id}`, `GET /habitaciones/{id}/ficha` y `POST /estancias/{id}/intervenciones`. Usa `<LectorQR>` y `<EntradaManual>` de SPEC-008; hasta que estén, vale un campo de texto.

Expone los iconos de clase y el componente que pinta un objeto con su nivel, que reutilizan SPEC-010, SPEC-011 y SPEC-012.

Al ir a la intervención, con «Empezar» o con «Continuar», manda la habitación en el estado de la ruta: `{ habitacion: Habitacion }`, con el tipo `EstadoIntervencion` de `personal/ficha.ts`. La captura de entrada (SPEC-010) y la de salida (SPEC-011) sacan de ahí los nombres de las zonas y el número de la habitación, que la intervención no trae. Si se llega sin pasar por la ficha, no hay estado.

## Notas

- El nombre de la zona viene de `GET /habitaciones/{id}`; la ficha solo trae ids.
- Los iconos pueden ser emojis con un `aria-label` o SVG sencillos. Lo que importa es que se distingan y que tengan texto.

## Plan y tareas

- [x] **Iconos de clase** (`personal/clases.ts`): nombre en español e icono de cada `ClaseObjeto`. El icono va oculto al lector, porque el nombre siempre se ve al lado.
- [x] **`<ObjetoConNivel>`** (`personal/ObjetoConNivel.tsx`): icono, nombre y nivel. «Imprescindible» lleva icono, palabra y color. Un objeto personal sin clase sale como «Objeto personal · no tocar». Lo reutilizan 010, 011 y 012, con los estilos de `personal/personal.css`.
- [x] **Lógica pura con pruebas** (`personal/ficha.ts`, `ficha.test.ts`): quita los secundarios, agrupa por zona en el orden de la habitación con los imprescindibles primero, marca las zonas `no_tocar` y lleva los objetos sin zona a «Sin sitio fijo». También decide adónde va «Continuar» según la fase. Cubre los criterios 3, 5, 6 y 8.
- [x] **`/personal`** (`AccesoPersonal.tsx`): `<LectorQR>` y un campo «Número de habitación». Cualquier etiqueta de la habitación abre su ficha. Cubre el criterio 1.
- [x] **Ficha** (`FichaHabitacion.tsx` carga; `VistaFicha.tsx` pinta, con `VistaFicha.test.tsx`): pide la habitación y la ficha a la vez, con estados de carga y de error (habitación inexistente o sin red, con «Reintentar»). Enseña las insignias, las zonas con sus objetos, las zonas de paso y el botón «Empezar» o «Continuar». Sin estancia activa, solo el mensaje. Cubre los criterios 2, 4, 6, 7, 8 y 9.
- [x] **Estado de la ruta** (`EstadoIntervencion`): «Empezar» y «Continuar» mandan la habitación a la intervención. Lo pide SPEC-010. Prueba `FichaHabitacion.test.tsx`.
- [x] **Mock**: no se toca. `crearIntervencion` en el mock lo pone SPEC-010, que además recuerda las intervenciones; así los dos PR no chocan en `mock.ts`. Hasta que entre, con `VITE_API_MOCK=1` «Empezar» dice que el mock no tiene esa respuesta.
- [x] **Comprobar**: pruebas, lint y build. A mano, contra la API real: 320 px y letra al 200 %, recorrido con teclado, botones de 56 px, rol limpieza y rol mantenimiento, Empezar, y Continuar en las dos fases.

**Decisiones tomadas:**

- No uso `<EntradaManual>`: pide una habitación ya conocida y enseña botones de zonas que en la puerta no sirven. La spec deja usar un campo de texto en su lugar.
- «Imprescindibles primero» significa dentro de cada zona. Las zonas siguen el orden de la habitación. Salen las zonas con objetos y las marcadas «no tocar», aunque estén vacías.
- Antes de la primera captura de entrada, la API no manda los objetos personales: aparecen cuando la captura los ve. La insignia puede decir «1 imprescindible» sin ninguno en la lista; en ese caso la ficha dice «Sin localizar todavía: 1 imprescindible. La captura de entrada dirá dónde está».
- «Empezar» manda el cuerpo vacío, es decir, todas las zonas, tanto para limpieza como para mantenimiento. Elegir zonas es de SPEC-022.
- Al leer una etiqueta, `/personal` abre la ficha en el acto, sin esperar. Antes se esperaban 3 segundos para que el lector dijera «Etiqueta leída. Habitación 214.», porque al cambiar de pantalla el foco salta al título y VoiceOver corta el aviso. Pero el tiempo que hace falta depende de la velocidad de voz de cada persona, y quien no usa lector de pantalla esperaba sin motivo. Ahora `<LectorQR anunciarLectura={false}>` solo da el tono y la vibración, y abre la ficha con el estado de ruta `{ leidaQr: true }` (`EstadoFicha`). Con él, el aviso de carga de la ficha empieza por «Etiqueta leída.». La marca vale para un solo aviso y se borra del historial, así que volver atrás a la ficha no la repite. La prop `anunciarLectura` es de `<LectorQR>` (SPEC-008), es opcional y por defecto vale `true`: el banco de pruebas sigue igual.
- Al terminar de cargar, la ficha inserta un aviso `role="alert"`, oculto a la vista, con la habitación y su resumen: «Ficha de la habitación 214: 1 imprescindible, 2 zonas de paso, avisar antes de entrar». Se quita a los 8 segundos para que no se lea dos veces al recorrer la pantalla. Al escanear la puerta se cambia de pantalla sin un toque, y VoiceOver en el iPhone no leía nada: ni el aviso del lector, que se corta al navegar, ni el título enfocado, ni la región `aria-live` global. Los `role="alert"` de los errores sí los leía.
- Mantenimiento no recibe el nivel de los objetos personales (contrato, §7), así que no se pueden quitar sus secundarios: todos salen como «Objeto personal · no tocar». El criterio 5 se cumple para limpieza, que es quien ve el nivel.
