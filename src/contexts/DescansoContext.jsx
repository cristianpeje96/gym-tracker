import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const CLAVE_CONFIG = "gladiador.descanso.config";

// Duraciones (en segundos) que se ofrecen en la pantalla Entrenar.
export const DURACIONES_DESCANSO = [45, 60, 90, 120, 180];

const CONFIG_INICIAL = {
  duracion: 90,
  automatico: true,
  sonido: true,
  // Solo iPhone/Safari: sonar aunque el interruptor lateral esté en silencio.
  sonarEnSilencio: false,
};
const TEMPORIZADOR_INACTIVO = { estado: "inactivo", finalizaEn: 0, total: 0 };
// Cuánto se queda visible el aviso "descanso terminado" si no lo cierras.
const MS_AVISO_VISIBLE = 8000;

const leerConfig = () => {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE_CONFIG));
    if (guardado && typeof guardado === "object") {
      return { ...CONFIG_INICIAL, ...guardado };
    }
  } catch (error) {
    // Sin almacenamiento o dato dañado: se usan los valores por defecto.
  }
  return CONFIG_INICIAL;
};

const DescansoContext = createContext(null);

export const useDescanso = () => {
  const contexto = useContext(DescansoContext);
  if (!contexto) {
    throw new Error("useDescanso debe usarse dentro de <DescansoProvider>");
  }
  return contexto;
};

/**
 * Temporizador de descanso entre series. Vive en el Provider (que envuelve
 * toda la app) para que siga corriendo si cambias de pestaña, y calcula el
 * tiempo restante a partir de la hora de fin: así el número es correcto aunque
 * el navegador pause los timers cuando la pantalla se apaga.
 */
