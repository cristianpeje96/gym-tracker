// Formatea segundos como m:ss (ej: 90 -> "1:30", 5 -> "0:05").
export const formatearTiempo = (segundos) => {
  const total = Math.max(0, Math.round(segundos));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};
