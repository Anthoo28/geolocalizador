// Deben coincidir con ESTADOS_INCIDENCIA del backend
export const ESTADOS = [
  { valor: 'REGISTRADA', etiqueta: 'Registrada', color: '#ef4444' },
  { valor: 'EN_ATENCION', etiqueta: 'En atención', color: '#f59e0b' },
  { valor: 'ATENDIDA', etiqueta: 'Atendida', color: '#10b981' },
  { valor: 'CERRADA', etiqueta: 'Cerrada', color: '#64748b' },
];

// Los estados avanzan en este orden, sin saltos ni retrocesos
export const siguienteEstado = (valor: string) => ESTADOS[ESTADOS.findIndex((e) => e.valor === valor) + 1];

// Una vez atendida o cerrada, los datos de la incidencia ya no se modifican
export const esEditable = (valor: string): boolean => valor === 'REGISTRADA' || valor === 'EN_ATENCION';

export const etiquetaEstado = (valor: string): string =>
  ESTADOS.find((e) => e.valor === valor)?.etiqueta ?? valor;
