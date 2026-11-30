import { expect, it } from "vitest";
import { deletrearCodigo } from "./deletrearCodigo";

it("separa vocales, consonantes y cifras con nombres pronunciables", () => {
  expect(deletrearCodigo("MS-BEA22Z")).toBe(
    "eme. ese. guion. be. e. a. dos. dos. zeta.",
  );
});
