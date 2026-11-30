# Contrato

Lo que comparten la web, la API y el detector: vocabulario, tipos, formato de las etiquetas, rutas y endpoints. Sirve para que cada uno trabaje contra este documento y contra [`datos/semilla.json`](../datos/semilla.json) sin esperar a que otro termine.

**Cómo se cambia.** En un PR pequeño que solo toque el contrato (y los tipos que lo copian), avisado en el grupo. Se revisa y se mergea antes que nada: los demás trabajan contra él. Si la API o la web no cumplen el contrato, es un bug.

## 1. Vocabulario

| Término | Qué es | En el código |
| --- | --- | --- |
| Habitación | La habitación del hotel, con su plano fijo | `habitacion` |
| Área | Parte de la habitación: dormitorio o baño. La propuesta a veces la llama «estancia»; aquí no, para no confundirla con la estancia del huésped | `area` |
| Zona | Punto de referencia con etiqueta, sobre un mueble fijo: mesilla, escritorio, lavabo | `zona` |
| Zona de paso | Camino que debe quedar libre | `paso` |
| Clase | Lo que reconoce el detector: mando, botella… Es también el nombre genérico que ve el hotel | `clase` |
| Objeto | Una cosa concreta que se sigue durante una estancia | `objeto` |
| Nivel | Imprescindible, importante o secundario | `nivel` |
| Posición | El tercio de la zona en el que está el objeto | `posicion` |
| Estancia | Los días que el huésped pasa en una habitación | `estancia` |
| Intervención | Una entrada del personal: captura de entrada, trabajo, captura de salida y cierre | `intervencion` |
| Referencia | Dónde debe estar cada objeto: lo último que dejó el huésped | campos `zona_id` y `posicion` del objeto |
| Checklist | Estado de cada objeto en la captura de salida, comparado con la referencia | `checklist` |
| Cambio justificado | Excepción de seguridad o higiene: retirado para lavar, apartado del paso… | `justificado` |
| Aviso | Frase para el huésped, lista para leer en voz alta | `aviso` |
| Perfil | Preferencias del huésped: qué objetos le importan y dónde los quiere | `perfil` |

## 2. Tipos

En notación TypeScript. `web/src/contrato/tipos.ts` y `api/app/contrato.py` los copian con los mismos nombres de campo. Las fechas son ISO 8601 con zona horaria.

