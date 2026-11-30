# Specs de Mi Sitio

Todo el trabajo del MVP, troceado en specs que se cogen de una en una. Cada spec dice qué hay que construir y cómo se comprueba que está hecho; quien la coge la hace en su rama y entra a `develop` por PR. La entrega validada se promueve a `main`.

- **Cómo se trabaja:** [CONTRIBUTING.md](../CONTRIBUTING.md)
- **Lo que vale para todas:** [FUNDAMENTOS.md](FUNDAMENTOS.md)
- **Lo que comparten web, API y detector:** [CONTRATO.md](CONTRATO.md)
- **Para escribir una spec nueva:** [_plantilla.md](_plantilla.md)

## Qué puedo coger

```bash
node scripts/tablero.mjs --libres
```

Enseña las specs que se pueden coger ahora: las que no tiene nadie y cuyas dependencias ya están hechas en `develop`. Sin `--libres` enseña todas, con quién tiene cada una.

El estado no se apunta en este archivo, para que cuatro personas no lo editen a la vez. Una spec está **en curso** cuando existe su rama `spec/NNN-…`, y **hecha** cuando su archivo lo dice en `origin/develop`.

## Lista

### P0 · imprescindible

Sin esto no hay demo. Suman unas 52 horas estimadas.

| Spec | Área | Horas | Espera a |
| --- | --- | --- | --- |
| [001 · Esqueleto del repo](001-esqueleto.md) | infra | 2 | — |
| [002 · La web por HTTPS en un móvil](002-https-movil.md) | infra | 1,5 | 001 |
| [003 · API base: habitación, estancia y estado](003-api-base.md) | api | 3 | 001 |
| [004 · Motor de comparación](004-motor-comparacion.md) | api | 3 | 001 |
| [005 · API de intervenciones: entrada, salida y cierre](005-api-intervenciones.md) | api | 4 | 003, 004 |
| [006 · Textos de posición y avisos al huésped](006-textos-y-avisos.md) | api | 2,5 | 001 |
| [007 · Detector de objetos en el navegador](007-detector-objetos.md) | ia | 5 | 001 |
| [008 · Etiquetas QR: lector e imprimibles](008-etiquetas-qr.md) | web | 3,5 | 001 |
| [009 · Personal: ficha de la habitación](009-personal-ficha.md) | web-personal | 2,5 | 001 |
| [010 · Personal: captura de entrada](010-personal-captura-entrada.md) | web-personal | 3,5 | 001 |
| [011 · Personal: captura de salida y checklist](011-personal-captura-salida.md) | web-personal | 4 | 010 |
| [012 · Personal: confirmaciones, cambios justificados y cierre](012-personal-cierre.md) | web-personal | 3 | 011 |
| [013 · Huésped: vincular la estancia, consentimiento y privacidad](013-huesped-vincular-privacidad.md) | web-huesped | 3 | 001 |
| [014 · Huésped: escanear la puerta, estado y avisos por voz](014-huesped-puerta-avisos-voz.md) | web-huesped | 4 | 001 |
| [015 · Auditoría de accesibilidad: WCAG 2.2 AA](015-accesibilidad.md) | web | 4 | 012, 013, 014 |
| [016 · Demo: guion, habitación simulada y ensayo](016-demo.md) | demo | 4 | — |

### P1 · muy recomendable

Cada una añade una escena a la demo. Se cogen cuando el bucle P0 funcione de punta a punta.

