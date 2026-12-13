import { act, render, screen } from "@testing-library/react";
import { AvisosApp } from "./AvisosApp";
import { avisarActualizacion } from "../../../utils/actualizacionApp";
import { confirmarEscritura } from "../../../services/firestoreOffline";

const ponerRed = (enLinea) =>
  Object.defineProperty(navigator, "onLine", {
    value: enLinea,
    configurable: true,
  });

describe("Avisos de la app", () => {
  afterEach(() => {
    ponerRed(true);
  });

  test("avisa cuando no hay conexión y lo quita cuando vuelve", () => {
    ponerRed(false);
    render(<AvisosApp />);
    expect(screen.getByText(/Sin conexión/)).toBeTruthy();

    ponerRed(true);
    act(() => {
      window.dispatchEvent(new Event("online"));
    });
    expect(screen.queryByText(/Sin conexión/)).toBeNull();
  });

  test("cuenta los cambios guardados sin conexión y avisa cuando se sincronizan", async () => {
    ponerRed(false);
    render(<AvisosApp />);

    let confirmarServidor;
    const escritura = new Promise((resolve) => {
      confirmarServidor = resolve;
    });
    await act(async () => {
      await confirmarEscritura(escritura); // sin red: queda guardada en el dispositivo
    });
    expect(screen.getByText(/1 cambio por enviar/)).toBeTruthy();

    ponerRed(true);
    act(() => {
      window.dispatchEvent(new Event("online"));
    });
    expect(screen.getByText(/Sincronizando 1 cambio/)).toBeTruthy();

    // El servidor confirma el cambio pendiente.
    await act(async () => {
      confirmarServidor();
      await escritura;
    });
    expect(screen.queryByText(/Sincronizando/)).toBeNull();
    expect(screen.getByText(/Todo sincronizado/)).toBeTruthy();
  });

  test("ofrece actualizar cuando hay una versión nueva", () => {
    render(<AvisosApp />);
    expect(screen.queryByText(/versión nueva/)).toBeNull();

    act(() => {
      avisarActualizacion({ waiting: { postMessage: jest.fn() } });
    });
    expect(screen.getByText(/versión nueva/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Actualizar" })).toBeTruthy();
  });
});
