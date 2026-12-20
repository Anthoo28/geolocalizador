# Sistema web georreferenciado de incidencias - Frontend

Aplicación Angular para registrar, consultar y visualizar incidencias de inseguridad ciudadana del Cercado de Ica.
El backend está en un repositorio aparte (`geolocalizador_backend`).

## Uso

```bash
npm install
npm start            # desarrollo, http://localhost:4200
npm run build        # producción, en dist/
npm test -- --watch=false
```

La dirección de la API se define en `src/environments/` y en `src/app/api.service.ts`.

## Estructura (`src/app`)

| Carpeta | Contenido |
|---|---|
| `login`, `dashboard-principal`, `incidencia`, `crear-incidencia`, `detalle-incidencia`, `mapa-interactivo`, `reportes`, `usuarios`, `sectores`, `comisarias`, `configuracion` | Pantallas |
| `sidebar`, `components/header` | Navegación |
| `services`, `api.service.ts` | Comunicación con la API y sesión |
| `guards`, `interceptors` | Control de acceso por sesión y permiso |
| `models` | Tipos, estados, roles y permisos (deben coincidir con el backend) |
| `utils` | Fechas |

Los permisos del frontend solo deciden qué se muestra; quien los aplica es el backend.
