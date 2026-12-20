// Deben coincidir con los límites del backend
export const TIPOS_EVIDENCIA = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
export const MAXIMO_EVIDENCIAS = 5;
const MAXIMO_BYTES = 5 * 1024 * 1024;

// Devuelve el mensaje de error, o null si los archivos se pueden adjuntar
export const errorDeEvidencias = (archivos: File[], yaAdjuntas: number): string | null => {
  if (archivos.some((a) => !TIPOS_EVIDENCIA.includes(a.type))) {
    return 'Las evidencias deben ser imágenes (JPG, PNG, WEBP) o PDF.';
  }
  if (archivos.some((a) => a.size > MAXIMO_BYTES)) return 'Cada evidencia puede pesar como máximo 5 MB.';
  if (yaAdjuntas + archivos.length > MAXIMO_EVIDENCIAS) {
    return `Puedes adjuntar como máximo ${MAXIMO_EVIDENCIAS} evidencias.`;
  }
  return null;
};
