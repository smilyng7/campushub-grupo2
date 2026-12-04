# Portal estudiantil (React)

Este módulo ofrece el catálogo, autenticación con JWT, creación de reservas e historial del estudiante. Primero inicia [Express](../api-express/readme.md). La guía de [CampusHub](../README.md) incluye los comandos de los demás módulos.

## Desarrollo

```powershell
npm install
npm run dev
```

Vite muestra la URL local al iniciar (por defecto `http://localhost:5173`). Para apuntar a otro servidor, configura `VITE_API_URL`; por defecto los servicios usan `http://localhost:3000`.

Credenciales de prueba:

- Estudiante: `u20231234@utp.edu.pe` / `est123`
- Administrador: `admin1@utp.edu.pe` / `admin123`

El login usa `POST /auth/login` y conserva el JWT y el perfil en `localStorage`. El detalle del catálogo consulta disponibilidad pública. Los estudiantes crean y cancelan sus reservas. Con una cuenta de administrador, el portal permite consultar, aprobar, rechazar y cancelar reservas según los permisos de Express.

## Clientes HTTP

| Cliente | Uso | Implementación |
|---|---|---|
| Fetch API | Catálogo de laboratorios, detalle y reservas asociadas | `src/services/laboratorioFetch.js` usa `async/await` y comprueba `response.ok`. |
| Axios | Login y CRUD de reservas | `src/services/reservasApi.js` define instancia con `baseURL` e interceptor para traducir errores HTTP/red. Usa `GET`, `POST`, `PATCH` y `DELETE`. |
| Alova | Resumen del estudiante por estado | `src/services/resumenAlova.js` se consume con `useRequest`, caché y actualización manual en `src/components/ResumenReservas.jsx`. |

El hook `src/hooks/useReservas.js` centraliza consulta, creación, cancelación y actualización. Las vistas presentan indicadores de carga, errores y estados vacíos.

## Validación

```powershell
npm run lint
npm run build
```
