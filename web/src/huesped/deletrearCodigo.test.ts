import { expect, it } from "vitest";
import { deletrearCodigo } from "./deletrearCodigo";

it("da el nombre en español de todos los caracteres admitidos", () => {
  expect(deletrearCodigo("23456789ABCDEFGHJKLMNPQRSTUVWXYZ-")).toEqual([
    "dos",
    "tres",
    "cuatro",
    "cinco",
    "seis",
    "siete",
    "ocho",
    "nueve",
    "a",
    "be",
    "ce",
    "de",
    "e",
    "efe",
    "ge",
    "hache",
    "jota",
    "ka",
    "ele",
    "eme",
    "ene",
    "pe",
    "cu",
    "erre",
    "ese",
    "te",
    "u",
    "uve",
    "uve doble",
    "equis",
    "i griega",
    "zeta",
    "guion",
  ]);
});

it("mantiene el orden al alternar letras y cifras, incluidas las repetidas", () => {
  expect(deletrearCodigo("MS-Y2E33Y")).toEqual([
    "eme",
    "ese",
    "guion",
    "i griega",
    "dos",
    "e",
    "tres",
    "tres",
    "i griega",
  ]);
});
