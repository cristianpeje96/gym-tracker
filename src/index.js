import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App";
import * as serviceWorkerRegistration from "./serviceWorkerRegistration";
import { avisarActualizacion } from "./utils/actualizacionApp";

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

// Registrar el service worker: permite abrir la app sin conexión. Si hay una
// versión nueva, se avisa al usuario (barra «Actualizar») en vez de recargar solo.
serviceWorkerRegistration.register({ onUpdate: avisarActualizacion });
