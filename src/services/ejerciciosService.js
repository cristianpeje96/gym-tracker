import { db } from "../firebase/firebase";
import { doc, setDoc, arrayUnion } from "firebase/firestore";
import { leerDocumento, confirmarEscritura } from "./firestoreOffline";

export const ejerciciosService = {
  // Obtener ejercicios personalizados agregados por el usuario
  // (los que le indica su instructor y no están en la lista predefinida)
  async obtenerPersonalizados(userId) {
    try {
      const ref = doc(db, "ejerciciosPersonalizados", userId);
      const snap = await leerDocumento(ref);
      if (snap.exists()) {
        return snap.data().ejercicios || [];
      }
      return [];
    } catch (error) {
      console.error("Error obteniendo ejercicios personalizados:", error);
      return [];
    }
  },

  // Agregar un ejercicio personalizado nuevo
  async agregarPersonalizado(userId, ejercicio) {
    try {
      const ref = doc(db, "ejerciciosPersonalizados", userId);
      const estado = await confirmarEscritura(
        setDoc(ref, { ejercicios: arrayUnion(ejercicio) }, { merge: true }),
      );
      return { success: true, pendiente: estado === "local" };
    } catch (error) {
      console.error("Error agregando ejercicio personalizado:", error);
      return { success: false, error };
    }
  },
};
