import { act, renderHook } from "@testing-library/react";
import { DescansoProvider, useDescanso } from "./DescansoContext";

const montar = () =>
  renderHook(() => useDescanso(), { wrapper: DescansoProvider });

describe("Temporizador de descanso", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    localStorage.clear();
    navigator.vibrate = jest.fn();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test("cuenta hacia atrás, avisa al terminar y se oculta solo", () => {
    const { result } = montar();

    act(() => result.current.iniciar(3));
    expect(result.current.temporizador.estado).toBe("corriendo");
    expect(result.current.restante).toBe(3);

    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(result.current.restante).toBe(2);

    act(() => {
      jest.advanceTimersByTime(2500);
    });
    expect(result.current.temporizador.estado).toBe("terminado");
    expect(navigator.vibrate).toHaveBeenCalledTimes(1);

    act(() => {
      jest.advanceTimersByTime(8000);
    });
    expect(result.current.temporizador.estado).toBe("inactivo");
  });

  test("ajustar suma y resta segundos; restar de más lo omite", () => {
    const { result } = montar();

    act(() => result.current.iniciar(60));
    act(() => result.current.ajustar(15));
    expect(result.current.restante).toBe(75);

    act(() => result.current.ajustar(-15));
    expect(result.current.restante).toBe(60);

    act(() => result.current.ajustar(-100));
    expect(result.current.temporizador.estado).toBe("inactivo");
    expect(navigator.vibrate).not.toHaveBeenCalled();
  });

  test("con el aviso apagado no vibra", () => {
    const { result } = montar();

    act(() => result.current.actualizarConfig({ sonido: false }));
    act(() => result.current.iniciar(1));
    act(() => {
      jest.advanceTimersByTime(1500);
    });

    expect(result.current.temporizador.estado).toBe("terminado");
    expect(navigator.vibrate).not.toHaveBeenCalled();
  });

  test("el modo automático respeta la configuración y se guarda en el dispositivo", () => {
    const { result } = montar();

    act(() =>
      result.current.actualizarConfig({ automatico: false, duracion: 120 }),
    );
    act(() => result.current.iniciarAutomatico());
    expect(result.current.temporizador.estado).toBe("inactivo");

    act(() => result.current.actualizarConfig({ automatico: true }));
    act(() => result.current.iniciarAutomatico());
    expect(result.current.temporizador.estado).toBe("corriendo");
    expect(result.current.restante).toBe(120);

    const guardado = JSON.parse(
      localStorage.getItem("gladiador.descanso.config"),
    );
    expect(guardado.duracion).toBe(120);
  });

  test("volver a iniciar reinicia la cuenta", () => {
    const { result } = montar();

    act(() => result.current.iniciar(60));
    act(() => {
      jest.advanceTimersByTime(10000);
    });
    expect(result.current.restante).toBe(50);

    act(() => result.current.iniciar(60));
    expect(result.current.restante).toBe(60);
  });

  test("probar aviso vibra y reporta lo que puede hacer el dispositivo", () => {
    const { result } = montar();

    let resultado;
    act(() => {
      resultado = result.current.probarAviso();
    });

    expect(resultado.vibracion).toBe(true);
    expect(navigator.vibrate).toHaveBeenCalledTimes(1);
    // jsdom no trae audio: debe informarlo en vez de fallar.
    expect(result.current.estadoAudio()).toBe("no disponible");
  });

  test("en iPhone solo usa la sesión de audio 'playback' si el usuario lo activa", () => {
    navigator.audioSession = { type: "auto" };
    try {
      const { result } = montar();

      act(() => result.current.iniciar(5));
      expect(navigator.audioSession.type).toBe("auto");

      act(() => result.current.actualizarConfig({ sonarEnSilencio: true }));
      act(() => result.current.iniciar(5));
      expect(navigator.audioSession.type).toBe("playback");

      act(() => result.current.actualizarConfig({ sonarEnSilencio: false }));
      act(() => result.current.iniciar(5));
      expect(navigator.audioSession.type).toBe("auto");
    } finally {
      delete navigator.audioSession;
    }
  });
});
