// Las clases de COCO que usa el detector y su nombre en el contrato.
//
// El modelo devuelve el índice de la clase en COCO (0 a 79). Solo nos quedamos
// con seis objetos y cuatro obstáculos; lo demás (personas, portátiles…) se
// descarta antes de nada (SPEC-007, criterio 3).

import type { ClaseObjeto, ClaseObstaculo } from "../contrato/tipos";

export type ClaseDetectable = ClaseObjeto | ClaseObstaculo;

/** Los 80 nombres de COCO, en el orden en que los numera el modelo. */
export const NOMBRES_COCO = [
  "person",
  "bicycle",
  "car",
  "motorcycle",
  "airplane",
  "bus",
  "train",
  "truck",
  "boat",
  "traffic light",
  "fire hydrant",
  "stop sign",
  "parking meter",
  "bench",
  "bird",
  "cat",
  "dog",
  "horse",
  "sheep",
  "cow",
  "elephant",
  "bear",
  "zebra",
  "giraffe",
  "backpack",
  "umbrella",
  "handbag",
  "tie",
  "suitcase",
  "frisbee",
  "skis",
  "snowboard",
  "sports ball",
  "kite",
  "baseball bat",
  "baseball glove",
  "skateboard",
  "surfboard",
  "tennis racket",
  "bottle",
  "wine glass",
  "cup",
  "fork",
  "knife",
  "spoon",
  "bowl",
  "banana",
  "apple",
  "sandwich",
  "orange",
  "broccoli",
  "carrot",
  "hot dog",
  "pizza",
  "donut",
  "cake",
  "chair",
  "couch",
  "potted plant",
  "bed",
  "dining table",
  "toilet",
  "tv",
  "laptop",
  "mouse",
  "remote",
  "keyboard",
  "cell phone",
  "microwave",
  "oven",
  "toaster",
  "sink",
  "refrigerator",
  "book",
  "clock",
  "vase",
  "scissors",
  "teddy bear",
  "hair drier",
  "toothbrush",
] as const;

export type NombreCoco = (typeof NOMBRES_COCO)[number];

/** La tabla de la spec: nombre en COCO → nuestra clase. */
export const COCO_A_CLASE: Partial<Record<NombreCoco, ClaseDetectable>> = {
  remote: "mando",
  "cell phone": "telefono",
  bottle: "botella",
  cup: "vaso",
  toothbrush: "cepillo",
  book: "libro",
  chair: "silla",
  suitcase: "maleta",
  backpack: "mochila",
  handbag: "bolso",
};

/** Por índice de COCO, nuestra clase; `undefined` si no es una de las nuestras. */
const POR_INDICE: (ClaseDetectable | undefined)[] = NOMBRES_COCO.map(
  (nombre) => COCO_A_CLASE[nombre],
);

/** Nuestra clase para el índice de COCO que da el modelo, o `null` si no la usamos. */
export function claseDeIndiceCoco(indice: number): ClaseDetectable | null {
  return POR_INDICE[indice] ?? null;
}
