import { act, renderHook, waitFor } from "@testing-library/react";
import { EntrenamientoProvider, useEntrenamiento } from "./EntrenamientoContext";

const mockUsuario = { uid: "u1" };

jest.mock("../hooks/useAuth", () => ({
  useAuth: () => ({ user: mockUsuario }),
}));
jest.mock("../services/entrenamientoService", () => ({
  entrenamientoService: {
    obtenerHistorial: jest.fn(() => Promise.resolve([])),
    guardarSesion: jest.fn(),
  },
}));

const CLAVE = "gladiador.sesionEnCurso.u1";
const montar = () =>
  renderHook(() => useEntrenamiento(), { wrapper: EntrenamientoProvider });

describe("Sesión en curso guardada en el dispositivo", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test("sobrevive a cerrar y reabrir la app, y se borra al terminar", async () => {
    const { result: primera, unmount } = montar();
    await waitFor(() => expect(primera.current.cargando).toBe(false));

    act(() =>
      primera.current.actualizarSesionEnCurso({
        sesionActual: {
          "Press banca": [{ reps: 10, carga: 40, realizado: true }],
        },
      }),
    );
    expect(localStorage.getItem(CLAVE)).not.toBeNull();

    // "Se cierra la app" y se vuelve a abrir.
    unmount();
    const { result: segunda } = montar();
    await waitFor(() =>
      expect(
        segunda.current.sesionEnCurso.sesionActual["Press banca"],
      ).toBeDefined(),
    );
    expect(
      segunda.current.sesionEnCurso.sesionActual["Press banca"][0].carga,
    ).toBe(40);

    act(() => segunda.current.limpiarSesionEnCurso());
    expect(localStorage.getItem(CLAVE)).toBeNull();
  });

  test("ignora un borrador demasiado viejo", async () => {
    localStorage.setItem(
      CLAVE,
      JSON.stringify({
        guardadoEn: Date.now() - 13 * 60 * 60 * 1000,
        sesion: {
          sesionActual: { "Press banca": [{ reps: 10, carga: 40 }] },
          ejerciciosExtra: [],
        },
      }),
    );

    const { result } = montar();
    await waitFor(() => expect(result.current.cargando).toBe(false));

    expect(result.current.sesionEnCurso.sesionActual).toEqual({});
  });
});
