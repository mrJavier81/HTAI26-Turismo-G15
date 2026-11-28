# Fotos de prueba del detector

Las usa el criterio 1 de [SPEC-007](../../specs/007-detector-objetos.md): con cinco fotos de cada objeto real de la demo, el detector tiene que acertar la clase en al menos cuatro.

## Qué fotos

- Cinco de cada objeto: `mando-1.jpg` … `mando-5.jpg`, y lo mismo con `telefono`, `botella`, `vaso`, `cepillo` y `libro`. El teléfono es un móvil, no un teléfono fijo.
- Una de un portátil, `portatil.jpg`, para el criterio 3: no tiene que salir nada.
- Dos con los seis objetos juntos, `juntos-1.jpg` y `juntos-2.jpg`, para el criterio 4: cada objeto, una vez.
- Cada objeto sobre una mesa, de frente, como se hará la captura, y con la luz que habrá en la demo. Mejor variar un poco: de cerca y de lejos, a un lado y en el centro, en vertical y en horizontal.
- **Sin personas** (ni caras ni manos) y sin nada que identifique a nadie: el repo es público y solo lleva datos ficticios.
- Que el lado mayor mida 1280 px o menos, para no llenar el repo, y sin metadatos.
- Lo que no sea de la demo y se pueda leer o reconocer (pantallas, fotos de personas), pixelado.

## Cómo se comprueba

1. Abre `/dev/detector` y pulsa «Subir fotos».
2. Elige todas las fotos de una vez.
3. Anota en la tabla «Resultados» de la spec cuántas de cada objeto aciertan. El objeto que no llegue a cuatro se anota allí y se cambia por otro en SPEC-016.
