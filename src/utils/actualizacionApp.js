// Estado de "hay una versión nueva de la app lista". El service worker descarga la
// versión nueva en segundo plano; esta pieza permite avisarle al usuario y aplicarla
// cuando él lo decida (así no se recarga la pantalla en medio de un entrenamiento).

let registroEnEspera = null;
const oyentes = new Set();

// Lo llama el registro del service worker cuando hay una versión nueva esperando.
export const avisarActualizacion = (registro) => {
  registroEnEspera = registro;
  oyentes.forEach((oyente) => oyente(true));
};

export const hayActualizacion = () => registroEnEspera !== null;

export const suscribirActualizacion = (oyente) => {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
};

// Activa la versión nueva y recarga la app cuando esta toma el control.
export const aplicarActualizacion = () => {
  const enEspera = registroEnEspera && registroEnEspera.waiting;
  if (!enEspera || !("serviceWorker" in navigator)) {
    window.location.reload();
    return;
  }
  navigator.serviceWorker.addEventListener(
    "controllerchange",
    () => window.location.reload(),
    { once: true },
  );
  enEspera.postMessage({ type: "SKIP_WAITING" });
};
