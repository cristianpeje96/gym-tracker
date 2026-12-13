# 🏋️ GladiadorSteel Gym

> Antes llamada IronLog.

Aplicación web **instalable** (PWA) y con **modo sin conexión** para llevar el
registro de entrenamientos, el plan por días, la nutrición y el progreso físico.
Está pensada para usarse junto con un **entrenador calificado**: cada usuario
arma su propia rutina (la que le asigne su instructor) en vez de partir de
ejercicios genéricos.

---

## ✨ Funcionalidades

- **Resumen (Dashboard):** racha de días consecutivos entrenando, progreso
  semanal, el próximo día de tu rutina, tus mejores marcas (PRs) y el último
  entrenamiento.
- **Entrenar:** la rutina se sigue por **días numerados** (Día 1, Día 2…), no por
  día de la semana: hay un día "sugerido" que avanza solo al guardar la sesión,
  y puedes elegir otro cuando quieras. Registra series (reps, kg, RPE), detecta
  nuevos récords personales y permite agregar ejercicios sueltos que no estaban
  en el plan. Al guardar, el objetivo del plan se actualiza con lo que realmente
  hiciste (si el plan decía 4×8 y hoy hiciste 4×10, la próxima vez verás 4×10).
  - La sesión que estás llenando **no se pierde** si cambias de pestaña o si el
    sistema cierra la app: se conserva en el dispositivo.
  - Botón **"Ver ejecución"** con el GIF de cada ejercicio (ver _Estado conocido_).
  - **Temporizador de descanso** que arranca solo al marcar cada serie (45 s a
    3 min, o apagado), con barra flotante en todas las pestañas, aviso sonoro,
    vibración (Android) y pantalla encendida mientras cuenta.
- **Historial:** gráficos de evolución por ejercicio, comparativa semanal de
  volumen/RPE y listado de sesiones; al tocar una sesión se abre el detalle
  completo (ejercicios, series, kg, reps y RPE).
- **Plan:** días numerados editables. Agrega o quita días, ponles nombre
  ("Torso A", "Pierna"…) y arma cada uno con un selector de ejercicios por grupo
  muscular, más tus propios ejercicios personalizados.
- **Nutrición:** recomendaciones de calorías y macros según objetivo (déficit,
  mantenimiento, superávit), registro de peso corporal y de comidas.
- **Perfil:** datos personales, IMC, medidas corporales con **historial y gráficas
  de evolución** (peso y cada medida), tabla de referencia RPE/RIR y gestión de
  la cuenta.
- **Cuenta:** funciona sin registro (modo invitado, sesión anónima de Firebase)
  con opción de vincular Google en cualquier momento **sin perder el progreso**.
- **App instalable:** se agrega a la pantalla de inicio de iPhone y Android con su
  propio ícono y se abre a pantalla completa (ver _Instalarla en el celular_).
- **Modo sin conexión:** la app abre y funciona sin internet. Puedes ver tu plan
  e historial, registrar series y guardar la sesión; los cambios quedan en el
  dispositivo y se envían solos al volver la señal. Una franja avisa si estás sin
  conexión o sincronizando, y otra cuando hay una versión nueva para actualizar
  (ver _Modo sin conexión_).

---

## 🛠️ Tecnologías utilizadas

### Core

- **React 19** — librería de UI
- **Create React App** (`react-scripts` 5) — toolchain de build/dev server
- **Workbox 6** — service worker para el modo sin conexión

### Backend / datos

- **Firebase Authentication** — sesión anónima (invitado) + Google Sign-In
  (vinculación de cuenta sin perder datos, vía `linkWithPopup`)
- **Cloud Firestore** — base de datos, con **caché persistente en el
  dispositivo** (lecturas sin conexión y cambios en cola que se envían al volver
  la señal)
- **Firebase Hosting** — publicación de la app

### UI / diseño

- **CSS puro con variables (custom properties)** — sistema de diseño propio
  ("Tech & Premium": tema oscuro, acento morado eléctrico)
