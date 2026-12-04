# Portal público (Next.js)

Portal de CampusHub creado con Next.js App Router. El catálogo, los detalles de
laboratorio y la consulta de reservas se renderizan en el servidor con datos del
API compartido.

## Requisitos

- Node.js y npm
- Backend `api-express` ejecutándose en `http://localhost:3000` (avance 5)

Inicia el API desde `api-express` con `npm install` y `npm start`. Luego, desde esta
carpeta, instala dependencias con `npm install` y ejecuta:

```bash
npm run dev
```

El portal queda en `http://localhost:3001`.

## Rutas públicas

- `/laboratorios`: catálogo de laboratorios actualizado en cada petición.
- `/laboratorios/[id]`: información del laboratorio y reservas aprobadas de la
  semana en curso (lunes a domingo).
- `/reserva/[codigo]`: estado de una reserva, por ejemplo `/reserva/RES-0001`.
  Un código inexistente muestra una página de reserva no encontrada.

Cada ruta incluye título y descripción SEO renderizados en el HTML.

## Consultas públicas que usa (sin token)

| Página | Consulta al API |
|---|---|
| `/laboratorios` | `GET /laboratorios` |
| `/laboratorios/[id]` | `GET /laboratorios/:id` y `GET /reservas/publicas/disponibilidad?laboratorioId=:id&estado=aprobada` |
| `/reserva/[codigo]` | `GET /reservas/publicas/codigo/:codigo` (404 o 400 muestran «Reserva no encontrada») |

Estas rutas no devuelven `usuarioId` ni `motivo`, por lo que el portal público no muestra datos personales. Solo existen en `api-express`.


## Consulta y errores

El inicio permite escribir un código de reserva. Las páginas usan componentes de servidor con fetch no-store; no se usa prerenderizado parcial para estas consultas. La respuesta se resuelve antes de enviar el cuerpo: una reserva o laboratorio inexistente muestra un mensaje específico dentro de la página (HTTP 200). El requisito de este avance pide la pantalla de no encontrada; no exige el código HTTP 404. Un fallo del API se trata como error de consulta, no como recurso inexistente.
La URL del API se configura con API_URL (ver .env.example). Para comprobar SSR, abrir Ver código fuente en /laboratorios/1 y localizar el nombre del laboratorio. La lista de aprobadas corresponde a la semana de Lima, de lunes a domingo.