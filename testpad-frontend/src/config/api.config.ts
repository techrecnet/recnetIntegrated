/**
 * Unified API Configuration
 * Base URL: https://api.recnet.in/api/v1
 * 
 * Supports cross-domain session sharing via httpOnly cookies on .recnet.in domain
 */

const isDevelopment = process.env.NODE_ENV === 'development';

export const apiConfig = {
  // API Base URL (REST endpoints)
  baseUrl: import.meta.env.VITE_API_BASE_URL || 
    (isDevelopment ? 'http://localhost:3000/api/v1' : 'https://api.recnet.in/api/v1'),

  // GraphQL endpoint (TestPad only)
  graphqlUrl: import.meta.env.VITE_GRAPHQL_URL || 
    (isDevelopment ? 'http://localhost:3000/graphql' : 'https://api.recnet.in/graphql'),

  // File upload endpoint
  uploadUrl: import.meta.env.VITE_UPLOAD_URL || 
    (isDevelopment ? 'http://localhost:3000/api/upload' : 'https://api.recnet.in/api/upload'),

  // API timeout (ms)
  timeout: 30000,

  // Token storage
  tokenKey: 'accessToken',
  refreshTokenKey: 'refreshToken',

  // CORS credentials - required for cross-domain cookie sharing
  withCredentials: true
} as const;

export type ApiConfig = typeof apiConfig;
