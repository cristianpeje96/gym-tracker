import { getDoc, getDocFromCache, setDoc } from "firebase/firestore";
import { planService } from "./planService";

jest.mock("firebase/firestore", () => ({
  doc: jest.fn(() => ({ path: "planes/u1" })),
  getDoc: jest.fn(),
  getDocFromCache: jest.fn(),
  setDoc: jest.fn(() => Promise.resolve()),
}));
jest.mock("../firebase/firebase", () => ({ db: {} }));

const planGuardado = {
  dias: [
    {
      nombre: "Torso",
      ejercicios: [{ nombre: "Press banca", series: 4, reps: 8, carga: 40 }],
    },
    { nombre: "Pierna", ejercicios: [] },
  ],
  diaActualIndice: 0,
};

const snapshotConPlan = {
  exists: () => true,
  data: () => planGuardado,
};

describe("planService sin conexión", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setDoc.mockImplementation(() => Promise.resolve());
    // Los errores que provoca la prueba a propósito no deben ensuciar la salida.
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    console.error.mockRestore();
  });

  test("lee el plan real desde la copia del dispositivo cuando no hay conexión", async () => {
    getDoc.mockRejectedValue({ code: "unavailable" });
    getDocFromCache.mockResolvedValue(snapshotConPlan);

    const plan = await planService.obtenerPlan("u1");

    expect(plan.sinCargar).toBeUndefined();
    expect(plan.dias[0].nombre).toBe("Torso");
  });

  test("si no se pudo leer el plan de ningún lado, lo marca como 'sinCargar'", async () => {
    getDoc.mockRejectedValue({ code: "unavailable" });
    getDocFromCache.mockRejectedValue(new Error("sin copia"));

    const plan = await planService.obtenerPlan("u1");

    expect(plan.sinCargar).toBe(true);
  });

  test("NUNCA guarda encima del plan real cuando el plan no se pudo cargar", async () => {
    const planDeEjemplo = { dias: [{ nombre: "", ejercicios: [] }], diaActualIndice: 0, sinCargar: true };

    const resultados = await Promise.all([
      planService.agregarDia("u1", planDeEjemplo),
      planService.quitarDia("u1", planDeEjemplo, 0),
      planService.renombrarDia("u1", planDeEjemplo, 0, "X"),
      planService.agregarEjercicioADia("u1", planDeEjemplo, 0, { nombre: "Y" }),
      planService.quitarEjercicioDeDia("u1", planDeEjemplo, 0, 0),
      planService.registrarSesionEnPlan("u1", planDeEjemplo, 0, {}, 0),
    ]);

    resultados.forEach((r) => expect(r.success).toBe(false));
    expect(setDoc).not.toHaveBeenCalled();
  });

  test("al guardar un plan válido no escribe la marca interna 'sinCargar'", async () => {
    await planService.agregarEjercicioADia("u1", planGuardado, 1, {
      nombre: "Sentadilla",
    });

    expect(setDoc).toHaveBeenCalledTimes(1);
    const datosGuardados = setDoc.mock.calls[0][1];
    expect(datosGuardados).not.toHaveProperty("sinCargar");
    expect(datosGuardados.dias[1].ejercicios[0].nombre).toBe("Sentadilla");
  });

  test("registrarSesionEnPlan actualiza varios ejercicios y avanza el día en UNA escritura", async () => {
    const resultado = await planService.registrarSesionEnPlan(
      "u1",
      planGuardado,
      0,
      { "Press banca": { series: 4, reps: 10, carga: 42.5 } },
      1,
    );

    expect(resultado.success).toBe(true);
    expect(setDoc).toHaveBeenCalledTimes(1);
    const guardado = setDoc.mock.calls[0][1];
    expect(guardado.dias[0].ejercicios[0]).toMatchObject({
      nombre: "Press banca",
      reps: 10,
      carga: 42.5,
    });
    expect(guardado.diaActualIndice).toBe(1);
  });
});
