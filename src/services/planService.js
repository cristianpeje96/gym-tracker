import { db } from "../firebase/firebase";
import { doc, setDoc } from "firebase/firestore";
import { PLAN_ENTRENAMIENTO } from "../constants/planEntrenamiento";
import { leerDocumento, confirmarEscritura } from "./firestoreOffline";

const rechazoPlanNoCargado = () => ({
  success: false,
  error: new Error("PLAN_NO_CARGADO"),
});

// Un plan marcado "sinCargar" es el de ejemplo, mostrado porque no se pudo leer el
// real (sin conexión y sin copia en el dispositivo). Nunca debe guardarse: pisaría
// la rutina verdadera del usuario.
const estaSinCargar = (plan) => Boolean(plan && plan.sinCargar);

const guardarPlan = async (userId, nuevoPlan, contexto) => {
  try {
    const { sinCargar, ...limpio } = nuevoPlan;
    const ref = doc(db, "planes", userId);
    const estado = await confirmarEscritura(
      setDoc(ref, limpio, { merge: true }),
    );
    return { success: true, plan: nuevoPlan, pendiente: estado === "local" };
  } catch (error) {
    console.error(`Error ${contexto}:`, error);
    return { success: false, error };
  }
};

export const planService = {
  // Devuelve el plan del usuario: si tiene uno guardado lo usa (desde el servidor o,
  // sin conexión, desde la copia del dispositivo); si no tiene ninguno, el plan por
  // defecto (constants/planEntrenamiento.js).
  // Forma: { dias: [{nombre, ejercicios}, ...], diaActualIndice }
  async obtenerPlan(userId) {
    try {
      const ref = doc(db, "planes", userId);
      const snap = await leerDocumento(ref);
      if (snap.exists() && Array.isArray(snap.data().dias)) {
        const data = snap.data();
        return {
          dias: data.dias,
          diaActualIndice: data.diaActualIndice || 0,
        };
      }
      return PLAN_ENTRENAMIENTO;
    } catch (error) {
      console.error("Error obteniendo plan:", error);
      return { ...PLAN_ENTRENAMIENTO, sinCargar: true };
    }
  },

  // Agrega un nuevo día vacío al final de la rutina.
  async agregarDia(userId, planActual) {
    if (estaSinCargar(planActual)) return rechazoPlanNoCargado();
    const nuevoPlan = {
      ...planActual,
      dias: [...planActual.dias, { nombre: "", ejercicios: [] }],
    };
    return guardarPlan(userId, nuevoPlan, "agregando día");
  },

  // Quita un día completo de la rutina (por índice).
  async quitarDia(userId, planActual, indice) {
    if (estaSinCargar(planActual)) return rechazoPlanNoCargado();
    const nuevosDias = planActual.dias.filter((_, i) => i !== indice);
    let diaActualIndice = planActual.diaActualIndice;
    if (diaActualIndice >= nuevosDias.length) diaActualIndice = 0;
    const nuevoPlan = { dias: nuevosDias, diaActualIndice };
    return guardarPlan(userId, nuevoPlan, "quitando día");
  },

  // Cambia el nombre/etiqueta de un día (ej. "Torso A", "Pierna").
  async renombrarDia(userId, planActual, indice, nombre) {
    if (estaSinCargar(planActual)) return rechazoPlanNoCargado();
    const nuevosDias = planActual.dias.map((dia, i) =>
      i === indice ? { ...dia, nombre } : dia,
    );
    const nuevoPlan = { ...planActual, dias: nuevosDias };
    return guardarPlan(userId, nuevoPlan, "renombrando día");
  },

  // Agrega un ejercicio a un día concreto del plan del usuario y lo persiste.
  async agregarEjercicioADia(userId, planActual, indiceDia, ejercicio) {
    if (estaSinCargar(planActual)) return rechazoPlanNoCargado();
    const nuevosDias = planActual.dias.map((dia, i) =>
      i === indiceDia
        ? { ...dia, ejercicios: [...dia.ejercicios, ejercicio] }
        : dia,
    );
    const nuevoPlan = { ...planActual, dias: nuevosDias };
    return guardarPlan(userId, nuevoPlan, "guardando ejercicio en el plan");
  },

  // Quita un ejercicio de un día del plan (por índice) y lo persiste.
  async quitarEjercicioDeDia(userId, planActual, indiceDia, indiceEjercicio) {
    if (estaSinCargar(planActual)) return rechazoPlanNoCargado();
    const nuevosDias = planActual.dias.map((dia, i) =>
      i === indiceDia
        ? {
            ...dia,
            ejercicios: dia.ejercicios.filter((_, j) => j !== indiceEjercicio),
          }
        : dia,
    );
    const nuevoPlan = { ...planActual, dias: nuevosDias };
    return guardarPlan(userId, nuevoPlan, "quitando ejercicio del plan");
  },

  // Registra de una sola vez lo que se hizo en una sesión: actualiza series/reps/kg
  // de cada ejercicio del día (para que el objetivo de la próxima vez refleje lo
  // último realizado) y avanza al siguiente día sugerido. Es UNA sola escritura, en
  // vez de una por ejercicio, para que sea rápida incluso con mala señal.
  // `cambiosPorEjercicio`: { "Press banca": { series, reps, carga }, ... }
  async registrarSesionEnPlan(
    userId,
    planActual,
    indiceDia,
    cambiosPorEjercicio,
    siguienteIndice,
  ) {
    if (estaSinCargar(planActual)) return rechazoPlanNoCargado();
    const nuevosDias = planActual.dias.map((dia, i) => {
      if (i !== indiceDia) return dia;
      return {
        ...dia,
        ejercicios: dia.ejercicios.map((ej) =>
          cambiosPorEjercicio[ej.nombre]
            ? { ...ej, ...cambiosPorEjercicio[ej.nombre] }
            : ej,
        ),
      };
    });
    const nuevoPlan = {
      ...planActual,
      dias: nuevosDias,
      diaActualIndice: siguienteIndice,
    };
    return guardarPlan(userId, nuevoPlan, "registrando la sesión en el plan");
  },
};
