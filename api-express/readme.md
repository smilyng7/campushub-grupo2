# API Express (backend real del avance 5)

Backend REST de CampusHub construido con Express. Reemplaza a `json-server` en
`http://localhost:3000` manteniendo el contrato de la sección 4 del proyecto,
pero ahora con autenticación JWT, hashes de contraseñas con bcrypt, validaciones
y reglas de negocio en el servidor.

## Iniciar

Primero detén el proceso de `api-mock` que ocupa el puerto 3000. Luego:

```powershell
cd api-express
npm install
npm start
```

Para desarrollo con recarga automática:

```powershell
npm run dev
```

Variables de entorno opcionales:

| Variable | Valor por defecto | Uso |
|---|---|---|
| `PORT` | `3000` | Puerto del API |
| `JWT_SECRETO` | Aleatorio por proceso | Secreto para firmar los JWT. Configúralo si necesitas mantener las sesiones tras reiniciar. |
| `DB_PATH` | `src/data/db.json` | Archivo de persistencia |

Ejemplo en PowerShell:

```powershell
$env:JWT_SECRETO = node -p "require('node:crypto').randomBytes(32).toString('hex')"
npm start
```

## Estructura

```text
api-express/
├── scripts/seed.js          ← regenera db.json con contraseñas bcrypt
└── src/
    ├── index.js             ← arranque del servidor
    ├── app.js               ← express.json(), cors, rutas y middlewares
    ├── controllers/         ← lógica de cada recurso
    ├── data/
    │   ├── db.js            ← lectura/escritura con fs/promises
    │   └── db.json          ← persistencia
    ├── middlewares/         ← JWT, roles, logger y errores
    ├── routes/              ← endpoints del contrato
    └── utils/               ← validaciones reutilizando core-js
```

La escritura usa una cola en memoria y reemplazo atómico del archivo para que
dos peticiones simultáneas no generen IDs o códigos repetidos.

## Credenciales de prueba

El archivo `src/data/db.json` almacena hashes bcrypt de las contraseñas.

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin1@utp.edu.pe` | `admin123` |
| Administrador | `admin2@utp.edu.pe` | `admin123` |
| Estudiante | `u20231234@utp.edu.pe` | `est123` |
| Estudiante | `u20235678@utp.edu.pe` | `est123` |

Para restaurar los datos iniciales desde `api-mock/db.json` y volver a generar
los hashes:

```powershell
npm run seed
```

## Endpoints

Base URL: `http://localhost:3000`.

| Método | Ruta | Acceso | Uso |
|---|---|---|---|
| `POST` | `/auth/login` | Público | Devuelve `{ token, usuario }` |
| `GET` | `/laboratorios` | Público | Lista; admite `?sede=` y `?q=` |
| `GET` | `/laboratorios/:id` | Público | Detalle |
| `POST` | `/laboratorios` | Admin | Crear |
| `PUT` | `/laboratorios/:id` | Admin | Actualizar completo |
| `PATCH` | `/laboratorios/:id` | Admin | Cambio parcial (estado, etc.) |
| `DELETE` | `/laboratorios/:id` | Admin | Eliminar |
| `GET` | `/reservas` | Token (propias; admin todas) | Lista; admite `?laboratorioId=`, `?fecha=`, `?estado=` y `?codigo=` |
| `GET` | `/reservas?usuarioId=` | Token | Solo el propio usuario o un admin |
| `GET` | `/reservas/:id` | Propietario o admin | Detalle de una reserva |
| `POST` | `/reservas` | Token | Crear reserva para el usuario del token |
| `PATCH` | `/reservas/:id` | Admin | Aprobar o rechazar (`{ "estado": "aprobada" }`) |
| `DELETE` | `/reservas/:id` | Token | Cancelar; el estudiante solo las suyas |
| `GET` | `/usuarios` | Admin | Lista los IDs y nombres para identificar a los titulares de reservas |
| `GET` | `/usuarios/:id` | Token | Perfil propio o cualquier perfil si es admin |
| `GET` | `/estadisticas` | Admin | Totales por estado y por laboratorio |
| `GET` | `/health` | Público | Comprobación rápida del servicio |

Todas las rutas privadas de reservas requieren JWT, incluso sin filtro usuarioId.

