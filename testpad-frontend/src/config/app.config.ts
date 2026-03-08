/**
 * TestPad Specific Configuration
 */

// Flag to detect if we're in development
const isDevelopment = typeof process !== 'undefined' && process.env?.NODE_ENV === 'development';

// Create a minimal appConfig that works during build time
export const appConfig = {
  name: 'RecNet TestPad',
  version: '1.0.0',
  defaultPageSize: 10,
  
  // API Configuration - will be set at runtime by Vite
  apiBaseUrl: 'http://localhost:4000/api/v1',
  apiUrl: 'http://localhost:4000/api/v1',
  graphqlUrl: 'http://localhost:4000/graphql',
  uploadUrl: 'http://localhost:4000/api/upload',
  
  // LMS Frontend URL
  lmsUrl: 'http://localhost:5173',
  
  // TestPad URL
  testpadUrl: 'http://localhost:5174',
  
  features: {
    enableFullscreen: true,
    enableClipboard: true,
    enableDevtools: false
  }
} as const;

export type AppConfig = typeof appConfig;

/**
 * Get login redirect URL for shared authentication
 * @param returnUrl - Optional URL to redirect back to after login
 */
export function getLoginRedirectUrl(returnUrl?: string): string {
  let loginUrl = `${appConfig.lmsUrl}/login`;
  if (returnUrl) {
    loginUrl += `?redirect=${encodeURIComponent(returnUrl)}`;
  }
  return loginUrl;
}
