import cors from 'cors';
import express from 'express';
import authRoutes from './routes/auth.routes.js';
import estadisticasRoutes from './routes/estadisticas.routes.js';
import laboratoriosRoutes from './routes/laboratorios.routes.js';
import reservasRoutes from './routes/reservas.routes.js';
import usuariosRoutes from './routes/usuarios.routes.js';
import { manejadorErrores, noEncontrado } from './middlewares/errorHandler.js';
import { registrarPeticion } from './middlewares/logger.js';

export function crearApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(cors());
  app.use(registrarPeticion);
  app.use(express.json());

  app.get('/health', (req, res) => res.json({ estado: 'ok' }));

  app.use('/auth', authRoutes);
  app.use('/laboratorios', laboratoriosRoutes);
  app.use('/reservas', reservasRoutes);
  app.use('/usuarios', usuariosRoutes);
  app.use('/estadisticas', estadisticasRoutes);

  app.use(noEncontrado);
  app.use(manejadorErrores);

  return app;
}