| Método | Ruta pública | Resultado |
|---|---|---|
| GET | `/reservas/publicas/disponibilidad?fecha=2026-12-20&laboratorioId=1` | Arreglo de reservas pendientes/aprobadas; filtros opcionales `fecha`, `laboratorioId`, `estado` |
| GET | `/reservas/publicas/codigo/RES-0001` | Una reserva por código (también rechazada), o 404 |

Las respuestas públicas contienen únicamente id, codigo, laboratorioId, fecha,
horaInicio, horaFin y estado. No incluyen usuarioId, motivo ni datos personales.
Vue, Next y el detalle público de React usan estas rutas para consultar disponibilidad o estado.

## Autenticación

El token se envía en la cabecera:

```http
Authorization: Bearer <token>
```

El JWT contiene `id` y `rol`, y vence en 2 horas. `verificarToken` valida la
sesión y `soloAdmin` comprueba el rol. Para incorporar rutas privadas, aplica
`verificarToken` antes de `soloAdmin`. En el router de reservas, registra las
consultas públicas antes del middleware de sesión. `GET /usuarios/:id` devuelve
solo los campos del perfil y admite al titular de la cuenta o a un admin.

Ejemplo de login y consulta protegida:

```powershell
$login = Invoke-RestMethod -Method Post `
  -Uri http://localhost:3000/auth/login `
  -ContentType 'application/json' `
  -Body '{"correo":"admin1@utp.edu.pe","password":"admin123"}'

$headers = @{ Authorization = "Bearer $($login.token)" }

Invoke-RestMethod -Uri http://localhost:3000/estadisticas -Headers $headers
```

## Validación y códigos HTTP

- `400`: datos inválidos; el cuerpo incluye `errores` con la lista de mensajes.
- `401`: falta el token, es inválido o las credenciales no coinciden.
- `403`: el rol o el propietario no permite la operación.
- `404`: el laboratorio, usuario o reserva no existe.
- `409`: laboratorio en mantenimiento, cruce de horarios o conflicto al aprobar.
- `500`: error interno; el detalle técnico solo se registra en consola.

Las validaciones reutilizan `core-js/validadores.js` y `core-js/modelos.js`; las
estadísticas usan `core-js/estadisticas.js` (`reservasPorEstado`,
`ocupacionPorLaboratorio`, `rankingLaboratoriosMasReservados` y `sedesUnicas`).

Respuesta de `GET /estadisticas`:

```json
{
  "reservasPorEstado": { "pendiente": 7, "aprobada": 8, "rechazada": 5 },
  "ocupacionPorLaboratorio": { "1": 3, "2": 3 },
  "rankingLaboratorios": [
    { "laboratorioId": 1, "nombre": "Lab A-301", "sede": "Lima Centro", "totalReservas": 3 }
  ],
  "sedes": ["Lima Centro", "Lima Sur"],
  "totalLaboratorios": 8,
  "totalReservas": 20
}
```

## Crear una reserva

```powershell
$login = Invoke-RestMethod -Method Post `
  -Uri http://localhost:3000/auth/login `
  -ContentType 'application/json' `
  -Body '{"correo":"u20231234@utp.edu.pe","password":"est123"}'

$headers = @{ Authorization = "Bearer $($login.token)" }

Invoke-RestMethod -Method Post `
  -Uri http://localhost:3000/reservas `
  -Headers $headers `
  -ContentType 'application/json' `
  -Body '{"laboratorioId":1,"fecha":"2026-12-20","horaInicio":"08:00","horaFin":"10:00","motivo":"Prueba final"}'
```

Si se intenta el mismo laboratorio, fecha y horario, el servidor responde
`409` aunque las peticiones lleguen al mismo tiempo.

## Pruebas de la API

Ejecutar `npm test` desde api-express: 21 pruebas HTTP con una base temporal,
sin modificar los datos del grupo. Desde la raíz: `node --test core-js/*.test.js`
(28 pruebas). No necesitan un servidor ya iniciado.

Los correlativos de reservas se guardan en `secuencias` dentro del JSON y se
conservan al cancelar y reiniciar. La cola protege un único proceso Node;
no ejecutar varios servidores compartiendo el mismo archivo. `npm run seed`
restaura todos los datos y reinicia deliberadamente los correlativos.

Las estadísticas cuentan todas las reservas existentes, incluidas rechazadas;
la ocupación es un conteo de reservas, no un porcentaje de horas ocupadas.
