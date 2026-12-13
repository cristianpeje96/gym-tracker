import React, { useEffect, useRef, useState } from "react";
import { WifiOff, RefreshCw, CheckCircle2, Download } from "lucide-react";
import { useConexion } from "../../../hooks/useConexion";
import {
  hayActualizacion,
  suscribirActualizacion,
  aplicarActualizacion,
} from "../../../utils/actualizacionApp";
import "./AvisosApp.css";

/**
 * Franjas de aviso bajo el encabezado: sin conexión, sincronizando cambios,
 * "todo sincronizado" y "hay una versión nueva".
 */
export const AvisosApp = () => {
  const { enLinea, pendientes } = useConexion();
  const [hayNueva, setHayNueva] = useState(hayActualizacion);
  const [sincronizado, setSincronizado] = useState(false);
  const habiaPendientes = useRef(false);

  useEffect(() => suscribirActualizacion(setHayNueva), []);

  // Muestra "Todo sincronizado" unos segundos cuando los cambios pendientes
  // terminan de enviarse.
  useEffect(() => {
    if (pendientes > 0) {
      habiaPendientes.current = true;
      setSincronizado(false);
      return undefined;
    }
    if (habiaPendientes.current && enLinea) {
      habiaPendientes.current = false;
      setSincronizado(true);
      const id = setTimeout(() => setSincronizado(false), 3000);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [pendientes, enLinea]);

  const textoPendientes =
    pendientes === 1 ? "1 cambio" : `${pendientes} cambios`;

  return (
    <>
      {!enLinea && (
        <div
          className="avisos-app__barra avisos-app__barra--sin-conexion"
          role="status"
        >
          <WifiOff size={14} strokeWidth={2} />
          <span>
            Sin conexión. Puedes seguir entrenando: se sincronizará al volver.
            {pendientes > 0 ? ` (${textoPendientes} por enviar)` : ""}
          </span>
        </div>
      )}

      {enLinea && pendientes > 0 && (
        <div
          className="avisos-app__barra avisos-app__barra--sincronizando"
          role="status"
        >
          <RefreshCw size={14} strokeWidth={2} className="icono-spin" />
          <span>Sincronizando {textoPendientes}...</span>
        </div>
      )}

      {sincronizado && (
        <div
          className="avisos-app__barra avisos-app__barra--ok"
          role="status"
        >
          <CheckCircle2 size={14} strokeWidth={2} />
          <span>Todo sincronizado</span>
        </div>
      )}

      {hayNueva && (
        <div
          className="avisos-app__barra avisos-app__barra--actualizacion"
          role="status"
        >
          <Download size={14} strokeWidth={2} />
          <span>Hay una versión nueva de la app.</span>
          <button
            type="button"
            className="avisos-app__boton"
            onClick={aplicarActualizacion}
          >
            Actualizar
          </button>
        </div>
      )}
    </>
  );
};
