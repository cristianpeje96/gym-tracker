import { db } from "../firebase/firebase";
import { doc, setDoc, arrayUnion } from "firebase/firestore";
import { leerDocumento, confirmarEscritura } from "./firestoreOffline";

export const entrenamientoService = {
  // Guardar sesión de entrenamiento.
  // Es una sola escritura (crea el documento si no existe y agrega la sesión si
  // ya existe), sin leer antes: así funciona también sin conexión.
  async guardarSesion(userId, sesion) {
    try {
      const userRef = doc(db, "entrenamientos", userId);
      const estado = await confirmarEscritura(
        setDoc(userRef, { sesiones: arrayUnion(sesion) }, { merge: true }),
      );
      return { success: true, pendiente: estado === "local" };
    } catch (error) {
      console.error("Error guardando sesión:", error);
      return { success: false, error };
    }
  },

  // Obtener historial de entrenamientos
  async obtenerHistorial(userId) {
    try {
      const userRef = doc(db, "entrenamientos", userId);
      const userDoc = await leerDocumento(userRef);

      if (userDoc.exists()) {
        return userDoc.data().sesiones || [];
      }
      return [];
    } catch (error) {
      console.error("Error obteniendo historial:", error);
      return [];
    }
  },

  // Guardar perfil de usuario
  async guardarPerfil(userId, perfil) {
    try {
      const userRef = doc(db, "usuarios", userId);
      const estado = await confirmarEscritura(
        setDoc(userRef, { perfil }, { merge: true }),
      );
      return { success: true, pendiente: estado === "local" };
    } catch (error) {
      console.error("Error guardando perfil:", error);
      return { success: false, error };
    }
  },

  // Obtener perfil de usuario
  async obtenerPerfil(userId) {
    try {
      const userRef = doc(db, "usuarios", userId);
      const userDoc = await leerDocumento(userRef);

      if (userDoc.exists()) {
        return userDoc.data().perfil || null;
      }
      return null;
    } catch (error) {
      console.error("Error obteniendo perfil:", error);
      return null;
    }
  },
};