| Spec | Área | Horas | Espera a |
| --- | --- | --- | --- |
| [017 · Huésped: «¿Qué hay aquí?» y «¿Dónde está…?»](017-huesped-que-hay-donde-esta.md) | web-huesped | 3 | 014 |
| [018 · Huésped: recorrido guiado](018-huesped-recorrido-guiado.md) | web-huesped | 3 | 014 |
| [019 · Huésped: perfil desde casa](019-huesped-perfil-desde-casa.md) | web-huesped | 4 | 003, 013 |
| [020 · Lo que deja el huésped manda: el perfil se actualiza solo](020-lo-que-deja-el-huesped-manda.md) | api | 3 | 005, 006, 019 |
| [021 · Zonas de paso: detección de obstáculos](021-zonas-de-paso-obstaculos.md) | web-personal | 2,5 | 007, 012 |
| [022 · Mantenimiento: sustituir un objeto y avisar](022-mantenimiento.md) | web-personal | 3 | 005, 012 |
| [023 · Check-out: guardar o borrar el perfil, y volver con él](023-checkout-perfil.md) | web-huesped | 3,5 | 005, 013 |
| [028 · Al huésped le llega por qué no se ha confirmado un objeto](028-motivos-al-huesped.md) | api | 2 | 005, 006 |
| [029 · Cambio de nombre y de logo: de Mi Sitio a MiSiX](029-nombre-misix.md) | web | 3 | — |

Las bases del reto piden enseñar tres cosas: cómo se registran las ubicaciones, cómo las recupera el personal tras limpiar y cómo se conservan para una futura estancia. P0 cubre las dos primeras. La tercera es la **023**: si solo da tiempo a una P1, que sea esa.

### P2 · extra

Son borradores: quien coja una la detalla antes de empezar.

| Spec | Área | Horas | Espera a |
| --- | --- | --- | --- |
| [024 · Nueva estancia: adaptar el perfil a otra habitación](024-nueva-estancia-espejo.md) | api | 4 | 019, 023 |
| [025 · Panel de gestión mínimo](025-panel-gestion.md) | web | 3 | 003 |
| [026 · Plano táctil de la habitación](026-plano-tactil.md) | web-huesped | 4 | 014 |
| [027 · Objetos no reconocidos: detector en el servidor](027-detector-servidor.md) | ia | 4 | 005, 007 |

## Orden

La **001** va la primera y sola: hasta que no esté en `develop`, lo demás no puede empezar. Mientras alguien la hace, el resto lee los fundamentos y el contrato y dice ya lo que no le encaje; cambiar el contrato el sábado por la tarde sale caro.

Después, las P0 se reparten en cuatro carriles que casi no se tocan. Nadie está atado a un carril, pero seguirlos evita pisarse.

```mermaid
flowchart LR
    S001["001 Esqueleto"]

    subgraph carril_api["API"]
        S003["003 API base"]
        S004["004 Comparación"]
        S006["006 Textos y avisos"]
        S005["005 Intervenciones"]
    end
    subgraph carril_ia["IA e infra"]
        S002["002 HTTPS móvil"]
        S007["007 Detector"]
        S008["008 Etiquetas QR"]
    end
    subgraph carril_personal["Personal"]
        S009["009 Ficha"]
        S010["010 Entrada"]
        S011["011 Salida"]
        S012["012 Cierre"]
    end
    subgraph carril_huesped["Huésped y demo"]
        S013["013 Vincular y privacidad"]
        S014["014 Puerta y avisos"]
        S015["015 Accesibilidad"]
        S016["016 Demo"]
    end

    S001 --> S003
    S001 --> S004
    S001 --> S006
    S003 --> S005
    S004 --> S005
    S001 --> S002
    S001 --> S007
    S001 --> S008
    S001 --> S009
    S001 --> S010
    S010 --> S011
    S011 --> S012
    S001 --> S013
    S001 --> S014
    S012 --> S015
    S013 --> S015
    S014 --> S015
```

| Carril | Specs | Horas |
| --- | --- | --- |
| API | 003, 004, 006, 005 | 12,5 |
| IA e infra | 002, 007, 008 | 10 |
| Personal | 009, 010, 011, 012 | 13 |
| Huésped y demo | 013, 014, 015, 016 | 15 |

Las pantallas no esperan a la API: se construyen contra el mock y el contrato, y se conectan cuando la API está. Por eso casi todas dependen solo de la 001; lo que conectan después está en el campo `integra_con` de cada spec.

La entrega es el **lunes 30 de noviembre a las 13:00**, con la subida hecha antes de las 11:00.
