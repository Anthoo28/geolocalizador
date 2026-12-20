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

La dirección de la API se define en `src/environments/`: en desarrollo es el backend local (`http://localhost:3000/api`) y en producción, el de Render. Para trabajar en local hay que iniciar también el backend con `npm run dev` y cargar los datos de prueba con `npm run seed` (ver su README).

## Estructura (`src/app`)

| Carpeta | Contenido |
|---|---|
| `login`, `dashboard-principal`, `incidencia`, `crear-incidencia`, `detalle-incidencia`, `mapa-interactivo`, `reportes`, `usuarios`, `sectores`, `comisarias`, `configuracion` | Pantallas |
| `sidebar`, `components/header` | Navegación |
| `services`, `api.service.ts` | Comunicación con la API y sesión |
| `guards`, `interceptors` | Control de acceso por sesión y permiso |
| `models` | Tipos, estados, roles y permisos (deben coincidir con el backend) |
| `utils` | Fechas, área de cobertura y reglas de las evidencias |

Los permisos del frontend solo deciden qué se muestra; quien los aplica es el backend.
