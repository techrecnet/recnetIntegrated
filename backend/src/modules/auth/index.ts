import authRoutes from './auth.routes.js';

export { authMiddleware, authenticate } from './auth.routes.js';
export { default as AuthService } from './auth.service.js';
export { AuthController } from './auth.controller.js';
export default authRoutes;
