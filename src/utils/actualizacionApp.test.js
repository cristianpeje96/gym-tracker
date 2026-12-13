import {
  avisarActualizacion,
  hayActualizacion,
  suscribirActualizacion,
  aplicarActualizacion,
} from "./actualizacionApp";

describe("Aviso de versión nueva", () => {
  afterEach(() => {
    delete navigator.serviceWorker;
  });

  test("avisa a quien escucha y pide al service worker nuevo que tome el control", () => {
    const postMessage = jest.fn();
    const addEventListener = jest.fn();
    Object.defineProperty(navigator, "serviceWorker", {
      value: { addEventListener },
      configurable: true,
    });
    const oyente = jest.fn();
    const dejarDeEscuchar = suscribirActualizacion(oyente);

    expect(hayActualizacion()).toBe(false);

    avisarActualizacion({ waiting: { postMessage } });
    expect(oyente).toHaveBeenCalledWith(true);
    expect(hayActualizacion()).toBe(true);

    aplicarActualizacion();
    expect(postMessage).toHaveBeenCalledWith({ type: "SKIP_WAITING" });
    // La recarga ocurre solo cuando la versión nueva ya tomó el control.
    expect(addEventListener).toHaveBeenCalledWith(
      "controllerchange",
      expect.any(Function),
      { once: true },
    );

    dejarDeEscuchar();
  });
});
