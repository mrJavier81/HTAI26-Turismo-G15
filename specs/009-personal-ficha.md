---
id: SPEC-009
titulo: "Personal: ficha de la habitación"
estado: en curso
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

## Notas

- El nombre de la zona viene de `GET /habitaciones/{id}`; la ficha solo trae ids.
- Los iconos pueden ser emojis con un `aria-label` o SVG sencillos. Lo que importa es que se distingan y que tengan texto.

## Plan y tareas

- [ ] …
