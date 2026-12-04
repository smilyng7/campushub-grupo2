import { Router } from 'express';
import { iniciarSesion } from '../controllers/auth.controller.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.post('/login', asyncHandler(iniciarSesion));

export default router;
