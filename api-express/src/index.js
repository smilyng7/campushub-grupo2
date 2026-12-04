import { crearApp } from './app.js';

const puerto = Number(process.env.PORT) || 3000;
const app = crearApp();

const servidor = app.listen(puerto, () => {
  console.log(`CampusHub API Express en http://localhost:${puerto}`);
});

servidor.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(
      `El puerto ${puerto} ya está en uso. Detén json-server o define otro PORT.`,
    );
    process.exit(1);
  }
  throw error;
});

const cerrar = () => {
  servidor.close(() => process.exit(0));
};

process.on('SIGINT', cerrar);
process.on('SIGTERM', cerrar);
