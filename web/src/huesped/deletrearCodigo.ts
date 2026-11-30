const NOMBRES: Readonly<Record<string, string>> = {
  A: "a",
  B: "be",
  C: "ce",
  D: "de",
  E: "e",
  F: "efe",
  G: "ge",
  H: "hache",
  J: "jota",
  K: "ka",
  L: "ele",
  M: "eme",
  N: "ene",
  P: "pe",
  Q: "cu",
  R: "erre",
  S: "ese",
  T: "te",
  U: "u",
  V: "uve",
  W: "uve doble",
  X: "equis",
  Y: "ye",
  Z: "zeta",
  "2": "dos",
  "3": "tres",
  "4": "cuatro",
  "5": "cinco",
  "6": "seis",
  "7": "siete",
  "8": "ocho",
  "9": "nueve",
  "-": "guion",
};

export function deletrearCodigo(codigo: string): string {
  return (
    Array.from(codigo, (caracter) => NOMBRES[caracter] ?? caracter).join(". ") +
    "."
  );
}
