import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const carpeta = await mkdtemp(path.join(tmpdir(), 'campushub-test-'));
process.env.DB_PATH = path.join(carpeta, 'db.json');
process.env.JWT_SECRETO = 'secreto-solo-para-pruebas';
const { crearApp } = await import('../src/app.js');
const { firmarToken } = await import('../src/middlewares/auth.js');
const { mutarDb } = await import('../src/data/db.js');
const tokens = Object.fromEntries([1, 3, 4].map(id => [id, firmarToken({ id, rol: id === 1 ? 'admin' : 'estudiante' })]));
let server, base;
const password = bcrypt.hashSync('clave-de-prueba', 4);
const datos = () => ({
  usuarios: [
    { id: 1, rol: 'admin', correo: 'admin1@utp.edu.pe', password },
    { id: 3, rol: 'estudiante', correo: 'u20231234@utp.edu.pe', password },
    { id: 4, nombre: 'Estudiante de prueba', rol: 'estudiante' },
  ],
  laboratorios: [
    { id: 1, nombre: 'Lab 1', sede: 'Lima', estado: 'disponible' },
    { id: 2, nombre: 'Lab 2', sede: 'Lima', estado: 'mantenimiento' },
    { id: 3, nombre: 'Lab 3', sede: 'Sur', estado: 'disponible' },
  ],
  reservas: [
    { id: 1, codigo: 'RES-0001', laboratorioId: '1', usuarioId: 3, fecha: '2026-12-20', horaInicio: '08:00', horaFin: '10:00', motivo: 'Privado', estado: 'aprobada' },
    { id: 2, codigo: 'RES-0002', laboratorioId: 1, usuarioId: 4, fecha: '2026-12-20', horaInicio: '10:00', horaFin: '11:00', motivo: 'Privado', estado: 'rechazada' },
  ],
});
const nueva = (extra = {}) => ({ laboratorioId: 1, fecha: '2026-12-21', horaInicio: '08:00', horaFin: '10:00', motivo: 'Trabajo', ...extra });
async function peticion(ruta, { usuario = 3, authorization, method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (usuario !== null) headers.Authorization = `Bearer ${tokens[usuario]}`;
  if (authorization !== undefined) headers.Authorization = authorization;
  const respuesta = await fetch(`${base}${ruta}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: respuesta.status, data: respuesta.status === 204 ? null : await respuesta.json() };
}
const crear = (body = nueva()) => peticion('/reservas', { method: 'POST', body });
before(async () => { server = crearApp().listen(0, '127.0.0.1'); await new Promise(r => server.once('listening', r)); base = `http://127.0.0.1:${server.address().port}`; });
beforeEach(async () => { await writeFile(process.env.DB_PATH, JSON.stringify(datos())); });
after(async () => { await new Promise(r => server.close(r)); await rm(carpeta, { recursive: true, force: true }); });

test('login con bcrypt entrega JWT de dos horas y perfil sin contraseña', async () => {
  const r = await peticion('/auth/login', {
    usuario: null, method: 'POST',
    body: { correo: ' U20231234@UTP.EDU.PE ', password: 'clave-de-prueba' },
  });
  assert.equal(r.status, 200);
  assert.deepEqual(r.data.usuario, { id: 3, rol: 'estudiante', correo: 'u20231234@utp.edu.pe' });
  const datosToken = jwt.verify(r.data.token, process.env.JWT_SECRETO, { algorithms: ['HS256'] });
  assert.equal(datosToken.id, 3);
  assert.equal(datosToken.rol, 'estudiante');
  assert.equal(datosToken.exp - datosToken.iat, 7200);
  const sesion = { authorization: `bearer ${r.data.token}` };
  assert.deepEqual((await peticion('/usuarios/3', sesion)).data, r.data.usuario);
  assert.equal((await peticion('/usuarios/1', sesion)).status, 403);
  assert.equal((await peticion('/laboratorios/1', { ...sesion, method: 'DELETE' })).status, 403);
});

test('login distingue credenciales inválidas de datos mal formados', async () => {
  const login = (correo, password) => peticion('/auth/login', {
    usuario: null, method: 'POST', body: { correo, password },
  });
  assert.equal((await login('u20231234@utp.edu.pe', 'incorrecta')).status, 401);
  assert.equal((await login('inexistente@utp.edu.pe', 'clave-de-prueba')).status, 401);
  for (const [correo, clave] of [
    [['u20231234@utp.edu.pe'], 'clave-de-prueba'],
    ['u20231234@utp.edu.pe', 123],
    ['u20231234@utp.edu.pe', 'á'.repeat(37)],
  ]) {
    const r = await login(correo, clave);
    assert.equal(r.status, 400);
    assert.ok(r.data.errores.length);
  }
});

test('perfil exige token vigente y permite a un administrador revisar otros perfiles', async () => {
  const sesion = { id: 3, rol: 'estudiante' };
  const firmar = (payload, opciones) => jwt.sign(payload, process.env.JWT_SECRETO, opciones);
  const credencialesInvalidas = [
    'token-invalido',
    firmar(sesion, { expiresIn: -1 }),
    firmar(sesion, { algorithm: 'HS384', expiresIn: '2h' }),
    firmar({ ...sesion, rol: 'otro' }, { expiresIn: '2h' }),
    firmar(sesion),
  ];
  for (const token of credencialesInvalidas) {
    assert.equal((await peticion('/usuarios/3', { authorization: `Bearer ${token}` })).status, 401);
  }
  assert.equal((await peticion('/usuarios/3', { usuario: null })).status, 401);
  assert.equal((await peticion('/usuarios/3', { authorization: `Bearer ${tokens[3]} extra` })).status, 401);
  const r = await peticion('/usuarios/3', { usuario: 1 });
  assert.equal(r.status, 200);
  assert.equal('password' in r.data, false);
  assert.equal((await peticion('/usuarios/999', { usuario: 1 })).status, 404);
});

test('consultas privadas y escritura sin token devuelven 401', async () => {
  for (const ruta of ['/reservas', '/reservas/1', '/reservas?usuarioId=3', '/estadisticas']) {
    assert.equal((await peticion(ruta, { usuario: null })).status, 401);
  }
  assert.equal((await peticion('/reservas', { usuario: null, method: 'POST', body: nueva() })).status, 401);
});

test('solo el administrador lista los nombres de usuario y no recibe credenciales', async () => {
  assert.equal((await peticion('/usuarios', { usuario: null })).status, 401);
  assert.equal((await peticion('/usuarios')).status, 403);
  const r = await peticion('/usuarios', { usuario: 1 });
  assert.equal(r.status, 200);
  assert.equal(r.data.length, 3);
  assert.deepEqual(r.data.find(usuario => usuario.id === 4), { id: 4, nombre: 'Estudiante de prueba' });
  assert.ok(r.data.every(usuario => Object.keys(usuario).every(campo => ['id', 'nombre'].includes(campo))));
});
test('estudiante solo ve sus reservas incluso sin filtro; admin ve todas', async () => {
  assert.deepEqual((await peticion('/reservas')).data.map(r => r.id), [1]);
  assert.equal((await peticion('/reservas', { usuario: 1 })).data.length, 2);
  assert.equal((await peticion('/reservas?usuarioId=4')).status, 403);
  assert.equal((await peticion('/reservas/2')).status, 403);
  assert.equal((await peticion('/reservas/1')).status, 200);
});
test('filtros combinados y lista vacía; filtros inválidos devuelven 400', async () => {
  assert.equal((await peticion('/reservas?laboratorioId=1&fecha=2026-12-20&estado=aprobada&codigo=RES-0001')).data.length, 1);
  assert.deepEqual((await peticion('/reservas?fecha=2026-12-22')).data, []);
  for (const query of ['fecha=2026-02-30', 'laboratorioId=x', 'estado=otra', 'usuarioId=0', 'fecha[]=2026-12-20']) {
    assert.equal((await peticion(`/reservas?${query}`)).status, 400);
  }
});
test('creación persiste, ignora identidad/estado/código enviados y usa el token', async () => {
  const r = await crear(nueva({ usuarioId: 4, estado: 'aprobada', codigo: 'RES-9999' }));
  assert.equal(r.status, 201); assert.equal(r.data.usuarioId, 3); assert.equal(r.data.estado, 'pendiente');
  assert.equal(r.data.codigo, 'RES-0003');
  const db = JSON.parse(await readFile(process.env.DB_PATH));
  assert.deepEqual(db.reservas.at(-1), r.data);
});
test('valida calendario real, horario, motivo y cuerpo', async () => {
  for (const body of [[], {}, nueva({ fecha: '2026-02-30' }), nueva({ fecha: '2027-02-29' }), nueva({ horaFin: '07:00' }), nueva({ horaInicio: '25:00' }), nueva({ motivo: ' ' }), nueva({ laboratorioId: true })]) {
    const r = await crear(body); assert.equal(r.status, 400); assert.ok(r.data.errores.length);
  }
  assert.equal((await crear(nueva({ fecha: '2028-02-29' }))).status, 201);
});
test('laboratorio inexistente da 404 y mantenimiento da 409', async () => {
  assert.equal((await crear(nueva({ laboratorioId: 999 }))).status, 404);
  assert.equal((await crear(nueva({ laboratorioId: 2 }))).status, 409);
});
test('cruce con aprobada da 409; contigüidad y rechazada no bloquean', async () => {
  assert.equal((await crear(nueva({ fecha: '2026-12-20', horaInicio: '09:00' }))).status, 409);
  assert.equal((await crear(nueva({ fecha: '2026-12-20', horaInicio: '10:00', horaFin: '11:00' }))).status, 201);
  assert.equal((await crear(nueva({ laboratorioId: 3, fecha: '2026-12-20' }))).status, 201);
});
test('dos creaciones simultáneas cruzadas producen un 201 y un 409', async () => {
  const respuestas = await Promise.all([crear(), crear()]);
  assert.deepEqual(respuestas.map(r => r.status).sort(), [201, 409]);
  assert.equal(JSON.parse(await readFile(process.env.DB_PATH)).reservas.length, 3);
});
test('creaciones simultáneas contiguas conservan datos y códigos únicos', async () => {
  const respuestas = await Promise.all([crear(), crear(nueva({ horaInicio: '10:00', horaFin: '11:00' }))]);
  assert.ok(respuestas.every(r => r.status === 201));
  assert.equal(new Set(respuestas.map(r => r.data.codigo)).size, 2);
  assert.equal(JSON.parse(await readFile(process.env.DB_PATH)).reservas.length, 4);
});
test('solo admin cambia estado; no se puede reactivar una rechazada cruzada', async () => {
  assert.equal((await peticion('/reservas/2', { method: 'PATCH', body: { estado: 'aprobada' } })).status, 403);
  await crear(nueva({ fecha: '2026-12-20', horaInicio: '10:00', horaFin: '11:00' }));
  for (const estado of ['aprobada', 'pendiente']) {
    assert.equal((await peticion('/reservas/2', { usuario: 1, method: 'PATCH', body: { estado } })).status, 409);
  }
  assert.equal((await peticion('/reservas/1', { usuario: 1, method: 'PATCH', body: { estado: 'rechazada' } })).status, 200);
  assert.equal((await peticion('/reservas/1', { usuario: 1, method: 'PATCH', body: { estado: 'otro' } })).status, 400);
});
test('admin aprueba y se refleja en consulta; mantenimiento impide aprobación', async () => {
  const r = await crear();
  const cambiar = () => peticion(`/reservas/${r.data.id}`, { usuario: 1, method: 'PATCH', body: { estado: 'aprobada' } });
  assert.equal((await cambiar()).status, 200);
  assert.equal((await peticion(`/reservas/${r.data.id}`)).data.estado, 'aprobada');
  await mutarDb(db => { db.laboratorios[0].estado = 'mantenimiento'; });
  assert.equal((await cambiar()).status, 409);
});
test('cancelación controla dueño y devuelve 204; no existentes devuelven 404', async () => {
  assert.equal((await peticion('/reservas/2', { method: 'DELETE' })).status, 403);
  assert.equal((await peticion('/reservas/1', { method: 'DELETE' })).status, 204);
  assert.equal((await peticion('/reservas/1')).status, 404);
  for (const method of ['DELETE', 'PATCH']) {
    assert.equal((await peticion('/reservas/999', { usuario: 1, method, body: { estado: 'aprobada' } })).status, 404);
  }
});
test('códigos no se reciclan al borrar y reiniciar el proceso', async () => {
  const primera = await crear();
  await peticion(`/reservas/${primera.data.id}`, { method: 'DELETE' });
  const script = `import { crearReserva } from './src/controllers/reserva.controller.js'; await crearReserva({body:${JSON.stringify(nueva())},usuario:{id:3,rol:'estudiante'}},{status(){return this},json(r){console.log(JSON.stringify(r))}});`;
  const hijo = spawnSync(process.execPath, ['--input-type=module', '-e', script], { cwd: path.resolve(import.meta.dirname, '..'), env: process.env, encoding: 'utf8' });
  assert.equal(hijo.status, 0, hijo.stderr);
  const segunda = JSON.parse(hijo.stdout);
  assert.equal(segunda.id, primera.data.id + 1);
  assert.notEqual(segunda.codigo, primera.data.codigo);
});
test('estadísticas solo admin, IDs numéricos/texto se agrupan y labs vacíos tienen cero', async () => {
  assert.equal((await peticion('/estadisticas')).status, 403);
  const { data } = await peticion('/estadisticas', { usuario: 1 });
  assert.equal(data.totalReservas, 2);
  assert.deepEqual(data.reservasPorEstado, { pendiente: 0, aprobada: 1, rechazada: 1 });
  assert.deepEqual(data.ocupacionPorLaboratorio, { 1: 2, 2: 0, 3: 0 });
  assert.equal(data.rankingLaboratorios[0].totalReservas, 2);
});
test('consulta pública limitada no expone usuario ni motivo y admite búsqueda por código', async () => {
  const r = await peticion('/reservas/publicas/disponibilidad?fecha=2026-12-20', { usuario: null });
  assert.equal(r.status, 200); assert.equal(r.data.length, 1);
  assert.equal(r.data[0].usuarioId, undefined); assert.equal(r.data[0].motivo, undefined);
  assert.equal((await peticion('/reservas/publicas/codigo/RES-0002', { usuario: null })).data.estado, 'rechazada');
  assert.equal((await peticion('/reservas/publicas/codigo/RES-9999', { usuario: null })).status, 404);
});
test('usuario eliminado no puede crear y la base vacía tiene estadísticas en cero', async () => {
  await mutarDb(db => { db.usuarios = []; db.reservas = []; db.laboratorios = []; });
  assert.equal((await crear()).status, 401);
  assert.equal((await peticion('/estadisticas', { usuario: 1 })).data.totalReservas, 0);
});

test('cancelar el máximo de los datos importados tampoco recicla su código', async () => {
  assert.equal((await peticion('/reservas/2', { usuario: 1, method: 'DELETE' })).status, 204);
  assert.equal((await crear()).data.codigo, 'RES-0003');
});
