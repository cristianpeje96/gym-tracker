import React from "react";
import { Timer, Plus, Minus, SkipForward, BellRing, X } from "lucide-react";
import { useDescanso } from "../../contexts/DescansoContext";
import { formatearTiempo } from "../../utils/tiempo";
import "./BarraDescanso.css";

/**
 * Barra flotante que muestra el descanso en curso. Se ve en todas las
 * pestañas (queda justo encima de la navegación inferior).
 */
export const BarraDescanso = () => {
  const { temporizador, restante, ajustar, omitir } = useDescanso();

  if (temporizador.estado === "inactivo") return null;

  const terminado = temporizador.estado === "terminado";
  const fraccion =
    terminado || !temporizador.total
      ? 0
      : Math.min(1, restante / temporizador.total);

  return (
    <div
      className={`barra-descanso ${terminado ? "barra-descanso--terminado" : ""}`}
    >
      <div
        className="barra-descanso__progreso"
        style={{ transform: `scaleX(${fraccion})` }}
      />
      <div className="barra-descanso__contenido">
        {terminado ? (
          <>
            <div className="barra-descanso__info" role="alert">
              <BellRing size={20} strokeWidth={1.75} />
              <span className="barra-descanso__mensaje">
                ¡Descanso terminado!
              </span>
            </div>
            <button
              type="button"
              className="barra-descanso__btn"
              onClick={omitir}
              aria-label="Cerrar aviso"
            >
              <X size={18} strokeWidth={2} />
            </button>
          </>
        ) : (
          <>
            <div
              className="barra-descanso__info"
              role="timer"
              aria-label="Tiempo de descanso restante"
            >
              <Timer size={20} strokeWidth={1.75} />
              <span className="barra-descanso__tiempo">
                {formatearTiempo(restante)}
              </span>
            </div>
            <div className="barra-descanso__acciones">
              <button
                type="button"
                className="barra-descanso__btn"
                onClick={() => ajustar(-15)}
                aria-label="Restar 15 segundos"
              >
                <Minus size={14} strokeWidth={2} />
                15
              </button>
              <button
                type="button"
                className="barra-descanso__btn"
                onClick={() => ajustar(15)}
                aria-label="Sumar 15 segundos"
              >
                <Plus size={14} strokeWidth={2} />
                15
              </button>
              <button
                type="button"
                className="barra-descanso__btn barra-descanso__btn--omitir"
                onClick={omitir}
                aria-label="Omitir descanso"
              >
                <SkipForward size={16} strokeWidth={2} />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
