---
id: SPEC-016
titulo: "Entrega: memoria, vídeo y pitch"
estado: en curso
owner: saul
prioridad: P0
area: demo
estimacion: 6h
depende_de: []
integra_con: [SPEC-002, SPEC-007, SPEC-015]
casos_de_uso: []
---

# SPEC-016 · Entrega: memoria, vídeo y pitch

## Para qué

El jurado no va a ejecutar la app. Va a escuchar un pitch de tres minutos y, si le da tiempo, a hojear el zip. En la mentoría con DXC quedó claro que el pitch pesa más que el código y la memoria (resumen en `docs/mentoria-dxc.md`).

Esta spec convierte lo construido en lo que el jurado va a ver: un zip que se entiende de un vistazo, un vídeo de la app sin voz y un pitch ensayado que vende Mi Sitio a un hotel. No es código, pero necesita dueño como cualquier otra.

Hasta el 29 de noviembre preparaba una demo en vivo con la habitación simulada. No la hay: la app se enseña en vídeo mientras el equipo habla.

## Formato de la entrega

Lo comunicó la organización el 29 de noviembre:

| Cuándo | Qué |
| --- | --- |
| Lunes 30, 13:00 | Un zip con el código fuente, la documentación (análisis, requisitos…) y el material que se considere relevante |
| Lunes 30, 17:00 | Opcional: material de apoyo para el pitch. Vídeos sin voz (como mucho, música de fondo), diapositivas, foto del equipo |
| Martes 1 de diciembre | Pitch de 3 minutos exactos en el Parque Científico de Alicante. Al llegar a 0 se corta el micro. En vivo y sin leer. Se puede teatralizar si todos los que suben tienen un papel activo |

El jurado (12 personas) tiene mucho peso de accesibilidad y baja visión, impacto social, calidad de software y negocio. Visit Benidorm busca ideas replicables en otros destinos.

## Alcance

**Entra**

