import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "../../hooks/useAuth";
import { useEntrenamiento } from "../../contexts/EntrenamientoContext";
import { planService } from "../../services/planService";
import { obtenerGifPorNombre } from "../../constants/ejerciciosLibrary";
import { detectarNuevosPRs } from "../../utils/gamificacion";
import { SerieInput } from "./SerieInput";
import { ConfigDescanso } from "../descanso/ConfigDescanso";
import { useDescanso } from "../../contexts/DescansoContext";
import { SelectorEjercicios } from "../common/SelectorEjercicios/SelectorEjercicios";
import {
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Trophy,
  PartyPopper,
  Target,
  Plus,
  Save,
  Loader2,
  WifiOff,
  Wifi,
  Video,
  CloudOff,
} from "lucide-react";
import "./Entrenamiento.css";

export const Entrenamiento = () => {
  const { user } = useAuth();
  const {
    guardarSesion,
    historial,
    sesionEnCurso,
    actualizarSesionEnCurso,
    limpiarSesionEnCurso,
  } = useEntrenamiento();
  const { iniciarAutomatico, omitir: omitirDescanso } = useDescanso();
  const { indiceSeleccionado, sesionActual, ejerciciosExtra } = sesionEnCurso;

  const [plan, setPlan] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null);
  const [selectorAbierto, setSelectorAbierto] = useState(false);
  const [gifsAbiertos, setGifsAbiertos] = useState(new Set());

  const cargarPlan = useCallback(async () => {
    if (!user) return;
    const planUsuario = await planService.obtenerPlan(user.uid);
    setPlan(planUsuario);
    // Solo fija el día sugerido como seleccionado si el usuario no tenía
    // ya uno elegido (por ejemplo, si venía de otra pestaña a medio
    // llenar una sesión, no le pisamos su selección).
    if (indiceSeleccionado === null) {
      actualizarSesionEnCurso({
        indiceSeleccionado: planUsuario.diaActualIndice,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    cargarPlan();
  }, [cargarPlan]);

  const indiceDia = indiceSeleccionado ?? plan?.diaActualIndice ?? 0;
  const diaPlan = plan?.dias?.[indiceDia];
  const ejerciciosBase = diaPlan?.ejercicios || [];
  const ejerciciosMostrados = [...ejerciciosBase, ...ejerciciosExtra];

  const handleGuardarSerie = (nombreEjercicio, serieIndex, datos) => {
    const ejercicioActual = sesionActual[nombreEjercicio] || [];
    const nuevasSeries = [...ejercicioActual];
    nuevasSeries[serieIndex] = datos;
    actualizarSesionEnCurso({
      sesionActual: { ...sesionActual, [nombreEjercicio]: nuevasSeries },
    });
  };

  const handleAgregarExtra = (ejercicio) => {
    actualizarSesionEnCurso({
      ejerciciosExtra: [...ejerciciosExtra, ejercicio],
    });
    setSelectorAbierto(false);
  };

  const handleCambiarDia = (indice) => {
    actualizarSesionEnCurso({
      indiceSeleccionado: indice,
      sesionActual: {},
      ejerciciosExtra: [],
    });
  };

  const toggleGif = (ejIdx) => {
    setGifsAbiertos((prev) => {
      const nuevo = new Set(prev);
      if (nuevo.has(ejIdx)) nuevo.delete(ejIdx);
      else nuevo.add(ejIdx);
      return nuevo;
    });
  };

  const handleGuardarSesion = async () => {
    if (!user) {
      setMensaje({
        tipo: "error",
        icono: AlertTriangle,
        texto: "No estás autenticado. Conectando...",
      });
      return;
    }

    const seriesCompletadas = Object.values(sesionActual)
      .flat()
      .filter((s) => s?.realizado).length;

    if (seriesCompletadas === 0) {
      setMensaje({
        tipo: "error",
        icono: AlertTriangle,
        texto: "Debes registrar al menos una serie",
      });
      setTimeout(() => setMensaje(null), 3000);
      return;
    }

    setGuardando(true);

    const sesion = {
      fecha: new Date().toISOString().split("T")[0],
      hora: new Date().toLocaleTimeString(),
      diaNumero: indiceDia + 1,
      ejercicios: sesionActual,
    };

    const exito = await guardarSesion(sesion);
    // "pendiente": quedó guardada en el dispositivo y se enviará al volver la conexión.
    const pendiente = exito === "pendiente";
    const sufijoSync = pendiente
      ? ". Se sincronizará al volver la conexión."
      : "";
    let huboPR = false;

    if (exito) {
      const nuevosPRs = detectarNuevosPRs(sesion, historial);
      huboPR = nuevosPRs.length > 0;
      if (huboPR) {
        const detalle = nuevosPRs
          .map((pr) => `${pr.nombre} (${pr.carga}kg)`)
          .join(", ");
        setMensaje({
          tipo: "exito",
          icono: Trophy,
          texto: `¡Nuevo récord! ${detalle}${sufijoSync}`,
        });
      } else {
        setMensaje({
          tipo: "exito",
          icono: CheckCircle2,
          texto: `¡Sesión guardada! ${seriesCompletadas} series completadas${sufijoSync}`,
        });
      }

      // Registra en el plan lo que realmente se hizo hoy (series/reps/kg de cada
      // ejercicio) y avanza al siguiente día de la rotación, todo en UNA escritura:
      // así el objetivo de la próxima vez ("4x8 (40kg)") refleja lo último realizado
      // y el guardado es rápido incluso con mala señal.
      let planFinal = plan;
      if (plan && plan.dias.length > 0) {
        const cambios = {};
        for (const nombreEjercicio of Object.keys(sesionActual)) {
          const perteneceAlPlan = ejerciciosBase.some(
            (ej) => ej.nombre === nombreEjercicio,
          );
          if (!perteneceAlPlan) continue;

          const realizados = (sesionActual[nombreEjercicio] || []).filter(
            (s) => s?.realizado,
          );
          if (realizados.length === 0) continue;

          const ultimo = realizados[realizados.length - 1];
          cambios[nombreEjercicio] = {
            series: realizados.length,
            reps: ultimo.reps,
            carga: ultimo.carga,
          };
        }

        const siguiente = (indiceDia + 1) % plan.dias.length;
        const { success, plan: planActualizado } =
          await planService.registrarSesionEnPlan(
            user.uid,
            plan,
            indiceDia,
            cambios,
            siguiente,
          );
        if (success) planFinal = planActualizado;
      }
      setPlan(planFinal);

      limpiarSesionEnCurso();
      // Al guardar la sesión el entrenamiento terminó: no tiene sentido
      // seguir contando un descanso.
      omitirDescanso();
    } else {
      setMensaje({
        tipo: "error",
        icono: XCircle,
        texto: "Error al guardar la sesión",
      });
    }

    setGuardando(false);
    setTimeout(() => setMensaje(null), huboPR || pendiente ? 5000 : 3000);
  };

  const sinDiasConfigurados = !plan || plan.dias.length === 0;
  // true cuando no se pudo leer el plan real (sin conexión y sin copia en el dispositivo).
  const planSinCargar = Boolean(plan && plan.sinCargar);
  const hayEjercicios = ejerciciosMostrados.length > 0;
  const diaSinEjercicios =
    !sinDiasConfigurados && !planSinCargar && !hayEjercicios;

  return (
    <div className="entrenamiento">
      {mensaje && (
        <div
          className={`entrenamiento__mensaje entrenamiento__mensaje--${mensaje.tipo}`}
        >
          <mensaje.icono size={16} strokeWidth={1.75} />
          {mensaje.texto}
        </div>
      )}

      <div className="entrenamiento__header">
        <h2 className="entrenamiento__dia">Día {indiceDia + 1}</h2>
        <p className="entrenamiento__nombre-rutina">
          {diaPlan?.nombre || "Sin rutina asignada"}
        </p>
        <p
          className={`entrenamiento__estado ${user ? "entrenamiento__estado--ok" : "entrenamiento__estado--error"}`}
        >
          {user ? (
            <>
              <Wifi size={13} strokeWidth={2} /> Conectado a Firebase
            </>
          ) : (
            <>
              <WifiOff size={13} strokeWidth={2} /> Sin conexión a Firebase
            </>
          )}
        </p>
      </div>

      {!sinDiasConfigurados && !planSinCargar && plan.dias.length > 1 && (
        <div className="entrenamiento__selector-dias">
          {plan.dias.map((_, idx) => (
            <button
              key={idx}
              className={`entrenamiento__dia-chip ${idx === indiceDia ? "entrenamiento__dia-chip--activo" : ""}`}
              onClick={() => handleCambiarDia(idx)}
            >
              Día {idx + 1}
              {idx === plan.diaActualIndice && (
                <span className="entrenamiento__dia-chip-badge">sugerido</span>
              )}
            </button>
          ))}
        </div>
      )}

      {hayEjercicios && <ConfigDescanso />}

      {planSinCargar && (
        <div className="entrenamiento__descanso">
          <CloudOff
            size={48}
            strokeWidth={1.5}
            className="entrenamiento__descanso-icono"
          />
          <h3>No pudimos cargar tu plan</h3>
          <p>
            Estás sin conexión y este dispositivo aún no tiene una copia. Conéctate
            una vez para descargarlo. Mientras tanto puedes agregar ejercicios aquí
            abajo y registrar tu sesión.
          </p>
        </div>
      )}

      {sinDiasConfigurados && (
        <div className="entrenamiento__descanso">
          <PartyPopper
            size={48}
            strokeWidth={1.5}
            className="entrenamiento__descanso-icono"
          />
          <h3>Aún no tienes días configurados</h3>
          <p>Ve a la pestaña "Plan" y arma tu rutina por días.</p>
        </div>
      )}

      {diaSinEjercicios && (
        <div className="entrenamiento__descanso">
          <PartyPopper
            size={48}
            strokeWidth={1.5}
            className="entrenamiento__descanso-icono"
          />
          <h3>Este día no tiene ejercicios todavía</h3>
          <p>Agrégalos desde aquí abajo, o edítalo desde la pestaña "Plan".</p>
        </div>
      )}

      {ejerciciosMostrados.map((ejercicio, ejIdx) => {
        const gifUrl = obtenerGifPorNombre(ejercicio.nombre);
        const gifAbierto = gifsAbiertos.has(ejIdx);
        return (
          <div key={ejIdx} className="entrenamiento__ejercicio">
            <div className="entrenamiento__ejercicio-header">
              <h4 className="entrenamiento__ejercicio-nombre">
                {ejercicio.nombre}
              </h4>
              {gifUrl && (
                <button
                  className="entrenamiento__btn-ver-gif"
                  onClick={() => toggleGif(ejIdx)}
                  type="button"
                >
                  <Video size={13} strokeWidth={1.75} />
                  {gifAbierto ? "Ocultar" : "Ver ejecución"}
                </button>
              )}
            </div>
            <p className="entrenamiento__ejercicio-objetivo">
              <Target size={14} strokeWidth={1.75} /> {ejercicio.series} ×{" "}
              {ejercicio.reps}{" "}
              {ejercicio.carga > 0
                ? `(${ejercicio.carga} kg)`
                : "(peso corporal)"}
            </p>

            {gifAbierto && gifUrl && (
              <img
                src={gifUrl}
                alt={`Cómo hacer ${ejercicio.nombre}`}
                className="entrenamiento__gif"
                loading="lazy"
              />
            )}

            {[...Array(ejercicio.series)].map((_, serieIdx) => (
              <SerieInput
                key={serieIdx}
                numero={serieIdx + 1}
                repsObjetivo={ejercicio.reps}
                cargaObjetivo={ejercicio.carga}
                valorGuardado={sesionActual[ejercicio.nombre]?.[serieIdx]}
                onRealizada={iniciarAutomatico}
                onGuardar={(datos) =>
                  handleGuardarSerie(ejercicio.nombre, serieIdx, datos)
                }
              />
            ))}
          </div>
        );
      })}

      {!sinDiasConfigurados && (
        <button
          className="entrenamiento__btn-agregar-ejercicio"
          onClick={() => setSelectorAbierto(true)}
        >
          <Plus size={16} strokeWidth={2} /> Agregar ejercicio
        </button>
      )}

      {hayEjercicios && (
        <button
          className="entrenamiento__btn-guardar"
          onClick={handleGuardarSesion}
          disabled={guardando || !user}
        >
          {!user ? (
            <>
              <Loader2 size={18} strokeWidth={2} className="icono-spin" />{" "}
              Conectando...
            </>
          ) : guardando ? (
            <>
              <Loader2 size={18} strokeWidth={2} className="icono-spin" />{" "}
              Guardando...
            </>
          ) : (
            <>
              <Save size={18} strokeWidth={2} /> Guardar sesión
            </>
          )}
        </button>
      )}

      <SelectorEjercicios
        abierto={selectorAbierto}
        onCerrar={() => setSelectorAbierto(false)}
        onAgregar={handleAgregarExtra}
      />
    </div>
  );
};
