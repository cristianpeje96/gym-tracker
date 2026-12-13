import { getDoc, getDocFromCache } from "firebase/firestore";
import {
  leerDocumento,
  confirmarEscritura,
  obtenerPendientes,
  suscribirPendientes,
} from "./firestoreOffline";

jest.mock("firebase/firestore", () => ({
  getDoc: jest.fn(),
  getDocFromCache: jest.fn(),
}));

const ref = { path: "planes/u1" };
const snapServidor = { id: "servidor" };
const snapCache = { id: "cache" };

// Promesa que se resuelve o rechaza cuando el test lo decide.
const promesaControlada = () => {
  let resolver;
  let rechazar;
  const promesa = new Promise((resolve, reject) => {
    resolver = resolve;
    rechazar = reject;
  });
  return { promesa, resolver, rechazar };
};

describe("leerDocumento", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test("con buena conexión devuelve lo que dice el servidor", async () => {
    getDoc.mockResolvedValue(snapServidor);

    await expect(leerDocumento(ref)).resolves.toBe(snapServidor);
    expect(getDocFromCache).not.toHaveBeenCalled();
  });

  test("con señal muy lenta usa la copia del dispositivo en vez de colgarse", async () => {
    getDoc.mockReturnValue(new Promise(() => {})); // el servidor nunca responde
    getDocFromCache.mockResolvedValue(snapCache);

    const lectura = leerDocumento(ref);
    jest.advanceTimersByTime(4000);

    await expect(lectura).resolves.toBe(snapCache);
  });

  test("sin conexión (error de red) usa la copia del dispositivo", async () => {
    getDoc.mockRejectedValue({ code: "unavailable" });
    getDocFromCache.mockResolvedValue(snapCache);

    await expect(leerDocumento(ref)).resolves.toBe(snapCache);
  });

  test("sin conexión y sin copia local lanza error (nunca inventa datos)", async () => {
    getDoc.mockRejectedValue({ code: "unavailable" });
    getDocFromCache.mockRejectedValue(new Error("sin copia"));

    await expect(leerDocumento(ref)).rejects.toThrow("sin copia");
  });

  test("un error de permisos no se oculta detrás de la copia local", async () => {
    getDoc.mockRejectedValue({ code: "permission-denied" });
    getDocFromCache.mockResolvedValue(snapCache);

    await expect(leerDocumento(ref)).rejects.toEqual({
      code: "permission-denied",
    });
    expect(getDocFromCache).not.toHaveBeenCalled();
  });
});

describe("confirmarEscritura", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    Object.defineProperty(navigator, "onLine", {
      value: true,
      configurable: true,
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test("con conexión espera la confirmación del servidor", async () => {
    const { promesa, resolver } = promesaControlada();

    const resultado = confirmarEscritura(promesa);
    resolver();

    await expect(resultado).resolves.toBe("servidor");
    expect(obtenerPendientes()).toBe(0);
  });

  test("con señal lenta la da por guardada en el dispositivo y cuenta el cambio pendiente", async () => {
    const { promesa, resolver } = promesaControlada();
    const avisos = [];
    const dejarDeEscuchar = suscribirPendientes((n) => avisos.push(n));

    const resultado = confirmarEscritura(promesa);
    jest.advanceTimersByTime(2500);

    await expect(resultado).resolves.toBe("local");
    expect(obtenerPendientes()).toBe(1);

    // Al volver la conexión el servidor la confirma y deja de estar pendiente.
    resolver();
    await promesa;
    await Promise.resolve();
    expect(obtenerPendientes()).toBe(0);
    expect(avisos).toEqual([1, 0]);

    dejarDeEscuchar();
  });

  test("si el navegador ya sabe que no hay red no espera nada", async () => {
    Object.defineProperty(navigator, "onLine", {
      value: false,
      configurable: true,
    });
    const { promesa, resolver } = promesaControlada();

    const resultado = confirmarEscritura(promesa);
    jest.advanceTimersByTime(0);

    await expect(resultado).resolves.toBe("local");
    resolver();
    await promesa;
  });

  test("si el servidor rechaza a tiempo, lanza el error", async () => {
    const { promesa, rechazar } = promesaControlada();

    const resultado = confirmarEscritura(promesa);
    rechazar(new Error("permiso denegado"));

    await expect(resultado).rejects.toThrow("permiso denegado");
    expect(obtenerPendientes()).toBe(0);
  });
});
