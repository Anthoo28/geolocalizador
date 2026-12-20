// Deben coincidir con config/permisos.ts del backend, que es quien los aplica.
// En el frontend solo deciden qué se muestra.
export type Permiso =
  | 'incidencias.consultar'
  | 'incidencias.registrar'
  | 'incidencias.editar'
  | 'incidencias.estado'
  | 'dashboard.ver'
  | 'reportes.generar'
  | 'usuarios.gestionar';

export const PERMISOS_CONFIGURABLES: { valor: Permiso; etiqueta: string }[] = [
  { valor: 'incidencias.consultar', etiqueta: 'Consultar incidencias, historial y mapa' },
  { valor: 'incidencias.registrar', etiqueta: 'Registrar incidencias' },
  { valor: 'incidencias.editar', etiqueta: 'Editar los datos de una incidencia' },
  { valor: 'incidencias.estado', etiqueta: 'Actualizar el estado de una incidencia' },
  { valor: 'dashboard.ver', etiqueta: 'Ver el dashboard' },
  { valor: 'reportes.generar', etiqueta: 'Generar y exportar reportes' },
];
