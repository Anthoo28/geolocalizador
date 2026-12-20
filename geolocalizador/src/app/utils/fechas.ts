// Compara con días completos en hora local; "hasta" incluye todo ese día
export const enRangoDeFechas = (fechaIso: string, desde: string, hasta: string): boolean => {
  const fecha = new Date(fechaIso);
  return (
    (!desde || fecha >= new Date(`${desde}T00:00:00`)) &&
    (!hasta || fecha <= new Date(`${hasta}T23:59:59.999`))
  );
};

// Fecha local en el formato de <input type="date">
export const aFechaInput = (fecha: Date): string => {
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;
};

// Fecha y hora locales en el formato de <input type="datetime-local">
export const aFechaHoraInput = (fecha: Date): string => {
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${aFechaInput(fecha)}T${dos(fecha.getHours())}:${dos(fecha.getMinutes())}`;
};
