// Debe coincidir con TIPOS_DELITO del backend
export const TIPOS_DELITO = [
  { valor: 'ROBO', etiqueta: 'Robo' },
  { valor: 'ASALTO', etiqueta: 'Asalto' },
  { valor: 'HURTO', etiqueta: 'Hurto' },
  { valor: 'ACCIDENTE_TRANSITO', etiqueta: 'Accidente de tránsito' },
  { valor: 'VIOLENCIA_FAMILIAR', etiqueta: 'Violencia familiar' },
  { valor: 'DISTURBIO', etiqueta: 'Disturbio' },
  { valor: 'EMERGENCIA_MEDICA', etiqueta: 'Emergencia médica' },
  { valor: 'OTRO', etiqueta: 'Otro' },
];

export const etiquetaTipo = (valor: string): string =>
  TIPOS_DELITO.find((t) => t.valor === valor)?.etiqueta ?? valor;