```ts
type Rol = "huesped" | "recepcion" | "limpieza" | "mantenimiento";
type Nivel = "imprescindible" | "importante" | "secundario";
type ClaseObjeto = "mando" | "telefono" | "botella" | "vaso" | "cepillo" | "libro";
type ClaseObstaculo = "silla" | "maleta" | "mochila" | "bolso";

interface Posicion {
  lateral: "izquierda" | "centro" | "derecha";
  fondo: "delante" | "centro" | "detras";
}

// --- Habitación: fija, viene de la semilla ---

interface Habitacion {
  id: string;                 // "214"
  nombre: string;             // "Habitación 214"
  planta: string;
  tipo: string;
  descripcion_audio: string;
  zonas: Zona[];
  pasos: Paso[];
  riesgos: Riesgo[];
  recorrido: PasoRecorrido[];
}
interface Zona { id: string; nombre: string; articulo: "el" | "la"; area: "dormitorio" | "bano"; }
interface Paso { id: string; nombre: string; }
interface Riesgo { id: string; area: string; frase: string; }
interface PasoRecorrido { orden: number; texto: string; zona_id: string | null; riesgo_id: string | null; }

// --- Estancia y perfil ---

interface Estancia {
  id: string;
  habitacion_id: string;
  desde: string;              // "2026-12-03"
  hasta: string;
  estado: "reservada" | "activa" | "finalizada";
  consentimiento: null | { aceptado: boolean; guardar_perfil: boolean; fecha: string };
}
interface Perfil {
  objetos: ObjetoPerfil[];
  pasos_despejados: string[];                          // ids de paso
  preferencias: { avisar_antes: boolean; no_tocar: string[] };  // ids de zona
}
interface ObjetoPerfil {
  clase: ClaseObjeto;
  origen: "hotel" | "personal";
  nivel: Nivel;
  noche: boolean;
  zona_id: string | null;     // null = donde lo deje
  posicion: Posicion | null;
}

// --- Objetos de una estancia: la referencia y lo último que se sabe ---

interface ObjetoEstancia {
  id: string;
  clase: ClaseObjeto;
  origen: "hotel" | "personal";
  nivel: Nivel;
  noche: boolean;
  zona_id: string | null;     // referencia: dónde debe estar
  posicion: Posicion | null;
  cx: number | null;          // centro en la foto de referencia, de 0 a 1
  cy: number | null;
  texto: string | null;       // "mesilla derecha, delante a la izquierda"
  situacion: "sin_confirmar" | "en_su_sitio" | "no_estaba" | "retirado" | "no_disponible";
  nota: string | null;        // "retirado para lavar"
  confirmado_en: string | null;
  confirmado_por: Rol | null;
}

// --- Lo que manda el móvil tras analizar una foto ---

interface Deteccion {
  clase: ClaseObjeto | ClaseObstaculo;
  confianza: number;          // de 0 a 1
  posicion: Posicion;
  cx: number;                 // centro de la caja en la foto, de 0 a 1
  cy: number;
}

// --- Intervención y checklist ---

interface Intervencion {
  id: string;
  estancia_id: string;
  rol: "limpieza" | "mantenimiento";
  fase: "entrada" | "salida" | "cerrada";
  zonas: string[];            // zonas que cubre; limpieza, todas
  zonas_capturadas: string[]; // en la fase actual
  iniciada_en: string;
  cerrada_en: string | null;
}
type Motivo = "retirado_para_lavar" | "colgado_guardado" | "apartado_del_paso" | "en_reparacion" | "sustituido";

interface ItemChecklist {
  objeto_id: string;
  clase: ClaseObjeto;
  origen: "hotel" | "personal";
  nivel: "imprescindible" | "importante";              // los secundarios no salen
  esperado: { zona_id: string; posicion: Posicion; texto: string };
  estado: "pendiente" | "ok" | "movido" | "falta" | "hecho" | "justificado";
  visto: null | { zona_id: string; posicion: Posicion; texto: string };
  instruccion: string | null; // "Mando: está en el escritorio. Va en la mesilla derecha, delante a la izquierda."
  motivo: Motivo | null;
  nueva_zona_id: string | null;
  nota: string | null;        // "vuelve mañana": la que se mandó con la confirmación (SPEC-022)
}
interface PasoChecklist {
  paso_id: string;
  nombre: string;
  estado: "pendiente" | "despejado" | "obstaculo";
  obstaculos: ClaseObstaculo[];
  instruccion: string | null; // "Hay una silla en el paso de la cama al baño. Apártala y repite la foto." (SPEC-021)
}
interface Checklist {
  intervencion: Intervencion;
  items: ItemChecklist[];
  pasos: PasoChecklist[];
  puede_cerrar: boolean;
  bloqueos: string[];         // frases: "Falta confirmar la botella (imprescindible)"
  requiere_motivo: string[];  // objeto_id de importantes sin resolver
}

// --- Avisos al huésped ---

interface Aviso {
  id: string;
  estancia_id: string;
  fecha: string;
  tipo: "intervencion_cerrada" | "perfil_actualizado" | "entrada_prevista";
  texto: string;              // listo para leer en voz alta
  se_puede_deshacer: boolean;
}
```

## 3. Etiquetas QR

Cada etiqueta lleva una URL de la propia web. Así se puede leer desde la app o con la cámara del sistema.

