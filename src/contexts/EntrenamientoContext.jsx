import React, { createContext, useContext, useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import { entrenamientoService } from "../services/entrenamientoService";

const EntrenamientoContext = createContext();

export const useEntrenamiento = () => useContext(EntrenamientoContext);

const SESION_VACIA = {
  indiceSeleccionado: null,
  sesionActual: {},
  ejerciciosExtra: [],
};

// Cuánto tiempo se conserva en el dispositivo una sesión a medio llenar.
const VIGENCIA_BORRADOR_MS = 12 * 60 * 60 * 1000;

const claveBorrador = (uid) => `gladiador.sesionEnCurso.${uid}`;

const leerBorrador = (uid) => {
  try {
    const guardado = JSON.parse(localStorage.getItem(claveBorrador(uid)));
    if (guardado && Date.now() - guardado.guardadoEn < VIGENCIA_BORRADOR_MS) {
      return { ...SESION_VACIA, ...guardado.sesion };
    }
  } catch (error) {
    // Sin almacenamiento o dato dañado: se empieza con una sesión vacía.
  }
  return SESION_VACIA;
};

const guardarBorrador = (uid, sesion) => {
  try {
    const sinContenido =
      Object.keys(sesion.sesionActual).length === 0 &&
      sesion.ejerciciosExtra.length === 0;
    if (sinContenido) {
      localStorage.removeItem(claveBorrador(uid));
    } else {
      localStorage.setItem(
        claveBorrador(uid),
        JSON.stringify({ guardadoEn: Date.now(), sesion }),
      );
    }
  } catch (error) {
    // Sin almacenamiento: la sesión sigue funcionando, solo no sobrevive a un cierre.
  }
};

export const EntrenamientoProvider = ({ children }) => {
  const { user } = useAuth();
  const [historial, setHistorial] = useState([]);
  const [cargando, setCargando] = useState(true);

  // Estado de la sesión que se está llenando en "Entrenar". Vive aquí
  // (en el Provider, que envuelve toda la app) en vez de como estado
  // local del componente Entrenamiento, para que NO se borre si el
  // usuario cambia a otra pestaña (Historial, Plan, etc.) y vuelve.
  const [sesionEnCurso, setSesionEnCurso] = useState(SESION_VACIA);
  // uid para el que ya se restauró el borrador (evita guardar encima antes de leer).
  const [borradorListoPara, setBorradorListoPara] = useState(null);

  useEffect(() => {
    if (user) {
      cargarHistorial();
    } else {
      setCargando(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // La sesión a medio llenar también se guarda en el dispositivo: si el sistema
  // cierra la app mientras entrenas (algo común en el celular), al volver sigue ahí.
  useEffect(() => {
    if (!user) return;
    setSesionEnCurso(leerBorrador(user.uid));
    setBorradorListoPara(user.uid);
  }, [user]);

  useEffect(() => {
    if (!user || borradorListoPara !== user.uid) return;
    guardarBorrador(user.uid, sesionEnCurso);
  }, [user, borradorListoPara, sesionEnCurso]);

  const cargarHistorial = async () => {
    setCargando(true);
    try {
      const sesiones = await entrenamientoService.obtenerHistorial(user.uid);
      setHistorial(sesiones);
    } catch (error) {
      console.error("Error cargando historial:", error);
    } finally {
      setCargando(false);
    }
  };

  // Devuelve false si falló, true si quedó guardada en el servidor, o "pendiente"
  // si quedó guardada en el dispositivo y se enviará al volver la conexión.
  const guardarSesion = async (sesion) => {
    if (!user) return false;
    const resultado = await entrenamientoService.guardarSesion(
      user.uid,
      sesion,
    );
    if (resultado.success) {
      setHistorial((prev) => [...prev, sesion]);
    }
    if (!resultado.success) return false;
    return resultado.pendiente ? "pendiente" : true;
  };

  const actualizarSesionEnCurso = (cambios) => {
    setSesionEnCurso((prev) => ({ ...prev, ...cambios }));
  };

  const limpiarSesionEnCurso = () => {
    setSesionEnCurso((prev) => ({
      ...prev,
      sesionActual: {},
      ejerciciosExtra: [],
    }));
  };

  return (
    <EntrenamientoContext.Provider
      value={{
        historial,
        cargando,
        guardarSesion,
        recargar: cargarHistorial,
        sesionEnCurso,
        actualizarSesionEnCurso,
        limpiarSesionEnCurso,
      }}
    >
      {children}
    </EntrenamientoContext.Provider>
  );
};