- **La memoria**, `docs/memoria.md`: breve y visual, por apartados, con un resumen de dos líneas al principio de cada uno. Qué problema resuelve, cómo funciona (con capturas), qué cumple de las bases, accesibilidad, privacidad, cómo se lleva a otro hotel o destino, qué queda fuera y cómo se ha construido (specs, pruebas, integración continua). Enlaza al resto de `docs/` y a `specs/` para quien quiera más.
- **El zip**: generado desde `main` después de la release, sin `node_modules`, `.venv`, `dist` ni `.env`. El README dice por dónde empezar a leer y da la URL desplegada para probarlo sin instalar nada.
- **El tiempo del personal, medido**: cronometrar la captura de entrada y la de salida de la 214, con sus cuatro zonas, y contar los toques. Es el dato que respalda «uno o dos minutos más por habitación».
- **La habitación simulada y los objetos**: qué mesa hace de cada zona, dónde va cada etiqueta, y que cada objeto se detecte con la luz de la grabación.
- **El vídeo** (uno o varios), sin voz: el bucle de limpieza y la vuelta del huésped, con subtítulos de lo que dice la app.
- **El guion del pitch**, `docs/pitch.md`: tres minutos que venden Mi Sitio a un hotel. El problema, la solución con el vídeo de fondo, poco tiempo extra para el personal, coste bajo, privacidad y que se lleva a otros destinos. Sin hablar de código. Lo que pasa en el vídeo se cuenta en voz alta: puede haber personas en el jurado que no lo vean.
- **Decidir D3** de los [fundamentos](FUNDAMENTOS.md#decisiones-abiertas) y dejar `datos/semilla.json` como se va a grabar.
- **Ensayos del pitch**, cronometrados y sin leer.

**No entra**

- Demo en vivo con la habitación delante del jurado.
- Construir funciones para el vídeo que no estén en otra spec.

## Criterios de aceptación

1. **Memoria.** `docs/memoria.md` existe, cada apartado empieza con un resumen de dos líneas, y alguien que no conoce el proyecto entiende qué hace en cinco minutos.
2. **Zip.** El zip se genera desde `main`, se descomprime en otra carpeta y, siguiendo el README, la web arranca con el mock. No lleva dependencias instaladas, builds ni secretos.
3. **Zip entregado.** Subido antes de las 13:00 del lunes 30. Objetivo: las 12:00.
4. **Tiempo medido.** `docs/memoria.md` dice cuánto tarda el personal en las dos capturas de la 214 y cuántos toques hacen falta, medido con cronómetro en un móvil.
5. **Objetos fiables.** Cada objeto del vídeo se detecta en al menos cuatro de cinco fotos con la luz de la grabación. El que no llegue se sustituye o, en el vídeo, se añade a mano.
6. **Vídeo.** Enseña el bucle completo: captura de entrada, objetos movidos, bloqueo por la botella, recolocar, cerrar y el huésped escaneando la puerta. Sin voz, con subtítulos de lo que dice la app y en el tiempo que deja el pitch. Subido antes de las 17:00 del lunes 30.
7. **Pitch.** `docs/pitch.md` tiene el guion, cabe en tres minutos y no habla de código. Se ha ensayado al menos tres veces con cronómetro y sin leer, y el último ensayo acabó antes de 2:50.
8. **Lo que se afirma.** El pitch y la memoria solo afirman lo comprobado: «revisado contra WCAG 2.2 AA, con estos pendientes» y «probado con VoiceOver y TalkBack sin mirar la pantalla», nunca «probado con usuarios ciegos».

## Contrato

Puede cambiar `datos/semilla.json`. Si cambia nombres de zonas u objetos, avisa: hay pruebas que los usan.

## Notas

- **D3.** La semilla ya hace de la botella el imprescindible (hace de medicación), del cepillo un importante y del libro un secundario; el mando, el teléfono y el vaso son del hotel. Si se confirma, la semilla no cambia.
- El guion de la propuesta habla de un neceser, que no es una clase del detector. En el vídeo, lo que Lucía mueve es el cepillo de dientes o el vaso.
- El momento que más convence es el bloqueo: dejar la botella fuera de su sitio y enseñar que la app no deja cerrar.
- **Al grabar la vuelta del huésped.** Con `/huesped` abierto durante la limpieza, el aviso se oye en el momento, y al escanear la puerta después solo se oye el resumen (SPEC-014). Si la limpieza se cierra con un objeto sin encontrar, se oye «No se ha encontrado…» (SPEC-028).
- **Entre tomas**, `POST /dev/reiniciar` contra la API. Antes de grabar, despertar la API de Render abriendo `/dev/camara`: tarda alrededor de un minuto si estaba dormida.
- **Las etiquetas**, desde `/dev/etiquetas?habitacion=214`, impresas con la URL de Render.
- **El vídeo sin voz.** Queda preguntar a la organización si el sonido de la propia app cuenta como voz. Mientras, subtítulos.
- **Lo que dijo la mentora para el pitch:** venderlo, no explicarlo; que el personal tarda uno o dos minutos más y con dos o tres toques; que la app del personal también es accesible; teatrillo o vídeo de fondo.
- Ideas del ponente para el pitch, en [la transcripción](../docs/claude_transcipcion_ideas.md#consejos-para-el-pitch).

## Plan y tareas

- [ ] 1. **D3.** Confirmar con el equipo que la botella hace de imprescindible y decirlo en el grupo. → D3
- [ ] 2. **Memoria.** Borrador de `docs/memoria.md` con los apartados y sus resúmenes. Las capturas y el tiempo medido, al final. → 1, 8
- [ ] 3. **Pitch.** Borrador de `docs/pitch.md`, segundo a segundo, con lo que se ve en el vídeo en cada momento. → 7, 8
- [ ] 4. **Habitación y objetos.** Montar la habitación simulada, imprimir las etiquetas y hacer cinco fotos de cada objeto con `/dev/detector`. → 5
- [ ] 5. **Tiempo del personal.** Cronometrar las dos capturas de la 214 en un móvil y contar los toques. Apuntarlo en la memoria. → 4
- [ ] 6. **Vídeo.** Después de la congelación del código (lunes, 10:00), grabar el bucle, montarlo con subtítulos y subirlo. → 6
- [ ] 7. **Zip.** Cuando una persona haya fusionado la release en `main`, generar el zip, descomprimirlo en otra carpeta, probar el README y subirlo. → 2, 3
- [ ] 8. **Ensayos.** Tres ensayos cronometrados y sin leer: lunes por la tarde y martes por la mañana. → 7

Lo que puede hacer el agente: los borradores de las tareas 2 y 3, y el comando y la comprobación del zip de la tarea 7. Lo demás pide personas, móviles y la habitación montada.

### Plan de la memoria (tarea 2), lunes 30 a las 11:45

Prioridad: **visual y concisa**. El jurado no tendrá tiempo de leerla a fondo.

- **Formato.** `docs/memoria.md` y, para el zip, `docs/memoria.pdf`: un `.md` abierto sin visor se ve como texto plano y sin imágenes. Diagramas como SVG, no Mermaid, para que salgan en los dos. Imágenes en `docs/memoria/`.
- **Cada apartado, media página como mucho:** titular, resumen de dos líneas en cita, un visual (captura, diagrama o tabla) y de tres a cinco puntos. Lo largo se enlaza (propuesta, `accesibilidad.md`, specs), no se repite.
- **Apartados:** 0 Mi Sitio en una página · 1 El problema · 2 Cómo funciona (diagrama del bucle y capturas) · 3 Lo que piden las bases · 4 Para el hotel: tiempo y coste · 5 Accesibilidad · 6 Privacidad · 7 Se lleva a otro hotel o destino · 8 Lo que queda fuera · 9 Cómo se ha construido y mapa del zip.
- **Capturas** a 320 px, las que saca `npm run a11y` con el mock. La foto de la habitación simulada, si la hay.
- **Cuenta como entregado** lo que está en `develop` más SPEC-022, 023 y 027, que se fusionan antes del zip. Si alguna no llega, se quita de la memoria antes de generar el PDF.
- **Tiempo del personal:** lo cronometra Saúl el lunes a las 11:45; hasta entonces, hueco marcado.
- **README:** una sección «Para el jurado» al principio, con la memoria y la web desplegada.