| Etiqueta | Contenido |
| --- | --- |
| Puerta | `https://<host>/q/214/puerta` |
| Zona | `https://<host>/q/214/zona/mesilla-derecha` |
| Zona de paso | `https://<host>/q/214/paso/cama-bano` |

El lector solo mira la ruta (`/q/<habitacion>/<tipo>[/<id>]`), no el host: las etiquetas impresas siguen valiendo aunque cambie el dominio.

## 4. Posición por tercios

La foto se hace de frente a la zona, con toda la superficie dentro del encuadre. `cx` y `cy` son el centro de la caja del objeto, de 0 a 1, con el origen arriba a la izquierda de la foto.

| | `cx < 1/3` | `1/3 ≤ cx < 2/3` | `cx ≥ 2/3` |
| --- | --- | --- | --- |
| **`cy < 1/3`** (lejos) | detrás a la izquierda | detrás, en el centro | detrás a la derecha |
| **`1/3 ≤ cy < 2/3`** | a la izquierda | en el centro | a la derecha |
| **`cy ≥ 2/3`** (cerca) | delante a la izquierda | delante, en el centro | delante a la derecha |

La frase completa es zona, coma, posición: «mesilla derecha, delante a la izquierda».

**Mismo sitio.** Dos posiciones son el mismo sitio si están en la misma zona y, además, en el mismo tercio o con los centros a 0,15 o menos de distancia. La tolerancia evita falsos «movido» cuando un objeto cae justo en la frontera entre dos tercios.

## 5. Rutas de la web

| Ruta | Pantalla | Spec |
| --- | --- | --- |
| `/` | Selector de rol | 001 |
| `/q/:habitacion/puerta`, `/q/:habitacion/zona/:id`, `/q/:habitacion/paso/:id` | Entrada desde un QR leído con la cámara del sistema; redirige según el rol | 008 |
| `/huesped/vincular` | Introducir el código de estancia | 013 |
| `/huesped/privacidad` | Qué se guarda, consentimiento y borrado | 013 |
| `/huesped` | Inicio del huésped: estado y avisos | 014 |
| `/huesped/objetos` | «¿Qué hay aquí?» y «¿Dónde está…?» | 017 |
| `/huesped/recorrido` | Recorrido guiado | 018 |
| `/huesped/perfil` | Perfil desde casa | 019 |
| `/huesped/checkout` | Check-out | 023 |
| `/personal` | Acceso del personal: escanear la puerta | 009 |
| `/personal/habitacion/:habitacion` | Ficha de la habitación | 009 |
| `/personal/intervencion/:id/entrada` | Captura de entrada | 010 |
| `/personal/intervencion/:id/salida` | Captura de salida y checklist | 011 |
| `/personal/intervencion/:id/cierre` | Confirmaciones y cierre | 012 |
| `/gestion` | Panel de recepción | 025 |
| `/dev/camara`, `/dev/qr`, `/dev/etiquetas`, `/dev/detector` | Bancos de pruebas | 002, 008, 007 |

## 6. API

JSON en las dos direcciones. Los errores llevan `{ "detail": "frase legible" }` y el código HTTP que toque.

**Quién llama.** No hay login en la demo:

- El personal manda `X-Rol: limpieza`, `mantenimiento` o `recepcion`.
- El huésped manda `X-Rol: huesped` y `X-Codigo-Estancia: 214001`.
- Sin `X-Rol`, 401. Con un rol que no puede usar el endpoint, o con un código que no es el de esa estancia, 403.

### Habitación y estancia · SPEC-003

