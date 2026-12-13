/* eslint-disable no-restricted-globals */

// Service worker de la app: guarda en el dispositivo los archivos necesarios para
// que se abra SIN internet. react-scripts lo compila (Workbox InjectManifest) y
// reemplaza `self.__WB_MANIFEST` por la lista de archivos de cada versión.
import { clientsClaim } from "workbox-core";
import { ExpirationPlugin } from "workbox-expiration";
import { precacheAndRoute, createHandlerBoundToURL } from "workbox-precaching";
import { registerRoute } from "workbox-routing";
import { CacheFirst, StaleWhileRevalidate } from "workbox-strategies";

clientsClaim();

// Guarda todos los archivos generados en el build (JS, CSS, index.html).
precacheAndRoute(self.__WB_MANIFEST);

// Cualquier navegación (abrir la app o recargarla) responde con index.html guardado.
// Se excluyen las rutas internas de Firebase (/__/auth/handler del inicio de sesión
// con Google) y los archivos con extensión.
const archivoConExtension = new RegExp("/[^/?]+\\.[^/]+$");
registerRoute(
  ({ request, url }) => {
    if (request.mode !== "navigate") return false;
    if (url.pathname.startsWith("/_")) return false;
    if (url.pathname.match(archivoConExtension)) return false;
    return true;
  },
  createHandlerBoundToURL(process.env.PUBLIC_URL + "/index.html"),
);

// Imágenes y GIFs de la app: se guardan la primera vez que se ven y se
// actualizan en segundo plano.
registerRoute(
  ({ url }) =>
    url.origin === self.location.origin &&
    /\.(?:png|gif|jpg|jpeg|svg|ico)$/.test(url.pathname),
  new StaleWhileRevalidate({
    cacheName: "imagenes",
    plugins: [new ExpirationPlugin({ maxEntries: 100 })],
  }),
);

// Tipografías de Google Fonts: sin esto, sin conexión se vería la letra de respaldo.
registerRoute(
  ({ url }) => url.origin === "https://fonts.googleapis.com",
  new StaleWhileRevalidate({ cacheName: "google-fonts-estilos" }),
);
registerRoute(
  ({ url }) => url.origin === "https://fonts.gstatic.com",
  new CacheFirst({
    cacheName: "google-fonts-archivos",
    plugins: [new ExpirationPlugin({ maxEntries: 30 })],
  }),
);

// La app pide aplicar una versión nueva cuando el usuario toca «Actualizar».
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});
