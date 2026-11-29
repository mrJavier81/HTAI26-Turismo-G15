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

Decisiones que la spec no fijaba:

- **Una entrada por clase.** El perfil no repite clase (el alias va por clase). `zona_id` y `posicion` van juntos: los dos o ninguno.
- **El `origen` lo pone la web:** `hotel` si la habitación ya trae un objeto de esa clase en el estado, `personal` si no.
- **«Antes de la primera intervención»** es que la estancia no tiene ninguna intervención, ni abierta. Entonces, al guardar el perfil, los objetos de la estancia se rehacen: los del hotel van a la zona del perfil si la pide, y los personales con zona aparecen ahí, `sin_confirmar`.
- **Después de la primera intervención** el perfil no mueve nada (manda lo que deja), pero sí actualiza el nivel y la noche de los objetos de esa clase. Si no, el criterio 2 solo se cumpliría antes de la primera limpieza.
- **Al elegir una zona se propone «En el centro»** como posición, a la vista en su lista, para que el perfil guardado siempre lleve zona y posición juntas.
- **El resumen es una lista de datos** (`<dl>`: «Objetos: 6», «Imprescindibles: 1»…), no una frase: el tipo `Perfil` no trae resumen y añadirlo sería cambiar el contrato.
- **Pendiente fuera de este PR:** el §8 de `CONTRATO.md` dice que los personales solo aparecen con la captura de entrada; con esta spec, también los del perfil con zona. Se corrige en un PR de contrato aparte.

Tareas:

- [x] **API, lógica pura** (`dominio/perfil.py` y `dominio/estancia.py`): validar el perfil (clases sin repetir, zonas y pasos que existen, zona y posición juntas) con errores en frase; `objetos_iniciales` con los objetos del perfil que tienen zona; aplicar nivel y noche a los objetos existentes. Pruebas de cada caso. Criterios 8 y 9 (`fijar_referencia` ya mueve la botella al escritorio: se cubre con una prueba).
- [x] **API, rutas:** `GET` y `PUT /estancias/{id}/perfil` con `EstanciaDelHuesped`. Pruebas: guardar y leer igual, 403 sin código o con otro, 401 sin rol, 422 con perfil inválido, la ficha de limpieza trae el cepillo imprescindible y el escritorio en `no_tocar`, el estado enseña la botella en la mesilla derecha. Criterios 1, 2, 3, 8 y 9.
- [x] **Mock de la web:** `perfil` y `guardarPerfil` en `api/mock.ts`, con el mismo efecto sobre los objetos. Pruebas en `mock.test.ts`.
- [x] **Alias en el dispositivo** (`huesped/alias.ts`): leer y guardar por clase; se borra con `olvidarHuesped`. Pruebas.
- [x] **Lógica de la pantalla** (`huesped/perfil.ts`): añadir y quitar objetos, origen, los nueve nombres de posición (los de `personal/captura.ts`), cuentas del resumen. Pruebas.
- [x] **Pantalla `/huesped/perfil`:** lista de objetos con, por cada uno, nivel (radios), «lo necesito de noche» (casilla), zona (select con «Donde lo deje») y posición (select de nueve opciones con nombre), alias y «Quitar»; «Añadir» para las clases que faltan; zonas de paso despejadas y «no tocar» como casillas; «Avisar antes de limpiar». Guarda al cambiar cada campo y anuncia «Guardado» o el error sin perder lo elegido. Resumen al final. Enlace desde el inicio del huésped. Pruebas de componente: el alias no va en el cuerpo del `PUT` (criterio 6), el resumen (criterio 7), la posición en `<select>` de nueve (criterio 5).
- [x] **Auditoría:** añadir `/huesped/perfil` a `scripts/auditar-a11y.mjs` (axe y teclado). Criterio 4 con teclado; con lector de pantalla y en el móvil, a mano.
- [ ] Pruebas, lint y build; repasar criterios.