| Método y ruta | Quién | Devuelve |
| --- | --- | --- |
| `GET /salud` | Cualquiera | `{ "estado": "ok" }` |
| `GET /habitaciones/{habitacion_id}` | Cualquiera | `Habitacion` |
| `POST /estancias/vincular` con `{ "codigo": "214001" }` | Huésped | `{ estancia: Estancia, habitacion: Habitacion }`. 404 si el código no existe; 410 si la estancia ha finalizado |
| `GET /estancias/{id}/estado` | Huésped | `Estado` |
| `PUT /estancias/{id}/consentimiento` con `{ "aceptado": true, "guardar_perfil": false }` | Huésped | `Estancia` |
| `DELETE /estancias/{id}/datos` | Huésped | 204. Borra perfil, objetos personales y avisos |
| `GET /habitaciones/{habitacion_id}/ficha` | Personal | `Ficha`, filtrada por rol |
| `POST /dev/reiniciar` | Cualquiera | 204. Devuelve todo a la semilla, para ensayar |

```ts
interface Estado {
  estancia_id: string;
  habitacion_id: string;
  resumen_voz: string;        // "Habitación 214. Revisada hoy a las 11:42. Todo en su sitio."
  ultima_intervencion: null | { rol: Rol; cerrada_en: string; todo_en_su_sitio: boolean };
  objetos: ObjetoEstancia[];
  frases_objeto: Record<string, string>;  // objeto_id → "El mando está en la mesilla derecha, delante a la izquierda. Confirmado hoy a las 11:42."
  frases_zona: Record<string, string>;    // zona_id → "Mesilla derecha: mando y botella."
}
interface Ficha {
  habitacion_id: string;
  estancia_id: string | null; // null = la habitación no tiene Mi Sitio activo
  insignias: { imprescindibles: number; pasos_despejados: number; avisar_antes: boolean };
  objetos: ObjetoEstancia[];  // filtrados por rol, ver §7
  pasos: Paso[];
  no_tocar: string[];         // ids de zona
  intervencion_abierta: Intervencion | null;
}
```

### Intervenciones · SPEC-005

Solo limpieza y mantenimiento.

| Método y ruta | Cuerpo | Devuelve |
| --- | --- | --- |
| `POST /estancias/{id}/intervenciones` | `{ "zonas": ["mesilla-derecha"] }` u objeto vacío para todas | 201 `Intervencion`. Si ya hay una abierta, 200 con esa |
| `PUT /intervenciones/{id}/entrada/{zona_id}` | `{ "detecciones": Deteccion[] }` | `Intervencion`. Repetirlo sustituye lo anterior |
| `POST /intervenciones/{id}/entrada/fijar` | — | `Checklist` con todo pendiente. 409 si quedan zonas sin capturar |
| `PUT /intervenciones/{id}/salida/{zona_id}` | `{ "detecciones": Deteccion[] }` | `Checklist` |
| `PUT /intervenciones/{id}/pasos/{paso_id}` | `{ "despejado": true, "obstaculos": [] }` | `Checklist` |
| `POST /intervenciones/{id}/confirmaciones` | `{ "objeto_id": "…", "tipo": "hecho" }` o `{ "objeto_id": "…", "tipo": "justificado", "motivo": Motivo, "nueva_zona_id": null }`, con `"nota": "vuelve mañana"` si hace falta | `Checklist` |
| `GET /intervenciones/{id}/checklist` | — | `Checklist` |
| `POST /intervenciones/{id}/cerrar` | `{ "motivos": { "<objeto_id>": "frase" } }` | `{ intervencion: Intervencion, aviso: Aviso }`. 409 con `{ detail, bloqueos }` si no se puede cerrar |

Ningún endpoint acepta imágenes. Los cuerpos rechazan campos que no estén en el contrato.

La `nota` de una confirmación `justificado` es opcional y tiene 80 caracteres como mucho. Acompaña a `en_reparacion` («vuelve mañana») y es la única frase del personal que oye el huésped, en el aviso de cierre: no lleva nombres ni nada sobre la persona. Vuelve en el `ItemChecklist` para que se pueda repasar antes de cerrar (SPEC-022).

### Avisos · SPEC-006

| Método y ruta | Quién | Devuelve |
| --- | --- | --- |
| `GET /estancias/{id}/avisos?desde=<fecha ISO>` | Huésped | `Aviso[]`, del más antiguo al más reciente. Sin `desde`, todos |

