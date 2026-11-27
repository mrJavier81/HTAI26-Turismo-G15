---
id: SPEC-024
titulo: "Nueva estancia: adaptar el perfil a otra habitación"
estado: borrador
owner: —
prioridad: P2
area: api
estimacion: 4h
depende_de: [SPEC-019, SPEC-023]
integra_con: []
casos_de_uso: [CU-54, CU-55]
---

# SPEC-024 · Nueva estancia: adaptar el perfil a otra habitación

> **Borrador.** Antes de cogerla, quien la coja completa el alcance y los criterios y los pasa por el grupo.

## Para qué

Lucía vuelve y le toca una habitación distinta, con la cama orientada al revés. Su perfil no dice «mesilla derecha», sino «al alcance desde la cama, por el lado del que me levanto»; el sistema lo traduce a la habitación nueva y solo pregunta lo que no puede resolver.

Es la última escena del guion de la propuesta.

## Alcance

**Entra**

- Una segunda habitación en la semilla, en espejo respecto a la 214.
- Un ancla relativa por zona («lado de la cama más cercano al baño», «a la derecha del lavabo») para poder traducir.
- Al cargar un perfil en una habitación distinta, traducir cada objeto a la zona con la misma ancla.
- Devolver las dudas cuando no hay zona equivalente, y una pantalla para resolverlas.

**No entra**

- Habitaciones de otro tipo, con muebles distintos.
- Dos huéspedes con perfiles distintos en la misma habitación.

## Criterios de aceptación

Por detallar. Como mínimo:

1. Un objeto en la mesilla derecha de la 214 pasa a la mesilla izquierda de la habitación en espejo.
2. Un objeto cuya zona no tiene equivalente genera una pregunta, y no se coloca solo.
3. La respuesta a la pregunta se guarda en el perfil de esa estancia.

## Contrato

Amplía `Zona` con un ancla relativa y `POST /estancias/{id}/perfil/cargar` con la lista de dudas. Cambio de contrato, en PR aparte.

## Notas

- La semilla solo trae la 214; la habitación en espejo se añade aquí.

## Plan y tareas

- [ ] …
