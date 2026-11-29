---
id: SPEC-019
titulo: "Huésped: perfil desde casa"
estado: en curso
owner: saul
prioridad: P1
area: web-huesped
estimacion: 4h
depende_de: [SPEC-003, SPEC-013]
integra_con: [SPEC-005, SPEC-014]
casos_de_uso: [CU-16, CU-17, CU-18]
---

# SPEC-019 · Huésped: perfil desde casa

## Para qué

Es lo que piden las bases en primer lugar: que el huésped elija, al planificar su viaje, dónde estarán sus cosas. Lucía prepara su perfil en unos minutos: qué objetos le importan, cuáles son imprescindibles, dónde los quiere y qué caminos deben quedar libres. Es opcional; lo que deje después en la habitación seguirá mandando.

Incluye la parte de API, que es pequeña.

## Alcance

**Entra**

- API: `GET` y `PUT /estancias/{id}/perfil`.
- `/huesped/perfil`:
  - Lista de objetos sugeridos (las seis clases); se añaden y se quitan.
  - Por objeto: nivel, «lo necesito de noche» y dónde lo quiere (una zona y una de las nueve posiciones, o «donde lo deje»).
  - Un alias privado por objeto, que se guarda solo en el móvil.
  - Qué zonas de paso deben quedar despejadas.
  - Preferencias: avisar antes de limpiar y zonas «no tocar».
  - Resumen de lo que recibe el hotel.
- Antes de la primera intervención, los objetos del perfil con zona aparecen como objetos de la estancia, con esa referencia.

**No entra**

- Ubicaciones relativas («al alcance desde la cama») y su adaptación a otra habitación (SPEC-024).
- Que el perfil se actualice solo con lo que deja el huésped (SPEC-020).
- Plano táctil (SPEC-026).
- Objetos que no sean de las seis clases.

## Criterios de aceptación

1. **Leer y guardar.** `PUT /estancias/est-demo/perfil` guarda el perfil y `GET` lo devuelve igual. Solo con el código de la estancia.
2. **Niveles en la ficha.** Tras marcar el cepillo como imprescindible, la ficha de limpieza lo enseña como imprescindible.
3. **No tocar.** Tras marcar el escritorio como «no tocar», la ficha lo trae en `no_tocar`.
4. **Añadir un objeto.** Se añade un objeto, se elige nivel, zona y posición, y se guarda, todo con el lector de pantalla.
5. **Posición en palabras.** La posición se elige en una lista de nueve opciones con nombre, no sobre un dibujo.
6. **El alias no sale del móvil.** El alias «mi medicación» no aparece en ninguna petición (se ve en la pestaña de red) y sigue ahí al reabrir la app.
7. **Resumen.** La pantalla enseña lo que recibe el hotel: «6 objetos, 1 imprescindible, 2 zonas despejadas, avisar antes de limpiar».
8. **Punto de partida.** Con un perfil que pide la botella en la mesilla derecha, el estado del huésped la enseña ahí, «sin confirmar», antes de la primera intervención.
9. **Manda lo que deja.** Tras una captura de entrada que ve la botella en el escritorio, la referencia es el escritorio.

## Contrato

Implementa `GET` y `PUT /estancias/{id}/perfil` del [contrato, §6](CONTRATO.md#perfil-y-check-out--p1-y-p2). El tipo `Perfil` ya está en el contrato.

## Notas

- El alias se guarda en el dispositivo, asociado a la clase. Otras pantallas del huésped pueden usarlo para enseñarlo junto al nombre genérico.
- Guardar al cambiar cada campo evita un botón «Guardar» que se queda sin pulsar; anuncia «Guardado».

## Plan y tareas

- [ ] …
