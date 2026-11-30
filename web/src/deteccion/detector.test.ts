import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// onnxruntime-web no corre en las pruebas: se simula la creación de la sesión.
const crear = vi.fn();
vi.mock("onnxruntime-web/wasm", () => ({
  env: { wasm: {} },
  InferenceSession: { create: (...args: unknown[]) => crear(...args) },
  Tensor: class {},
}));
vi.mock("onnxruntime-web/ort-wasm-simd-threaded.wasm?url", () => ({
  default: "/assets/ort.wasm",
}));

const { anunciar } = vi.hoisted(() => ({ anunciar: vi.fn() }));
vi.mock("../voz/anunciar", () => ({ anunciar }));

// Cada prueba importa el detector en frío (`vi.resetModules`): con toda la
// suite en paralelo, esa importación puede pasar de los 5 s por defecto.
describe("cargarDetector", { timeout: 20_000 }, () => {
  beforeEach(() => {
    vi.resetModules(); // cada prueba empieza sin modelo cargado
    crear.mockReset();
    anunciar.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("anuncia «Cargando el detector» y carga el modelo de la propia web", async () => {
    crear.mockResolvedValue({});
    const { cargarDetector, URL_MODELO } = await import("./detector");

    await cargarDetector();

    expect(anunciar).toHaveBeenCalledWith("Cargando el detector");
    expect(crear).toHaveBeenCalledWith(URL_MODELO, expect.anything());
    expect(URL_MODELO).toMatch(/^\/.*modelos\/yolo26n\.onnx$/);
  });

  it("carga el modelo una sola vez aunque se pida varias", async () => {
    crear.mockResolvedValue({});
    const { cargarDetector } = await import("./detector");

    await Promise.all([cargarDetector(), cargarDetector()]);
    await cargarDetector();

    expect(crear).toHaveBeenCalledTimes(1);
    expect(anunciar).toHaveBeenCalledTimes(1);
  });

  it("si el modelo no carga, lo anuncia y falla con un ErrorDetector (criterio 9)", async () => {
    crear.mockRejectedValue(new Error("404"));
    const { cargarDetector, ErrorDetector } = await import("./detector");

    const error = await cargarDetector().catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ErrorDetector);
    expect(error).toMatchObject({ motivo: "carga" });
    expect((error as Error).message).toMatch(
      /No se ha podido cargar el detector/,
    );
    expect(anunciar).toHaveBeenLastCalledWith((error as Error).message);
  });

  it("después de un fallo, la siguiente llamada lo vuelve a intentar", async () => {
    crear.mockRejectedValueOnce(new Error("sin red")).mockResolvedValueOnce({});
    const { cargarDetector } = await import("./detector");

    await expect(cargarDetector()).rejects.toThrow();
    await expect(cargarDetector()).resolves.toBeUndefined();
    expect(crear).toHaveBeenCalledTimes(2);
  });

  it("no carga nada hasta que se pide", async () => {
    await import("./detector");

    expect(crear).not.toHaveBeenCalled();
    expect(anunciar).not.toHaveBeenCalled();
  });
});

describe("detectar", () => {
  beforeEach(() => {
    vi.resetModules();
    crear.mockReset();
    anunciar.mockReset();
  });

  it("anuncia «Analizando la foto» y, si la foto no se puede abrir, falla con un ErrorDetector", async () => {
    crear.mockResolvedValue({
      inputNames: ["images"],
      outputNames: ["output0"],
    });
    const { detectar, ErrorDetector } = await import("./detector");
    // jsdom no abre imágenes: se simula que la foto no se puede decodificar.
    const revocar = vi.fn();
    vi.stubGlobal("URL", {
      createObjectURL: () => "blob:foto",
      revokeObjectURL: revocar,
    });
    Object.defineProperty(HTMLImageElement.prototype, "decode", {
      configurable: true,
      value: () => Promise.reject(new Error("no es una imagen")),
    });

    try {
      const error = await detectar(new Blob(["no es una foto"])).catch(
        (e: unknown) => e,
      );

      expect(anunciar).toHaveBeenCalledWith("Analizando la foto");
      expect(error).toBeInstanceOf(ErrorDetector);
      expect(error).toMatchObject({ motivo: "analisis" });
      expect(anunciar).toHaveBeenLastCalledWith((error as Error).message);
      expect(revocar).toHaveBeenCalledWith("blob:foto");
    } finally {
      vi.unstubAllGlobals();
      delete (HTMLImageElement.prototype as { decode?: unknown }).decode;
    }
  });
});
