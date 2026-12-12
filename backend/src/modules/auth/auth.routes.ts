import { Router } from 'express';
import { authRateLimiter } from '../../middleware/rate-limit.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { authController } from './auth.controller.js';
import { loginSchema, registerSchema } from './auth.schema.js';

export const authRouter = Router();

authRouter.post(
  '/register',
  authRateLimiter,
  validate(registerSchema),
  authController.register
);

authRouter.post(
  '/login',
  authRateLimiter,
  validate(loginSchema),
  authController.login
);