export const DescansoProvider = ({ children }) => {
  const [config, setConfig] = useState(leerConfig);
  const [temporizador, setTemporizador] = useState(TEMPORIZADOR_INACTIVO);
  const [restante, setRestante] = useState(0);

  // Referencias para que las funciones llamadas desde eventos y timers lean
  // siempre la configuración vigente sin tener que recrearse.
  const configRef = useRef(config);
  const audioRef = useRef(null);

  useEffect(() => {
    configRef.current = config;
    try {
      localStorage.setItem(CLAVE_CONFIG, JSON.stringify(config));
    } catch (error) {
      // Sin almacenamiento: la configuración dura solo mientras la app esté abierta.
    }
  }, [config]);

  const actualizarConfig = useCallback((cambios) => {
    setConfig((previa) => ({ ...previa, ...cambios }));
  }, []);

  // En iPhone el audio web (Web Audio) obedece el interruptor de silencio. Si
  // el usuario lo pide, se declara la sesión de audio como "playback" (como un
  // reproductor), que sí suena en silencio. A cambio, iOS puede pausar la música
  // de otras apps mientras suena el aviso. Por eso es opcional y viene apagado.
  const aplicarSesionAudio = useCallback(() => {
    try {
      if (typeof navigator !== "undefined" && navigator.audioSession) {
        navigator.audioSession.type = configRef.current.sonarEnSilencio
          ? "playback"
          : "auto";
      }
    } catch (error) {
      // Navegador sin esta API: el audio se comporta como siempre.
    }
  }, []);

  // Los navegadores solo permiten reproducir audio después de un gesto del
  // usuario, así que se "destraba" al iniciar el descanso (que siempre ocurre
  // por un toque) y se reutiliza al final para sonar sin ese permiso.
  const prepararAudio = useCallback(() => {
    aplicarSesionAudio();
    try {
      const Contexto = window.AudioContext || window.webkitAudioContext;
      if (!Contexto) return;
      if (!audioRef.current) audioRef.current = new Contexto();
      if (audioRef.current.state === "suspended") audioRef.current.resume();
    } catch (error) {
      // Sin audio disponible: el aviso visual y la vibración siguen funcionando.
    }
  }, [aplicarSesionAudio]);

  const sonarAlarma = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    aplicarSesionAudio();

    const reproducir = () => {
      try {
        const inicio = audio.currentTime;
        [0, 0.25, 0.5].forEach((desfase, i) => {
          const oscilador = audio.createOscillator();
          const volumen = audio.createGain();
          oscilador.type = "sine";
          oscilador.frequency.value = i === 2 ? 1175 : 880;
          volumen.gain.setValueAtTime(0.0001, inicio + desfase);
          volumen.gain.exponentialRampToValueAtTime(0.35, inicio + desfase + 0.02);
          volumen.gain.exponentialRampToValueAtTime(0.0001, inicio + desfase + 0.2);
          oscilador.connect(volumen);
          volumen.connect(audio.destination);
          oscilador.start(inicio + desfase);
          oscilador.stop(inicio + desfase + 0.22);
        });
      } catch (error) {
        // Si falla el audio no se interrumpe nada más.
      }
    };

    try {
      // El navegador puede haber pausado el audio mientras esperábamos
      // (por ejemplo al bloquear la pantalla): se reanuda antes de sonar.
      if (audio.state === "suspended" || audio.state === "interrupted") {
        const reanudado = audio.resume();
        if (reanudado && reanudado.then) {
          reanudado.then(reproducir).catch(() => {});
          return;
        }
      }
    } catch (error) {
      // Sin permiso para reanudar: se intenta sonar de todos modos.
    }
    reproducir();
  }, [aplicarSesionAudio]);

  const avisarFin = useCallback(() => {
    if (!configRef.current.sonido) return;
    sonarAlarma();
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate([250, 120, 250, 120, 500]);
    }
  }, [sonarAlarma]);

  // Estado actual del audio del navegador ("running" = listo para sonar).
  const estadoAudio = useCallback(
    () => (audioRef.current ? audioRef.current.state : "no disponible"),
    [],
  );

  // Botón "Probar aviso": suena y vibra ahora mismo (desde un toque del
  // usuario, que es lo que el navegador exige para permitir el audio) y
  // devuelve qué puede hacer este dispositivo.
  const probarAviso = useCallback(() => {
    prepararAudio();
    sonarAlarma();
    const vibracion = typeof navigator !== "undefined" && "vibrate" in navigator;
    if (vibracion) navigator.vibrate([250, 120, 250]);
    return { vibracion };
  }, [prepararAudio, sonarAlarma]);

  const iniciar = useCallback(
    (segundos) => {
      const total = segundos ?? configRef.current.duracion;
      prepararAudio();
      setTemporizador({
        estado: "corriendo",
        finalizaEn: Date.now() + total * 1000,
        total,
      });
      setRestante(total);
    },
    [prepararAudio],
  );

  // Lo llama cada serie al marcarse como realizada: solo arranca si el
  // descanso automático está activado.
  const iniciarAutomatico = useCallback(() => {
    if (configRef.current.automatico) {
      iniciar();
    } else {
      prepararAudio();
    }
  }, [iniciar, prepararAudio]);

  const ajustar = useCallback((delta) => {
    setTemporizador((previo) => {
      if (previo.estado !== "corriendo") return previo;
      const nuevoFin = previo.finalizaEn + delta * 1000;
      const faltan = Math.ceil((nuevoFin - Date.now()) / 1000);
      if (faltan <= 0) return TEMPORIZADOR_INACTIVO;
      return { ...previo, finalizaEn: nuevoFin, total: Math.max(previo.total, faltan) };
    });
  }, []);

  const omitir = useCallback(() => {
    setTemporizador(TEMPORIZADOR_INACTIVO);
    setRestante(0);
  }, []);

  // Cuenta regresiva: se recalcula contra la hora de fin cada 250 ms y al
  // volver a la app (visibilitychange), por si el navegador pausó los timers.
  useEffect(() => {
    if (temporizador.estado !== "corriendo") return undefined;

    const revisar = () => {
      const faltan = Math.ceil((temporizador.finalizaEn - Date.now()) / 1000);
      if (faltan <= 0) {
        setRestante(0);
        setTemporizador((previo) =>
          previo.estado === "corriendo"
            ? { ...previo, estado: "terminado" }
            : previo,
        );
      } else {
        setRestante(faltan);
      }
    };

    revisar();
    const intervalo = setInterval(revisar, 250);
    document.addEventListener("visibilitychange", revisar);
    return () => {
      clearInterval(intervalo);
      document.removeEventListener("visibilitychange", revisar);
    };
  }, [temporizador.estado, temporizador.finalizaEn]);

  // Al terminar: avisa una sola vez y oculta el aviso pasados unos segundos.
  useEffect(() => {
    if (temporizador.estado !== "terminado") return undefined;
    avisarFin();
    const pendiente = setTimeout(() => {
      setTemporizador(TEMPORIZADOR_INACTIVO);
    }, MS_AVISO_VISIBLE);
    return () => clearTimeout(pendiente);
  }, [temporizador.estado, avisarFin]);

  // Mantiene la pantalla encendida mientras cuenta (si el navegador lo
  // permite): un celular bloqueado no puede sonar ni vibrar a tiempo.
  useEffect(() => {
    if (temporizador.estado !== "corriendo") return undefined;
    if (typeof navigator === "undefined" || !("wakeLock" in navigator)) {
      return undefined;
    }

    let activo = true;
    let candado = null;

    const pedir = async () => {
      try {
        const nuevo = await navigator.wakeLock.request("screen");
        if (activo) {
          candado = nuevo;
        } else {
          nuevo.release();
        }
      } catch (error) {
        // No soportado o denegado: el temporizador funciona igual.
      }
    };

    const alVolver = () => {
      if (document.visibilityState === "visible" && (!candado || candado.released)) {
        pedir();
      }
    };

    pedir();
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      activo = false;
      document.removeEventListener("visibilitychange", alVolver);
      try {
        if (candado) candado.release();
      } catch (error) {
        // Ya liberado por el sistema.
      }
    };
  }, [temporizador.estado]);

  const valor = useMemo(
    () => ({
      config,
      actualizarConfig,
      temporizador,
      restante,
      iniciar,
      iniciarAutomatico,
      ajustar,
      omitir,
      probarAviso,
      estadoAudio,
    }),
    [
      config,
      actualizarConfig,
      temporizador,
      restante,
      iniciar,
      iniciarAutomatico,
      ajustar,
      omitir,
      probarAviso,
      estadoAudio,
    ],
  );

  return (
    <DescansoContext.Provider value={valor}>{children}</DescansoContext.Provider>
  );
};
