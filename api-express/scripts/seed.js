import bcrypt from 'bcryptjs';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const directorio = path.dirname(fileURLToPath(import.meta.url));
const origen = path.resolve(directorio, '../../api-mock/db.json');
const destino = path.resolve(directorio, '../src/data/db.json');

const db = JSON.parse(await readFile(origen, 'utf8'));

db.usuarios = (db.usuarios ?? []).map((usuario) => ({
  ...usuario,
  password: bcrypt.hashSync(String(usuario.password ?? ''), 10),
}));

await writeFile(destino, `${JSON.stringify(db, null, 2)}\n`, 'utf8');

console.log(
  `Datos iniciales copiados a ${destino} con ${db.usuarios.length} contraseñas cifradas.`,
);
