import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const directorio = path.dirname(fileURLToPath(import.meta.url));

export const DB_PATH = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.join(directorio, 'db.json');

const dbVacia = () => ({ usuarios: [], laboratorios: [], reservas: [] });

function normalizar(db) {
  return {
    ...db,
    usuarios: Array.isArray(db?.usuarios) ? db.usuarios : [],
    laboratorios: Array.isArray(db?.laboratorios) ? db.laboratorios : [],
    reservas: Array.isArray(db?.reservas) ? db.reservas : [],
  };
}

async function escribirArchivo(db) {
  await mkdir(path.dirname(DB_PATH), { recursive: true });
  const temporal = `${DB_PATH}.tmp`;
  await writeFile(temporal, `${JSON.stringify(db, null, 2)}\n`, 'utf8');
  await rename(temporal, DB_PATH);
}

async function leerArchivo() {
  try {
    const contenido = await readFile(DB_PATH, 'utf8');
    return normalizar(JSON.parse(contenido));
  } catch (error) {
    if (error.code === 'ENOENT') {
      const db = dbVacia();
      await escribirArchivo(db);
      return db;
    }
    if (error instanceof SyntaxError) {
      throw new Error(`El archivo ${DB_PATH} no contiene un JSON válido.`);
    }
    throw error;
  }
}

/**
 * Lectura consistente del archivo de datos.
 */
export function leerDb() {
  return leerArchivo();
}

/**
 * Cola de escritura para que dos peticiones simultáneas no se pisen.
 * El mutador recibe la base y puede modificarla en memoria; al terminar se
 * persiste el archivo completo de forma atómica.
 */
let cola = Promise.resolve();

export function mutarDb(mutador) {
  const tarea = cola.then(async () => {
    const db = await leerArchivo();
    const resultado = await mutador(db);
    await escribirArchivo(db);
    return resultado;
  });

  cola = tarea.then(
    () => undefined,
    () => undefined,
  );

  return tarea;
}
