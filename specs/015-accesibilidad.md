---
id: SPEC-015
titulo: "Auditoría de accesibilidad: WCAG 2.2 AA"
estado: en curso
owner: fabian
prioridad: P0
area: web
estimacion: 4h
depende_de: [SPEC-012, SPEC-013, SPEC-014]
integra_con: []
casos_de_uso: []
---

# SPEC-015 · Auditoría de accesibilidad: WCAG 2.2 AA

## Para qué

La accesibilidad es la primera condición imprescindible del reto, y el jurado puede pedir que usemos la app con la pantalla tapada. Cada spec cuida lo suyo, pero hasta que alguien no recorre la app entera con teclado y con lector de pantalla no se sabe si cumple.

Esta spec es esa revisión, contra [WCAG 2.2 nivel AA](FUNDAMENTOS.md#accesibilidad-wcag-22-nivel-aa), los arreglos que salgan y la prueba escrita de que se ha hecho. Sin ella no podemos decir en el pitch que la app cumple la norma.

## Alcance

**Entra**

- Recorrer todas las pantallas P0 de cuatro maneras:
  - con VoiceOver en un iPhone;
  - con TalkBack en un Android;
  - solo con teclado en un navegador de escritorio;
  - como Andrés: zoom al 200 %, texto grande del sistema y alto contraste.
- Pasar una auditoría automática (axe o Lighthouse) a cada pantalla.
- Revisar los criterios A y AA de WCAG 2.2 uno a uno, agrupados por principio.
- Arreglar lo que falle. Lo que no dé tiempo, apuntado con su criterio.
- `docs/accesibilidad.md`: qué se ha probado, con qué, el resultado por criterio y lo pendiente.

**No entra**

- Pantallas de P1 y P2: se añaden a la tabla cuando existan.
- Pruebas con usuarios (si se consigue una persona ciega para el ensayo, va en SPEC-016).
- Los criterios de nivel AAA.

## Criterios de aceptación

**Recorridos**

1. **Huésped, con la pantalla tapada.** Vincular, aceptar la privacidad, llegar al inicio, escanear la puerta y oír el aviso se completa sin mirar, con VoiceOver y con TalkBack.
2. **Personal, con lector de pantalla.** Abrir la ficha, hacer las dos capturas y cerrar se completa con TalkBack, usando la entrada manual donde haga falta.
3. **Solo con teclado.** Los dos recorridos anteriores se completan en un navegador de escritorio sin ratón, con la entrada manual en lugar de la cámara. El foco no se queda atrapado en ningún sitio.

**Perceptible**

4. **Texto alternativo.** Todos los iconos e imágenes con significado tienen texto; los decorativos no los lee el lector de pantalla.
5. **Contraste y color.** Texto con contraste 4,5:1 o más; iconos, bordes de controles e indicador de foco, 3:1 o más. Ningún estado se distingue solo por el color.
6. **Zoom y orientación.** Al 200 % y a 320 px de ancho, sin scroll horizontal ni texto cortado. La app respeta el tamaño de letra del sistema y funciona en vertical y en horizontal.

**Operable**

7. **Foco.** Visible en todos los controles, en el orden de la pantalla y nunca tapado. Al cambiar de ruta va al título; al cerrar un diálogo vuelve a donde estaba.
8. **Sin gestos.** Ninguna acción exige arrastrar, pellizcar o mover el móvil.
9. **Tamaño de los botones.** 44 px o más en las pantallas del huésped y 56 px o más en las del personal.
10. **Títulos.** Cada pantalla tiene un título de documento distinto y un `<h1>`.

**Comprensible**

11. **Errores.** Cada error de formulario dice qué ha pasado y cómo arreglarlo, está unido a su campo, se anuncia y no borra lo escrito.
12. **Coherente.** Privacidad y ayuda están en el mismo sitio en todas las pantallas del huésped; lo mismo se llama igual en toda la app.
13. **Código de estancia.** Se puede pegar y autocompletar, y no se vuelve a pedir una vez introducido.

**Robusto**

14. **Nombres y roles.** Todos los controles tienen nombre accesible. No hay ningún `div` o `span` que haga de botón.
15. **Cambios anunciados.** Lo que cambia sin que el usuario lo pida (un aviso, el estado de un ítem, un error) se anuncia sin mover el foco.
16. **Auditoría automática.** axe o Lighthouse no dan ningún error grave en ninguna pantalla P0, y el HTML no tiene ids duplicados.

**Por escrito**

17. **Informe.** `docs/accesibilidad.md` tiene:
    - una tabla de pantalla por forma de uso (VoiceOver, TalkBack, teclado, baja visión) con el resultado de cada cruce;
    - una tabla con cada criterio A y AA de WCAG 2.2 y su resultado: cumple, no aplica o pendiente;
    - la lista de lo pendiente, con el criterio que incumple.
18. **Lo que se puede decir.** El informe acaba con la frase exacta que se puede usar en el pitch: «cumple WCAG 2.2 AA» si no queda nada pendiente, o «revisado contra WCAG 2.2 AA, con estos pendientes» si queda algo.

## Contrato

No cambia el contrato. Puede tocar cualquier pantalla: avisa al owner si su spec sigue abierta.

## Notas

- Se puede empezar antes de que todo esté mergeado e ir pantalla a pantalla; por eso depende solo de las últimas.
- La lista oficial de criterios está en la [referencia rápida de WCAG 2.2](https://www.w3.org/WAI/WCAG22/quickref/); en su panel de filtros se dejan solo los niveles A y AA. Muchos no aplican aquí (no hay vídeo, ni audio grabado, ni límites de tiempo): se marcan «no aplica» y se sigue.
- Los seis criterios A y AA nuevos de la versión 2.2 son los que menos se conocen: foco no tapado (2.4.11), alternativas al arrastre (2.5.7), tamaño mínimo del objetivo (2.5.8), ayuda coherente (3.2.6), entrada redundante (3.3.7) y autenticación accesible (3.3.8).
- Los fallos más habituales: botones solo con icono y sin nombre, regiones `aria-live` que no anuncian, foco perdido tras navegar, y diálogos de los que no se puede salir con teclado.
- Las herramientas automáticas encuentran solo una parte de los fallos. Un informe limpio de axe no es cumplir la norma.
- `docs/accesibilidad.md` sirve también para el pitch: es la prueba de que se ha comprobado.

## Plan y tareas

- [ ] …
