/**
 * Unified API Configuration
 * Base URL: https://testapi.recnetai.in/api/v1
 * 
 * Supports cross-domain session sharing via httpOnly cookies on .recnet.in domain
 */

const isDevelopment = import.meta.env.DEV;

export const apiConfig = {
  // API Base URL (REST endpoints)
  baseUrl: import.meta.env.VITE_API_BASE_URL || 
    (isDevelopment ? 'http://localhost:7001/api/v1' : 'https://testapi.recnetai.in/api/v1'),

  // GraphQL endpoint (TestPad only)
  graphqlUrl: import.meta.env.VITE_GRAPHQL_URL || 
    (isDevelopment ? 'http://localhost:7001/graphql' : 'https://testapi.recnetai.in/graphql'),

  // File upload endpoint
  uploadUrl: import.meta.env.VITE_UPLOAD_URL || 
    (isDevelopment ? 'http://localhost:7001/api/upload' : 'https://testapi.recnetai.in/api/upload'),

  // API timeout (ms)
  timeout: 30000,

  // Token storage
  tokenKey: 'accessToken',
  refreshTokenKey: 'refreshToken',

  // CORS credentials - required for cross-domain cookie sharing
  withCredentials: true
} as const;

export type ApiConfig = typeof apiConfig;
