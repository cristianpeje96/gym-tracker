import { useEffect, useState } from "react";
import {
  obtenerPendientes,
  suscribirPendientes,
} from "../services/firestoreOffline";

/**
 * Estado de la conexión: si el dispositivo tiene red y cuántos cambios hechos sin
 * conexión están guardados en el dispositivo esperando enviarse.
 */
export const useConexion = () => {
  const [enLinea, setEnLinea] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );
  const [pendientes, setPendientes] = useState(obtenerPendientes);

  useEffect(() => {
    const alConectar = () => setEnLinea(true);
    const alDesconectar = () => setEnLinea(false);
    window.addEventListener("online", alConectar);
    window.addEventListener("offline", alDesconectar);
    const dejarDeEscuchar = suscribirPendientes(setPendientes);
    return () => {
      window.removeEventListener("online", alConectar);
      window.removeEventListener("offline", alDesconectar);
      dejarDeEscuchar();
    };
  }, []);

  return { enLinea, pendientes };
};
