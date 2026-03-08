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
    (isDevelopment ? 'http://localhost:4000/api/v1' : 'https://api.recnet.in/api/v1'),

  // File upload endpoint
  uploadUrl: import.meta.env.VITE_UPLOAD_URL || 
    (isDevelopment ? 'http://localhost:4000/api/upload' : 'https://api.recnet.in/api/upload'),

  // LMS Frontend URL
  lmsUrl: import.meta.env.VITE_LMS_URL ||
    (isDevelopment ? 'http://localhost:5173' : 'https://lms.recnet.in'),

  // TestPad application URL
  testpadUrl: import.meta.env.VITE_TESTPAD_URL ||
    (isDevelopment ? 'http://localhost:5174' : 'https://testpad.recnet.in'),

  // API timeout (ms)
  timeout: 30000,

  // Token storage
  tokenKey: 'accessToken',
  refreshTokenKey: 'refreshToken',

  // CORS credentials - required for cross-domain cookie sharing
  withCredentials: true
} as const;

export type ApiConfig = typeof apiConfig;

/**
 * Get login redirect URL for shared authentication
 * Used by TestPad and other apps to redirect users to LMS login
 * @param returnUrl - Optional URL to redirect back to after login
 */
export function getLoginRedirectUrl(returnUrl?: string): string {
  let loginUrl = `${apiConfig.lmsUrl}/login`;
  if (returnUrl) {
    loginUrl += `?redirect=${encodeURIComponent(returnUrl)}`;
  }
  return loginUrl;
}
