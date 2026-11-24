import React, { useEffect, useRef, useState } from "react";
import { Timer, Play, Volume2, VolumeX, BellRing } from "lucide-react";
import {
  useDescanso,
  DURACIONES_DESCANSO,
} from "../../contexts/DescansoContext";
import { formatearTiempo } from "../../utils/tiempo";
import "./ConfigDescanso.css";

const textoAudio = (estado) => {
  if (estado === "running") {
    return "activo. Si no lo oyes, revisa el volumen y el interruptor de silencio.";
  }
  if (estado === "suspended" || estado === "interrupted") {
    return "bloqueado por el navegador. Toca de nuevo «Probar aviso».";
  }
  if (estado === "no disponible") return "no disponible en este navegador.";
  return `estado «${estado}».`;
};

/**
 * Selector de descanso para la pantalla Entrenar: duración (o apagado),
 * aviso sonoro/vibración, prueba del aviso e inicio manual.
 */
export const ConfigDescanso = () => {
  const {
    config,
    actualizarConfig,
    temporizador,
    iniciar,
    probarAviso,
    estadoAudio,
  } = useDescanso();
  const enMarcha = temporizador.estado !== "inactivo";
  // Solo existe en Safari/iPhone recientes: permite sonar con el interruptor en silencio.
  const puedeForzarSonido =
    typeof navigator !== "undefined" && "audioSession" in navigator;

  const [diagnostico, setDiagnostico] = useState(null);
  const pendiente = useRef(null);
  useEffect(() => () => clearTimeout(pendiente.current), []);

  const probar = () => {
    const { vibracion } = probarAviso();
    clearTimeout(pendiente.current);
    // El estado del audio se confirma un instante después de intentar sonar.
    pendiente.current = setTimeout(() => {
      setDiagnostico({
        audio: estadoAudio(),
        vibracion,
        pantalla: typeof navigator !== "undefined" && "wakeLock" in navigator,
      });
    }, 400);
  };

  return (
    <div className="config-descanso">
      <div className="config-descanso__encabezado">
        <h4 className="config-descanso__titulo">
          <Timer size={16} strokeWidth={1.75} /> Descanso entre series
        </h4>
        <button
          type="button"
          className="config-descanso__sonido"
          onClick={() => actualizarConfig({ sonido: !config.sonido })}
          aria-pressed={config.sonido}
          aria-label={
            config.sonido
              ? "Silenciar el aviso sonoro y la vibración"
              : "Activar el aviso sonoro y la vibración"
          }
        >
          {config.sonido ? (
            <Volume2 size={16} strokeWidth={1.75} />
          ) : (
            <VolumeX size={16} strokeWidth={1.75} />
          )}
        </button>
      </div>

      <div className="config-descanso__opciones">
        <button
          type="button"
          className={`config-descanso__chip ${!config.automatico ? "config-descanso__chip--activo" : ""}`}
          onClick={() => actualizarConfig({ automatico: false })}
        >
          Apagado
        </button>
        {DURACIONES_DESCANSO.map((segundos) => (
          <button
            key={segundos}
            type="button"
            className={`config-descanso__chip ${config.automatico && config.duracion === segundos ? "config-descanso__chip--activo" : ""}`}
            onClick={() =>
              actualizarConfig({ automatico: true, duracion: segundos })
            }
          >
            {formatearTiempo(segundos)}
          </button>
        ))}
      </div>

      <p className="config-descanso__ayuda">
        {config.automatico
          ? "Arranca solo al marcar cada serie como realizada."
          : "Automático apagado: puedes iniciarlo a mano cuando quieras."}
      </p>

      {puedeForzarSonido && (
        <label className="config-descanso__opcion">
          <input
            type="checkbox"
            checked={Boolean(config.sonarEnSilencio)}
            onChange={(e) =>
              actualizarConfig({ sonarEnSilencio: e.target.checked })
            }
          />
          <span>
            Sonar aunque el iPhone esté en silencio
            <small>Puede pausar tu música mientras suena el aviso.</small>
          </span>
        </label>
      )}

      <div className="config-descanso__acciones">
        {!enMarcha && (
          <button
            type="button"
            className="config-descanso__boton"
            onClick={() => iniciar()}
          >
            <Play size={14} strokeWidth={2} /> Iniciar (
            {formatearTiempo(config.duracion)})
          </button>
        )}
        {config.sonido && (
          <button
            type="button"
            className="config-descanso__boton"
            onClick={probar}
          >
            <BellRing size={14} strokeWidth={2} /> Probar aviso
          </button>
        )}
      </div>

      {diagnostico && (
        <ul className="config-descanso__diagnostico">
          <li
            className={
              diagnostico.audio === "running"
                ? "config-descanso__ok"
                : "config-descanso__alerta"
            }
          >
            Sonido: {textoAudio(diagnostico.audio)}
          </li>
          <li
            className={
              diagnostico.vibracion
                ? "config-descanso__ok"
                : "config-descanso__alerta"
            }
          >
            Vibración:{" "}
            {diagnostico.vibracion
              ? "disponible."
              : "no disponible en este dispositivo."}
          </li>
          <li
            className={
              diagnostico.pantalla
                ? "config-descanso__ok"
                : "config-descanso__alerta"
            }
          >
            Mantener pantalla encendida:{" "}
            {diagnostico.pantalla ? "disponible." : "no disponible."}
          </li>
        </ul>
      )}
    </div>
  );
};
