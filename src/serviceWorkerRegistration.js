// Registro del service worker (basado en la plantilla PWA de Create React App).
// Solo se activa en la versión publicada (producción): en `npm start` no hay
// service worker, así que el modo sin conexión se prueba en la app desplegada.

const esLocalhost = Boolean(
  window.location.hostname === "localhost" ||
    window.location.hostname === "[::1]" ||
    window.location.hostname.match(
      /^127(?:\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)){3}$/,
    ),
);

export function register(config) {
  if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
    const urlPublica = new URL(process.env.PUBLIC_URL, window.location.href);
    if (urlPublica.origin !== window.location.origin) return;

    window.addEventListener("load", () => {
      const urlServiceWorker = `${process.env.PUBLIC_URL}/service-worker.js`;
      if (esLocalhost) {
        verificarServiceWorker(urlServiceWorker, config);
      } else {
        registrarServiceWorker(urlServiceWorker, config);
      }
    });
  }
}

function registrarServiceWorker(urlServiceWorker, config) {
  navigator.serviceWorker
    .register(urlServiceWorker)
    .then((registro) => {
      // Si ya había una versión nueva descargada y esperando (de una visita
      // anterior), se avisa de inmediato.
      if (registro.waiting && navigator.serviceWorker.controller) {
        if (config && config.onUpdate) config.onUpdate(registro);
      }

      registro.onupdatefound = () => {
        const instalando = registro.installing;
        if (instalando == null) return;
        instalando.onstatechange = () => {
          if (instalando.state === "installed") {
            if (navigator.serviceWorker.controller) {
              // Hay contenido nuevo descargado; se usará al actualizar.
              if (config && config.onUpdate) config.onUpdate(registro);
            } else if (config && config.onSuccess) {
              // Primera instalación: ya funciona sin conexión.
              config.onSuccess(registro);
            }
          }
        };
      };

      // Una app instalada puede pasar días abierta en segundo plano: al volver a
      // verla se busca si hay una versión nueva.
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
          registro.update().catch(() => {});
        }
      });
    })
    .catch((error) => {
      console.error("Error al registrar el service worker:", error);
    });
}

function verificarServiceWorker(urlServiceWorker, config) {
  fetch(urlServiceWorker, { headers: { "Service-Worker": "script" } })
    .then((respuesta) => {
      const tipo = respuesta.headers.get("content-type");
      if (
        respuesta.status === 404 ||
        (tipo != null && tipo.indexOf("javascript") === -1)
      ) {
        navigator.serviceWorker.ready.then((registro) => {
          registro.unregister().then(() => window.location.reload());
        });
      } else {
        registrarServiceWorker(urlServiceWorker, config);
      }
    })
    .catch(() => {
      console.log("Sin conexión: la app funciona en modo sin conexión.");
    });
}

export function unregister() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.ready
      .then((registro) => registro.unregister())
      .catch((error) => console.error(error.message));
  }
}