- **[Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans)** —
  tipografía de titulares (peso 700)
- **[Inter](https://fonts.google.com/specimen/Inter)** — tipografía de cuerpo/UI
- **[lucide-react](https://lucide.dev/)** — íconos monolineales (trazo 1.5–2 px),
  reaccionan al estado (gris apagado / morado activo)

### Gráficos

- **[Recharts](https://recharts.org/)** — gráficos de progreso y comparativas
  (líneas, barras, áreas)

### Pruebas

- **Jest + React Testing Library** (incluidos en `react-scripts`)

---

## 📁 Estructura del proyecto

```
src/
├── App.js                          # Pantallas y navegación
├── index.js                        # Arranque + registro del service worker
├── service-worker.js               # Service worker (Workbox): la app abre sin conexión
├── serviceWorkerRegistration.js    # Registro y detección de versiones nuevas
├── components/
│   ├── api/RecomendacionesIA.jsx   # Reservado para la futura sección de IA (vacío)
│   ├── common/
│   │   ├── AvisosApp/              # Franjas: sin conexión, sincronizando, versión nueva
│   │   ├── Button/                 # Botón reutilizable
│   │   ├── NavTabs/                # Barra de navegación inferior
│   │   └── SelectorEjercicios/     # Selector de ejercicios (hoja inferior)
│   ├── dashboard/                  # Pantalla "Resumen"
│   ├── descanso/                   # Temporizador de descanso (barra flotante + ajustes)
│   ├── entrenamiento/              # Pantalla "Entrenar" + SerieInput / RpeSelector
│   ├── historial/                  # "Historial": gráficos, comparativa, detalle de sesión
│   ├── nutricion/                  # Pantalla "Nutrición"
│   ├── perfil/                     # "Perfil": datos, medidas, evolución física, tabla RPE
│   └── plan/                       # Pantalla "Plan": días numerados editables
├── contexts/
│   ├── AuthContext.jsx             # Sesión (invitado/Google)
│   ├── DescansoContext.jsx         # Temporizador de descanso
│   └── EntrenamientoContext.jsx    # Historial + sesión en curso (guardada en el dispositivo)
├── hooks/
│   ├── useAuth.js
│   └── useConexion.js              # Estado de red y cambios pendientes de enviar
├── services/                       # Acceso a Firestore
│   ├── firestoreOffline.js         # Lecturas con copia local y escrituras que no bloquean
│   ├── entrenamientoService.js     # Sesiones e historial
│   ├── planService.js              # Plan por días del usuario
│   ├── ejerciciosService.js        # Ejercicios personalizados
│   ├── nutricionService.js         # Pesos y comidas
│   └── medidasService.js           # Historial de medidas corporales
├── constants/
│   ├── planEntrenamiento.js        # Plan por defecto (vacío a propósito)
│   └── ejerciciosLibrary.js        # Biblioteca de ejercicios por grupo muscular (+ GIFs)
├── utils/
│   ├── helpers.js                  # Formateo de fechas
│   ├── calculosNutricionales.js    # Fórmulas de calorías y macros
│   ├── gamificacion.js             # Racha, PRs, progreso semanal
│   ├── tiempo.js                   # Formato m:ss del temporizador
│   └── actualizacionApp.js         # Aviso y aplicación de versiones nuevas
├── firebase/
│   ├── firebase.js                 # Inicialización (Firestore con caché persistente)
│   └── config.js                   # Lee credenciales desde variables de entorno
└── styles/
    └── variables.css               # Tokens de diseño (color, tipografía, espaciado)

scripts/                            # Utilidades de un solo uso (GIFs desde la API de WorkoutX)
```

Las pruebas viven junto al código que prueban (`*.test.js` / `*.test.jsx`).

---

## 🚀 Cómo correr el proyecto

### 1. Instalar dependencias

```bash
npm install
```

### 2. Configurar Firebase

Este proyecto **no trae credenciales en el código** (por seguridad, están en un
archivo ignorado por git).

```bash
cp .env.example .env.local
```

Completa `.env.local` con los datos de tu proyecto en
**Firebase Console → Configuración del proyecto → Tus apps → Config del SDK**.

En **Firebase Console → Authentication → Sign-in method**, habilita:

- **Anónimo** (necesario para el modo invitado)
- **Google** (necesario para vincular cuenta desde Perfil)

Y en **Firestore Database → Reglas** pega las de la sección _Datos y reglas de
Firestore_. Si `.env.local` falta o está incompleto, la app lo detecta y muestra
en pantalla los pasos exactos para corregirlo (no falla en silencio).

### 3. Levantar el servidor de desarrollo

```bash
npm start
```

Abre [http://localhost:3000](http://localhost:3000). En desarrollo no hay service
worker: el modo sin conexión solo se prueba en la versión publicada.

### 4. Correr las pruebas

```bash
npm test
```

### 5. Compilar y publicar

```bash
npm run build
firebase deploy --only hosting
```

El proyecto de Firebase está definido en `.firebaserc` y la configuración de
Hosting en `firebase.json` (incluye encabezados para que `service-worker.js` e
`index.html` nunca queden en caché). Tras publicar, quien ya tiene la app instalada
verá la franja **"Hay una versión nueva — Actualizar"**.

---

## 🗄️ Datos y reglas de Firestore

Cada colección guarda **un documento por usuario**, cuyo ID es el UID de Firebase:

| Colección                  | Campos principales                          |
| -------------------------- | ------------------------------------------- |
| `entrenamientos/{uid}`     | `sesiones[]`                                |
| `planes/{uid}`             | `dias[]` (nombre + ejercicios), `diaActualIndice` |
| `usuarios/{uid}`           | `perfil`, `medidas`, `medidasHistorial[]`   |
| `ejerciciosPersonalizados/{uid}` | `ejercicios[]`                        |
| `nutricion/{uid}`          | `pesos[]`, `comidas[]`                      |

Reglas de seguridad (cada usuario solo accede a su propio documento; sirve tanto
para sesión de invitado como para cuenta de Google):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /entrenamientos/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    match /usuarios/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    match /planes/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    match /ejerciciosPersonalizados/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    match /nutricion/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

---

## 📲 Instalarla en el celular

- **iPhone (Safari, no Chrome):** abre la URL → botón **Compartir** → **Agregar a
  pantalla de inicio**.
- **Android (Chrome):** abre la URL → menú **⋮** → **Instalar app** (o "Agregar a
  pantalla de inicio").

Se abre a pantalla completa, con su ícono y sin la barra del navegador. En iPhone
conviene mantenerla instalada: Safari puede borrar los datos de una pestaña normal
tras varios días sin uso.

---

## 📴 Modo sin conexión

**Cómo funciona**

- El **service worker** (Workbox) guarda en el dispositivo los archivos de la app,
  las tipografías y las imágenes, así que abre sin internet.
- **Firestore con caché persistente** guarda lo que ya se leyó. Las lecturas pasan
  por `leerDocumento()`: usa el servidor y, si no responde en 4 segundos (sin señal
  o señal muy mala), usa la copia del dispositivo.
- Las escrituras pasan por `confirmarEscritura()`: sin conexión no esperan al
  servidor; quedan guardadas en el dispositivo y Firestore las envía al volver la
  señal. La franja de avisos muestra cuántas faltan por enviar.
- **Protección del plan:** si no se pudo leer tu plan (sin conexión y sin copia en
  el dispositivo), se muestra uno de ejemplo marcado como "sin cargar" y la app se
  **niega a guardarlo**, para no pisar tu rutina real.
- Guardar una sesión es **una sola escritura** (no lee antes), por eso funciona sin
  conexión.

**Cómo probarlo** (solo en la versión publicada)

1. Con internet, abre la app y entra a Entrenar, Plan, Historial, Nutrición y
   Perfil (Firestore solo guarda copia de lo que lee). Ciérrala y ábrela otra vez.
2. Activa el modo avión y abre la app: debe mostrar tu plan y "Sin conexión".
3. Registra y guarda una sesión: debe indicar que se sincronizará al volver.
4. Quita el modo avión: "Sincronizando…" → "Todo sincronizado".

---

## 🎨 Sistema de diseño

Todos los colores, tipografías y espaciados viven como variables CSS en
`src/styles/variables.css` — cambiar un valor ahí se propaga a toda la app.

| Token                      | Valor     | Uso                                                  |
| -------------------------- | --------- | ---------------------------------------------------- |
| `--color-fondo`            | `#0b0a0f` | Fondo general de la app                              |
| `--color-tarjeta`          | `#16141f` | Tarjetas, inputs, menús                              |
| `--color-acento`           | `#7c3aed` | Botones de acción, íconos activos, bordes destacados |
| `--color-lavanda`          | `#a78bfa` | Texto secundario importante, estados activos tenues  |
| `--color-texto`            | `#ffffff` | Texto principal                                      |
| `--color-texto-secundario` | `#9ca3af` | Descripciones, fechas                                |

Existen alias retrocompatibles (`--color-ink`, `--color-iron`, etc.) para que el
código de componentes no tenga que renombrarse cada vez que cambia la identidad
visual.

---

## 🔐 Notas de seguridad

- Las credenciales de Firebase viven en `.env.local`, que está en `.gitignore` y
  nunca se sube al repositorio. `.env.example` es la plantilla pública (sin
  valores).
- La API key de Firebase para apps web es pública por diseño (viaja al
  navegador); la protección real son las **restricciones configuradas en Google
  Cloud Console** (APIs permitidas + dominios autorizados) y las **reglas de
  seguridad de Firestore**.
- El login con Google usa `linkWithPopup` para conservar el mismo UID (y por lo
  tanto el historial) al pasar de invitado a cuenta registrada.
- Las claves de servicios externos (por ejemplo la de WorkoutX) nunca van en el
  código: los scripts de `scripts/` las reciben como argumento.

---

## 📌 Estado conocido / pendientes

- **Modo sin conexión:** la primera vez que se abre la app debe haber internet
  (para iniciar sesión y descargar los datos), y el inicio con Google también lo
  necesita. Si dos dispositivos editan el plan sin conexión, gana el último cambio
  en llegar. El service worker solo funciona en la versión publicada, no en
  `npm start`.
- **Temporizador de descanso en iPhone:** Safari no permite vibrar desde una web,
  y el audio web obedece el interruptor lateral de silencio (la opción «Sonar
  aunque el iPhone esté en silencio» lo evita, pero puede pausar la música). Con
  la pantalla bloqueada ninguna web puede avisar; para notificaciones reales
  harían falta notificaciones push enviadas desde un servidor (Cloud Functions,
  plan Blaze).
- **GIFs de ejercicios:** ya están integrados en el código (botón "Ver
  ejecución"), pero `public/ejercicios-gifs/` está vacía: falta correr
  `scripts/descargar-gifs.mjs` cuando se libere la cuota de la API de WorkoutX.
  Faltan además por mapear los ejercicios de cardio y revisar a mano 13 que
  quedaron dudosos.
- **Escáner de comida por foto e insights con IA:** aplazados (requieren un plan de
  pago). `src/components/api/RecomendacionesIA.jsx` es un archivo vacío reservado
  para esa sección y no está conectado a la navegación.
- **Avisos de `npm audit`:** vienen de las herramientas de compilación
  (`react-scripts`) y no llegan al navegador; no se debe correr
  `npm audit fix --force`, porque degrada paquetes y puede romper el proyecto.
- El plan de entrenamiento por defecto está **vacío a propósito**: cada usuario
  debe cargar la rutina que le indique su instructor desde la pestaña "Plan", no
  viene con ejercicios de ejemplo precargados.
- Esta app es una herramienta de **seguimiento**, no un sustituto de la asesoría
  de un entrenador o profesional de la salud calificado — se muestra un aviso al
  respecto en el Dashboard.

---

### Desarrollador: Cristian Peje
