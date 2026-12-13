import { getDoc, getDocFromCache } from "firebase/firestore";

// Cuánto se espera al servidor antes de usar la copia guardada en el dispositivo.
// Con mala señal una lectura puede quedarse colgada mucho rato: así nunca pasa de aquí.
const ESPERA_LECTURA_MS = 4000;

// Cuánto se espera la confirmación de una escritura antes de darla por guardada
// en el dispositivo. Firestore la enviará sola cuando vuelva la conexión, pero la
// promesa de la escritura no se resuelve hasta entonces: sin este límite la app se
// quedaría en "Guardando..." para siempre.
const ESPERA_ESCRITURA_MS = 2500;

// Errores que NO se esconden detrás de la copia local: son de permisos, no de conexión.
const ERRORES_QUE_NO_SE_OCULTAN = ["permission-denied", "unauthenticated"];

const TIEMPO_AGOTADO = Symbol("tiempo-agotado");

// Resuelve con el valor de la promesa, o con TIEMPO_AGOTADO si tarda más de `ms`.
const conLimite = (promesa, ms) =>
  new Promise((resolve, reject) => {
    const temporizador = setTimeout(() => resolve(TIEMPO_AGOTADO), ms);
    promesa.then(
      (valor) => {
        clearTimeout(temporizador);
        resolve(valor);
      },
      (error) => {
        clearTimeout(temporizador);
        reject(error);
      },
    );
  });

/**
 * Lee un documento priorizando datos frescos del servidor, pero sin quedarse
 * colgado: si no hay conexión o la señal es muy lenta, usa la copia guardada en
 * el dispositivo. Lanza un error solo si no hay ni servidor ni copia local.
 * Es un reemplazo directo de getDoc().
 */
export const leerDocumento = async (ref) => {
  const servidor = getDoc(ref);
  try {
    const resultado = await conLimite(servidor, ESPERA_LECTURA_MS);
    if (resultado !== TIEMPO_AGOTADO) return resultado;
  } catch (error) {
    if (error && ERRORES_QUE_NO_SE_OCULTAN.includes(error.code)) throw error;
  }
  return getDocFromCache(ref);
};

// ---- Cambios guardados en el dispositivo que aún no llegan al servidor ----

let pendientes = 0;
const oyentes = new Set();

const avisar = () => oyentes.forEach((oyente) => oyente(pendientes));

export const obtenerPendientes = () => pendientes;

export const suscribirPendientes = (oyente) => {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
};

const registrarPendiente = (escritura) => {
  pendientes += 1;
  avisar();
  const terminar = () => {
    pendientes = Math.max(0, pendientes - 1);
    avisar();
  };
  escritura.then(terminar, terminar);
};

/**
 * Espera una escritura de Firestore (setDoc, updateDoc...) sin bloquear la app
 * cuando no hay conexión. Devuelve:
 *  - "servidor": el servidor ya la confirmó.
 *  - "local": quedó guardada en el dispositivo y se enviará al volver la conexión.
 * Si el servidor la rechaza a tiempo (por ejemplo, por permisos), lanza el error.
 */
export const confirmarEscritura = async (escritura) => {
  let dadaPorLocal = false;
  const confirmada = escritura.then(() => "servidor");
  confirmada.catch((error) => {
    if (dadaPorLocal) {
      console.error(
        "Un cambio guardado sin conexión fue rechazado al sincronizar:",
        error,
      );
    }
  });

  // Si el navegador ya sabe que no hay red, no tiene sentido esperar.
  const sinRed =
    typeof navigator !== "undefined" && navigator.onLine === false;
  const resultado = await conLimite(
    confirmada,
    sinRed ? 0 : ESPERA_ESCRITURA_MS,
  );

  if (resultado === TIEMPO_AGOTADO) {
    dadaPorLocal = true;
    registrarPendiente(escritura);
    return "local";
  }
  return resultado;
};