### Perfil y check-out · P1 y P2

| Método y ruta | Devuelve | Spec |
| --- | --- | --- |
| `GET /estancias/{id}/perfil` | `Perfil` | 019 |
| `PUT /estancias/{id}/perfil` con `Perfil` | `Perfil` | 019 |
| `POST /avisos/{id}/deshacer` | `Aviso[]` actualizados | 020 |
| `POST /estancias/{id}/checkout` con `{ "perfil": "guardar" }` o `"borrar"` | `{ "codigo_perfil": "MS-7K2P9D" }` o `null` | 023 |
| `POST /estancias/{id}/perfil/cargar` con `{ "codigo_perfil": "MS-7K2P9D" }` | `Perfil` | 023 |

### Recepción · SPEC-025

Solo `X-Rol: recepcion`. Con otro rol, 403.

| Método y ruta | Devuelve |
| --- | --- |
| `POST /estancias` con `{ "habitacion_id": "214", "desde": "2026-12-03", "hasta": "2026-12-06" }` | 201 `RespuestaCrearEstancia`, con la estancia `reservada` y un código de seis cifras que no usa otra estancia. 404 si la habitación no existe; 422 si las fechas no son `AAAA-MM-DD` o `hasta` va antes que `desde` |
| `GET /estancias` | `ResumenEstancia[]`, de la más reciente a la más antigua por `desde` |

```ts
interface RespuestaCrearEstancia { estancia: Estancia; codigo: string; }
interface ObjetosPorNivel { imprescindible: number; importante: number; secundario: number; }
interface ResumenEstancia {
  estancia: Estancia;
  codigo: string;
  ultima_intervencion: UltimaIntervencion | null;
  objetos: ObjetosPorNivel;   // cuántos, sin alias ni posición
  avisos: number;             // cuántos ha recibido el huésped, sin su texto
}
```

## 7. Qué ve cada rol

La API filtra antes de responder; no vale con esconderlo en la pantalla.

| Rol | Ve | No ve |
| --- | --- | --- |
| Huésped | Su estancia, su perfil, sus objetos, sus avisos | Nada de otras estancias |
| Recepción | Habitación, fechas, estado y código de cada estancia; la última intervención; cuántos objetos por nivel y cuántos avisos | El alias que el huésped da a sus objetos (no sale de su móvil), el perfil, la posición de los objetos y el texto de los avisos |
| Limpieza | Zonas, objetos con clase, nivel y posición, zonas de paso, «no tocar» | Nombre y código del huésped, motivo, perfil completo |
| Mantenimiento | Objetos del hotel y zonas de paso. Los personales llegan solo con `origen`, `zona_id` y `situacion`, para pintarlos como «no tocar» | Lo mismo que limpieza, y la clase, el nivel y la posición de los objetos personales |

Ninguna respuesta lleva nombre de persona, tipo de discapacidad ni dato de salud: no existen en el modelo.

## 8. Datos de la demo

[`datos/semilla.json`](../datos/semilla.json) es la única fuente. La API la carga al arrancar y el mock de la web la importa.

| | |
| --- | --- |
| Habitación | 214, con cuatro zonas (mesilla derecha, mesilla izquierda, escritorio, lavabo) y dos zonas de paso |
| Objetos del hotel | Mando en la mesilla derecha, teléfono en el escritorio, vaso en el lavabo |
| Estancia `est-demo` | Código `214001`, activa. Su perfil solo trae niveles: botella imprescindible y de noche, cepillo importante, libro secundario |
| Estancia `est-vuelta` | Código `214002`, reservada y sin perfil. Para enseñar la vuelta del huésped (SPEC-023) |

Antes de la primera intervención, los objetos de la estancia son los del hotel en su sitio por defecto, con `situacion: "sin_confirmar"`. Los personales aparecen cuando la captura de entrada los ve.
